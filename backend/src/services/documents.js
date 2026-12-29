// Buong daloy ng upload: i-save ang PDF, kunin ang text bawat page, hatiin sa chunks,
// i-save sa database, at ilagay ang status na Ready o Failed.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { newId } from "./auth.js";
import { config } from "../config.js";
import { query, withTransaction } from "../db/pool.js";
import { extractPages } from "../lib/pdf.js";
import { chunkPages } from "../rag/chunk.js";
import { toDocument } from "../db/mappers.js";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Error na ipinapakita nang diretso sa user (mensahe sa Taglish).
export class UploadError extends Error {}

// file: {name, type, size}
export function validatePdf(file) {
  if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== "application/pdf")) {
    throw new UploadError("This is not a PDF. Only PDF files are accepted.");
  }
  if (file.size === 0) throw new UploadError("The file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadError("The file is too large. Up to 10 MB only.");
  }
}

// Bawat tunay na PDF ay nagsisimula sa "%PDF-".
function looksLikePdf(bytes) {
  return bytes.length >= 5 && Buffer.from(bytes.subarray(0, 5)).toString("latin1") === "%PDF-";
}

function uploadPath(documentId) {
  return path.join(config.uploadDir, `${documentId}.pdf`);
}

// Pinoproseso ang dokumentong naka-save na sa uploads folder.
async function processDocument(doc) {
  try {
    const bytes = await readFile(uploadPath(doc.id));
    if (!looksLikePdf(bytes)) throw new UploadError("This file is not a valid PDF.");

    const { pageCount, pages } = await extractPages(bytes);
    const chunks = chunkPages(pages);
    if (chunks.length === 0) {
      throw new UploadError(
        "No text could be read. The PDF may be scanned or an image; only typed PDFs are supported.",
      );
    }

    await withTransaction(async (client) => {
      // Burahin muna ang lumang chunks, kung meron (para sa retry).
      await client.query("delete from chunks where document_id = $1", [doc.id]);
      for (const c of chunks) {
        await client.query(
          "insert into chunks (document_id, user_id, page, chunk_index, content) values ($1, $2, $3, $4, $5)",
          [doc.id, doc.user_id, c.page, c.index, c.content],
        );
      }
      await client.query(
        "update documents set status = 'ready', page_count = $2, error_message = null where id = $1",
        [doc.id, pageCount],
      );
    });
  } catch (err) {
    const message =
      err instanceof UploadError
        ? err.message
        : "The PDF could not be processed. Try again or use a different file.";
    if (!(err instanceof UploadError)) console.error("PDF processing failed:", err);
    await query(
      "update documents set status = 'failed', error_message = $2 where id = $1",
      [doc.id, message],
    );
  }
}

async function getDocument(userId, documentId) {
  const [row] = await query("select * from documents where id = $1 and user_id = $2", [documentId, userId]);
  return row ?? null;
}

// file: {name, type, buffer}
export async function ingestDocument(userId, file) {
  validatePdf({ name: file.name, type: file.type, size: file.buffer.length });
  if (!looksLikePdf(file.buffer)) throw new UploadError("This file is not a valid PDF.");

  const id = newId();
  await mkdir(config.uploadDir, { recursive: true });
  await writeFile(uploadPath(id), file.buffer);

  const [row] = await query(
    `insert into documents (id, user_id, filename, size_bytes, status)
     values ($1, $2, $3, $4, 'processing') returning *`,
    [id, userId, file.name, file.buffer.length],
  );

  await processDocument(row);
  return toDocument(await getDocument(userId, id));
}

export async function retryDocument(userId, documentId) {
  const [row] = await query(
    `update documents set status = 'processing', error_message = null
     where id = $1 and user_id = $2 returning *`,
    [documentId, userId],
  );
  if (!row) return null;

  await processDocument(row);
  return toDocument(await getDocument(userId, documentId));
}

// Binubura ang dokumento. Kasama ang chunks, chat, at quiz nito (cascade sa database).
export async function deleteDocument(userId, documentId) {
  const rows = await query(
    "delete from documents where id = $1 and user_id = $2 returning id",
    [documentId, userId],
  );
  if (rows.length === 0) return false;
  await rm(uploadPath(documentId), { force: true });
  return true;
}

export async function listDocuments(userId) {
  const rows = await query(
    "select * from documents where user_id = $1 order by created_at desc",
    [userId],
  );
  return rows.map(toDocument);
}

export { getDocument };
