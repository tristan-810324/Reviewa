// Admin lang. Bilang ng users at usage, mag-block ng account, at magtakda ng limit.
// Hindi nakikita rito ang files o chat ng users.
import { Router } from "express";
import { fail, isUuid } from "../lib/http.js";
import { requireAdmin, requireUser } from "../middleware/guards.js";
import { listUsers, setQuestionLimit, setUserBlocked } from "../services/admin.js";

const router = Router();

router.get("/admin/users", requireUser, requireAdmin, async (req, res, next) => {
  try {
    return res.json(await listUsers(req.user.id));
  } catch (err) {
    return next(err);
  }
});

router.post("/admin/users/:id", requireUser, requireAdmin, async (req, res, next) => {
  try {
    const isBlocked = req.body?.isBlocked;
    if (typeof isBlocked !== "boolean") return fail(res, "isBlocked is required (true or false).");
    if (!isUuid(req.params.id)) return fail(res, "User not found.", 404);

    const user = await setUserBlocked(req.user.id, req.params.id, isBlocked);
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

router.post("/admin/settings", requireUser, requireAdmin, async (req, res, next) => {
  try {
    const value = req.body?.questionLimit;
    if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 1000) {
      return fail(res, "Enter a limit from 1 to 1000.");
    }

    const settings = await setQuestionLimit(value);
    return res.json({ settings });
  } catch (err) {
    return next(err);
  }
});

export default router;
