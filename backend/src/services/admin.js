// Lohika ng admin: listahan ng users, pag-block, at limit ng tanong.
// Walang binabasa rito na files o chat ng users.
import { query } from "../db/pool.js";
import { AppError } from "../lib/errors.js";

// Listahan ng lahat ng users, kasama ang bilang ng files at tanong. Kasama rin ang global limit.
export async function listUsers(currentUserId) {
  const rows = await query(
    `select u.id, u.name, u.email, u.role, u.is_blocked, u.questions_used,
            (select count(*)::int from documents d where d.user_id = u.id) as files
     from users u order by u.created_at asc`,
  );
  const [settings] = await query("select question_limit from settings where id = 1");

  return {
    users: rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      isBlocked: r.is_blocked,
      files: r.files,
      questions: r.questions_used,
      role: r.role,
    })),
    questionLimit: settings.question_limit,
    currentUserId,
  };
}

// I-block o i-unblock ang user. Hindi puwedeng i-block ang sarili.
export async function setUserBlocked(adminId, targetId, isBlocked) {
  if (targetId === adminId) {
    throw new AppError(400, "You can't block your own account.");
  }
  const [row] = await query(
    "update users set is_blocked = $2 where id = $1 returning id, is_blocked",
    [targetId, isBlocked],
  );
  if (!row) throw new AppError(404, "User not found.");
  return { id: row.id, isBlocked: row.is_blocked };
}

// Itinatakda ang global limit ng tanong para sa lahat ng user.
export async function setQuestionLimit(value) {
  const [row] = await query(
    "update settings set question_limit = $1 where id = 1 returning question_limit",
    [value],
  );
  return { questionLimit: row.question_limit };
}
