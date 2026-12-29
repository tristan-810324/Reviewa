// Mga route ng chat: magtanong sa reviewer, at kunin ang lahat ng mensahe.
import { Router } from "express";
import { fail, isUuid } from "../lib/http.js";
import { requireUser } from "../middleware/guards.js";
import { askQuestion, listMessages } from "../services/chat.js";

const router = Router();

router.post("/chat", requireUser, async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const documentId = typeof body.documentId === "string" ? body.documentId : "";
    const question = String(body.question ?? "").trim();

    if (!documentId) return fail(res, "Choose a reviewer.");
    if (question.length < 1 || question.length > 1000) {
      return fail(res, "Enter a question (1 to 1000 characters).");
    }
    if (!isUuid(documentId)) return fail(res, "Reviewer not found.", 404);

    const result = await askQuestion(req.user.id, documentId, question);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get("/messages", requireUser, async (req, res, next) => {
  try {
    return res.json({ messages: await listMessages(req.user.id) });
  } catch (err) {
    return next(err);
  }
});

export default router;
