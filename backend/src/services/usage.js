// Ilang tanong na ang nagamit ng user, at ang limit na itinakda ng admin.
import { query } from "../db/pool.js";

export async function getUsage(userId) {
  const [row] = await query(
    "select u.questions_used, s.question_limit from users u cross join settings s where u.id = $1 and s.id = 1",
    [userId],
  );
  return { questionsUsed: row.questions_used, questionLimit: row.question_limit };
}
