// Mga route ng PDF: listahan, upload, retry, at delete.
import { Router } from "express";
import multer from "multer";
import { fail, isUuid } from "../lib/http.js";
import { requireUser } from "../middleware/guards.js";
import {
  deleteDocument,
  ingestDocument,
  listDocuments,
  MAX_UPLOAD_BYTES,
  retryDocument,
  UploadError,
} from "../services/documents.js";

const router = Router();

// Ang file ay nasa memory muna (hindi sa disk) bago iproseso.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

// Ginagawang mensaheng Taglish ang mga error ng multer.
function uploadOne(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return fail(res, "The file is too large. Up to 10 MB only.");
    }
    return fail(res, "The upload could not be read.");
  });
}

router.get("/documents", requireUser, async (req, res, next) => {
  try {
    return res.json({ documents: await listDocuments(req.user.id) });
  } catch (err) {
    return next(err);
  }
});

router.post("/documents", requireUser, uploadOne, async (req, res, next) => {
  if (!req.file) return fail(res, "Choose a PDF file.");

  try {
    const document = await ingestDocument(req.user.id, {
      name: req.file.originalname,
      type: req.file.mimetype,
      buffer: req.file.buffer,
    });
    return res.status(document.status === "failed" ? 422 : 201).json({ document });
  } catch (err) {
    if (err instanceof UploadError) return fail(res, err.message, 400);
    console.error("Upload failed:", err);
    return fail(res, "Upload failed. Please try again.", 500);
  }
});

router.post("/documents/:id/retry", requireUser, async (req, res, next) => {
  if (!isUuid(req.params.id)) return fail(res, "Reviewer not found.", 404);
  try {
    const document = await retryDocument(req.user.id, req.params.id);
    if (!document) return fail(res, "Reviewer not found.", 404);
    return res.status(document.status === "failed" ? 422 : 200).json({ document });
  } catch (err) {
    return next(err);
  }
});

router.delete("/documents/:id", requireUser, async (req, res, next) => {
  if (!isUuid(req.params.id)) return fail(res, "Reviewer not found.", 404);
  try {
    const removed = await deleteDocument(req.user.id, req.params.id);
    if (!removed) return fail(res, "Reviewer not found.", 404);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
