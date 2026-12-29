// Ilang tanong na ang nagamit ng user, at kung naka-on ang AI.
import { Router } from "express";
import { geminiConfigured } from "../integrations/gemini.js";
import { requireUser } from "../middleware/guards.js";
import { getUsage } from "../services/usage.js";

const router = Router();

router.get("/usage", requireUser, async (req, res, next) => {
  try {
    const usage = await getUsage(req.user.id);
    return res.json({
      questionsUsed: usage.questionsUsed,
      questionLimit: usage.questionLimit,
      aiEnabled: geminiConfigured(),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
