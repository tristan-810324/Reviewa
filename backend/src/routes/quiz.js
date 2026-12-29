// Mga route ng quiz: gumawa ng quiz, isumite ang sagot, at kunin ang score history.
import { Router } from "express";
import { geminiConfigured } from "../integrations/gemini.js";
import { fail, isUuid } from "../lib/http.js";
import { requireUser } from "../middleware/guards.js";
import { createQuiz, listAttempts, submitQuiz } from "../services/quiz.js";

const router = Router();

// Gumagawa ng quiz mula sa chunks ng file ng user. Nangangailangan ng AI key.
router.post("/quiz", requireUser, async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const documentId = typeof body.documentId === "string" ? body.documentId : "";
    const count = body.count === 3 ? 3 : 5;

    if (!documentId) return fail(res, "Choose a reviewer.");
    if (!geminiConfigured()) {
      return fail(res, "A GEMINI_API_KEY is needed to create a quiz from your file.", 503);
    }
    if (!isUuid(documentId)) return fail(res, "Reviewer not found.", 404);

    const quiz = await createQuiz(req.user.id, documentId, count);
    return res.status(201).json(quiz);
  } catch (err) {
    return next(err);
  }
});

// Tinatanggap ang sagot ng user, saka ibinabalik ang score at ang tamang sagot.
router.post("/quiz/:id", requireUser, async (req, res, next) => {
  try {
    if (!isUuid(req.params.id)) return fail(res, "Quiz not found.", 404);

    const result = await submitQuiz(req.user.id, req.params.id, req.body?.answers);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get("/attempts", requireUser, async (req, res, next) => {
  try {
    return res.json({ attempts: await listAttempts(req.user.id) });
  } catch (err) {
    return next(err);
  }
});

export default router;
