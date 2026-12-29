// Integration test ng buong API, kumokonekta sa totoong PostgreSQL.
// Tumatakbo lang kapag may DATABASE_URL sa .env (o sa environment). Kung wala, nilalaktawan.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { config } from "../src/config.js";
import { createApp } from "../src/app.js";
import { query } from "../src/db/pool.js";
import { hashCode } from "../src/services/codes.js";

const SKIP = !process.env.DATABASE_URL;

// Gumagawa ng maliit na PDF na may text (o walang text kung null).
function makePdf(lines) {
  const stream = lines
    ? lines.map((t, i) => `BT /F1 12 Tf 50 ${750 - i * 20} Td (${t}) Tj ET`).join("\n")
    : "";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((obj, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) out += `${String(off).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

describe("API flow", { skip: SKIP }, () => {
  let server;
  let base;
  const suffix = Date.now().toString(36);
  const student = { email: `student-${suffix}@example.com`, password: "password123", name: "Student One" };
  const other = { email: `other-${suffix}@example.com`, password: "password123", name: "Student Two" };
  const admin = { email: `admin-${suffix}@example.com`, password: "password123", name: "Admin" };
  let studentCookie;
  let otherCookie;
  let adminCookie;
  let readyDocId;
  let failedDocId;

  // Maikling tawag sa API. Ibinabalik ang status, data, at cookie kung may bago.
  async function call(path, { method = "GET", body, cookie, form } = {}) {
    const headers = {};
    if (cookie) headers.cookie = cookie;
    let payload;
    if (form) {
      payload = form;
    } else if (body !== undefined) {
      headers["content-type"] = "application/json";
      payload = JSON.stringify(body);
    }
    const res = await fetch(base + path, { method, headers, body: payload });
    const data = await res.json().catch(() => ({}));
    const setCookie = res.headers.get("set-cookie");
    return { status: res.status, data, cookie: setCookie ? setCookie.split(";")[0] : null };
  }

  // Test lang: naglalagay ng kilalang OTP sa database, para ma-verify ang account nang hindi binubuksan ang email.
  // Ibinabalik ang cookie ng login.
  async function verifyAccount(email) {
    const [user] = await query("select id from users where email = $1", [email]);
    await query("delete from email_codes where user_id = $1 and purpose = 'verify'", [user.id]);
    await query(
      "insert into email_codes (user_id, purpose, code_hash, expires_at) values ($1, 'verify', $2, $3)",
      [user.id, hashCode({ userId: user.id, purpose: "verify", code: "123456" }), new Date(Date.now() + 600000)],
    );
    const res = await call("/api/auth/verify-email", { method: "POST", body: { email, code: "123456" } });
    assert.equal(res.status, 200);
    return res.cookie;
  }

  before(async () => {
    config.geminiKey = ""; // excerpt mode, walang tawag sa Gemini
    config.adminEmails.push(admin.email);
    server = createApp().listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    base = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    // Ibalik ang default na limit para sa ibang test.
    await query("update settings set question_limit = 25 where id = 1");
  });

  test("signup creates an unverified account and sends no session cookie", async () => {
    const res = await call("/api/auth/signup", { method: "POST", body: { ...student, ageConfirmed: true } });
    assert.equal(res.status, 201);
    assert.equal(res.data.needsVerification, true);
    assert.equal(res.cookie, null);
  });

  test("login before verifying returns EMAIL_NOT_VERIFIED and no cookie", async () => {
    const res = await call("/api/auth/login", { method: "POST", body: { email: student.email, password: student.password } });
    assert.equal(res.status, 403);
    assert.equal(res.data.code, "EMAIL_NOT_VERIFIED");
    assert.equal(res.cookie, null);
  });

  test("a wrong verification code is rejected", async () => {
    const res = await call("/api/auth/verify-email", { method: "POST", body: { email: student.email, code: "000000" } });
    assert.equal(res.status, 400);
  });

  test("the right verification code logs the student in", async () => {
    studentCookie = await verifyAccount(student.email);
    const me = await call("/api/auth/me", { cookie: studentCookie });
    assert.equal(me.data.user.role, "student");
    assert.equal(me.data.user.passwordHash, undefined);
  });

  test("signup without 18+ confirmation is rejected", async () => {
    const res = await call("/api/auth/signup", {
      method: "POST",
      body: { email: `x-${suffix}@example.com`, password: "password123", name: "X", ageConfirmed: false },
    });
    assert.equal(res.status, 403);
  });

  test("the same email cannot sign up twice", async () => {
    const res = await call("/api/auth/signup", { method: "POST", body: { ...student, ageConfirmed: true } });
    assert.equal(res.status, 409);
  });

  test("wrong password and unknown email give the same message", async () => {
    const wrongPass = await call("/api/auth/login", { method: "POST", body: { email: student.email, password: "nope" } });
    const unknown = await call("/api/auth/login", { method: "POST", body: { email: "nobody@example.com", password: "nope" } });
    assert.equal(wrongPass.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrongPass.data.error, unknown.data.error);
  });

  test("me returns the logged-in user; without a cookie it is 401", async () => {
    const me = await call("/api/auth/me", { cookie: studentCookie });
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, student.email);
    const anon = await call("/api/auth/me");
    assert.equal(anon.status, 401);
  });

  test("a non-PDF upload is rejected with 400", async () => {
    const form = new FormData();
    form.append("file", new Blob(["hello"], { type: "text/plain" }), "notes.txt");
    const res = await call("/api/documents", { method: "POST", cookie: studentCookie, form });
    assert.equal(res.status, 400);
  });

  test("a PDF with text becomes ready and can be listed", async () => {
    const form = new FormData();
    form.append("file", new Blob([makePdf(["Photosynthesis converts light into chemical energy in plants."])], { type: "application/pdf" }), "bio.pdf");
    const res = await call("/api/documents", { method: "POST", cookie: studentCookie, form });
    assert.equal(res.status, 201);
    assert.equal(res.data.document.status, "ready");
    assert.equal(res.data.document.pageCount, 1);
    readyDocId = res.data.document.id;

    const list = await call("/api/documents", { cookie: studentCookie });
    assert.ok(list.data.documents.some((d) => d.id === readyDocId));
  });

  test("a PDF with no text fails with the Taglish reason (Review Focus 1)", async () => {
    const form = new FormData();
    form.append("file", new Blob([makePdf(null)], { type: "application/pdf" }), "scan.pdf");
    const res = await call("/api/documents", { method: "POST", cookie: studentCookie, form });
    assert.equal(res.status, 422);
    assert.equal(res.data.document.status, "failed");
    assert.ok(res.data.document.errorMessage.includes("No text could be read"));
    failedDocId = res.data.document.id;
  });

  test("chat answers from the file with a page reference", async () => {
    const res = await call("/api/chat", {
      method: "POST",
      cookie: studentCookie,
      body: { documentId: readyDocId, question: "What does photosynthesis convert?" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.aiMessage.notFound, false);
    assert.equal(res.data.aiMessage.sources[0].page, 1);
  });

  test("a question not in the file gets the not-found message", async () => {
    const res = await call("/api/chat", {
      method: "POST",
      cookie: studentCookie,
      body: { documentId: readyDocId, question: "Who won the football world cup?" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.aiMessage.notFound, true);
    assert.equal(res.data.aiMessage.content, "This isn't in your reviewer.");
  });

  test("chat on a failed document is 409", async () => {
    const res = await call("/api/chat", {
      method: "POST",
      cookie: studentCookie,
      body: { documentId: failedDocId, question: "anything" },
    });
    assert.equal(res.status, 409);
  });

  test("another student cannot read, chat with, or delete this document (Review Focus 4)", async () => {
    await call("/api/auth/signup", { method: "POST", body: { ...other, ageConfirmed: true } });
    otherCookie = await verifyAccount(other.email);

    const chat = await call("/api/chat", {
      method: "POST",
      cookie: otherCookie,
      body: { documentId: readyDocId, question: "photosynthesis" },
    });
    assert.equal(chat.status, 404);

    const retry = await call(`/api/documents/${readyDocId}/retry`, { method: "POST", cookie: otherCookie });
    assert.equal(retry.status, 404);

    const del = await call(`/api/documents/${readyDocId}`, { method: "DELETE", cookie: otherCookie });
    assert.equal(del.status, 404);

    const messages = await call("/api/messages", { cookie: otherCookie });
    assert.equal(messages.data.messages.length, 0);
  });

  test("two questions at the same time with one question left: only one succeeds (Review Focus 2)", async () => {
    const usage = await call("/api/usage", { cookie: studentCookie });
    const used = usage.data.questionsUsed;
    await call("/api/auth/signup", { method: "POST", body: { ...admin, ageConfirmed: true } });
    adminCookie = await verifyAccount(admin.email);
    await call("/api/admin/settings", { method: "POST", cookie: adminCookie, body: { questionLimit: used + 1 } });

    const send = () =>
      call("/api/chat", {
        method: "POST",
        cookie: studentCookie,
        body: { documentId: readyDocId, question: "photosynthesis" },
      });
    const [a, b] = await Promise.all([send(), send()]);
    assert.deepEqual([a.status, b.status].sort(), [200, 429]);
  });

  test("the question counter matches what was saved", async () => {
    const usage = await call("/api/usage", { cookie: studentCookie });
    const messages = await call("/api/messages", { cookie: studentCookie });
    const userMessages = messages.data.messages.filter((m) => m.role === "user");
    assert.equal(usage.data.questionsUsed, userMessages.length);
  });

  test("quiz creation without a Gemini key is 503", async () => {
    const res = await call("/api/quiz", { method: "POST", cookie: studentCookie, body: { documentId: readyDocId, count: 3 } });
    assert.equal(res.status, 503);
  });

  test("quiz submit rejects a wrong number of answers and out-of-range values (Review Focus 3)", async () => {
    const [user] = await query("select id from users where email = $1", [student.email]);
    const [doc] = await query("select id, filename from documents where id = $1", [readyDocId]);
    const [quiz] = await query(
      `insert into quizzes (user_id, document_id, document_name, questions)
       values ($1, $2, $3, $4) returning id`,
      [
        user.id,
        doc.id,
        "bio",
        JSON.stringify([
          { question: "Q1", choices: ["a", "b", "c", "d"], correct: 1, explanation: "e1", page: 1 },
          { question: "Q2", choices: ["a", "b", "c", "d"], correct: 2, explanation: "e2", page: 1 },
          { question: "Q3", choices: ["a", "b", "c", "d"], correct: 3, explanation: "e3", page: 1 },
        ]),
      ],
    );

    const short = await call(`/api/quiz/${quiz.id}`, { method: "POST", cookie: studentCookie, body: { answers: [0, 1] } });
    assert.equal(short.status, 400);
    const outOfRange = await call(`/api/quiz/${quiz.id}`, { method: "POST", cookie: studentCookie, body: { answers: [0, 1, 4] } });
    assert.equal(outOfRange.status, 400);

    const perfect = await call(`/api/quiz/${quiz.id}`, { method: "POST", cookie: studentCookie, body: { answers: [1, 2, 3] } });
    assert.equal(perfect.status, 200);
    assert.equal(perfect.data.attempt.score, 100);
    assert.equal(perfect.data.review[0].correct, 1);

    const attempts = await call("/api/attempts", { cookie: studentCookie });
    assert.ok(attempts.data.attempts.some((a) => a.id === perfect.data.attempt.id));
  });

  test("admin: students get 403, admin sees users, can block, and blocked users are logged out (Review Focus 5)", async () => {
    const forbidden = await call("/api/admin/users", { cookie: studentCookie });
    assert.equal(forbidden.status, 403);

    const list = await call("/api/admin/users", { cookie: adminCookie });
    assert.equal(list.status, 200);
    const row = list.data.users.find((u) => u.email === student.email);
    assert.ok(row);
    assert.equal(row.files, 2);

    const self = await call(`/api/admin/users/${list.data.currentUserId}`, {
      method: "POST",
      cookie: adminCookie,
      body: { isBlocked: true },
    });
    assert.equal(self.status, 400);

    const block = await call(`/api/admin/users/${row.id}`, { method: "POST", cookie: adminCookie, body: { isBlocked: true } });
    assert.equal(block.status, 200);
    const blockedMe = await call("/api/auth/me", { cookie: studentCookie });
    assert.equal(blockedMe.status, 401);

    await call(`/api/admin/users/${row.id}`, { method: "POST", cookie: adminCookie, body: { isBlocked: false } });
    const restored = await call("/api/auth/me", { cookie: studentCookie });
    assert.equal(restored.status, 200);
  });

  test("admin limit must be 1 to 1000", async () => {
    const zero = await call("/api/admin/settings", { method: "POST", cookie: adminCookie, body: { questionLimit: 0 } });
    assert.equal(zero.status, 400);
    const ok = await call("/api/admin/settings", { method: "POST", cookie: adminCookie, body: { questionLimit: 40 } });
    assert.equal(ok.status, 200);
    const usage = await call("/api/usage", { cookie: studentCookie });
    assert.equal(usage.data.questionLimit, 40);
  });

  test("deleting a document works once; deleting it again is 404", async () => {
    const res = await call(`/api/documents/${failedDocId}`, { method: "DELETE", cookie: studentCookie });
    assert.equal(res.status, 200);
    const again = await call(`/api/documents/${failedDocId}`, { method: "DELETE", cookie: studentCookie });
    assert.equal(again.status, 404);
  });
});
