// Lohika ng chat: hanapin ang reviewer, sagutin ang tanong, at bawasan ang limit sa iisang transaction.
import { query, withTransaction } from "../db/pool.js";
import { toMessage } from "../db/mappers.js";
import { AppError } from "../lib/errors.js";
import { answerQuestion } from "../rag/answer.js";
import { retrieve } from "../rag/retrieve.js";
import { getUsage } from "./usage.js";

const LIMIT_MESSAGE = "You've reached the question limit. Contact the admin.";

// Nagtatanong sa reviewer ng user. Ibinabalik ang tanong at sagot, parehong may toMessage() na hugis.
export async function askQuestion(userId, documentId, question) {
  const [doc] = await query("select * from documents where id = $1 and user_id = $2", [documentId, userId]);
  if (!doc) throw new AppError(404, "Reviewer not found.");
  if (doc.status !== "ready") throw new AppError(409, "This reviewer isn't ready yet.");

  // Unang tingin sa limit. Ang tunay na pagbawas ay nasa transaction sa ibaba.
  const usage = await getUsage(userId);
  if (usage.questionsUsed >= usage.questionLimit) throw new AppError(429, LIMIT_MESSAGE);

  const rows = await query(
    "select id, page, chunk_index, content from chunks where document_id = $1 and user_id = $2",
    [doc.id, userId],
  );
  const chunks = rows.map((c) => ({ id: c.id, page: c.page, index: c.chunk_index, content: c.content }));
  const { hits } = retrieve(question, chunks);

  let answer;
  try {
    answer = await answerQuestion(question, hits);
  } catch (err) {
    console.error("Answer generation failed:", err);
    throw new AppError(502, "Can't reach the AI right now. Please try again later.");
  }

  // Sa isang transaction: kung naabot na ang limit ng sabay na request, walang masasave.
  const saved = await withTransaction(async (client) => {
    const locked = await client.query("select questions_used from users where id = $1 for update", [userId]);
    const settings = await client.query("select question_limit from settings where id = 1");
    if (locked.rows[0].questions_used >= settings.rows[0].question_limit) return null;

    await client.query("update users set questions_used = questions_used + 1 where id = $1", [userId]);

    const insert = (role, content, sources, notFound) =>
      client.query(
        `insert into messages (user_id, document_id, role, content, sources, not_found, created_at)
         values ($1, $2, $3, $4, $5, $6, clock_timestamp()) returning *`,
        [userId, doc.id, role, content, JSON.stringify(sources), notFound],
      );

    const userRow = (await insert("user", question, [], false)).rows[0];
    const aiRow = (await insert("ai", answer.answer, answer.sources, !answer.found)).rows[0];
    return { userRow, aiRow };
  });

  if (!saved) throw new AppError(429, LIMIT_MESSAGE);
  return { userMessage: toMessage(saved.userRow), aiMessage: toMessage(saved.aiRow) };
}

// Lahat ng mensahe ng user, sa lahat ng reviewer. Nililinis sa browser kung alin ang ipapakita.
export async function listMessages(userId) {
  const rows = await query("select * from messages where user_id = $1 order by created_at asc", [userId]);
  return rows.map(toMessage);
}
