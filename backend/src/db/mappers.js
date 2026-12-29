// Ginagawang JSON ang mga row ng database.
// Ang database ay snake_case (user_id), ang JSON ay camelCase (userId).

function iso(value) {
  return new Date(value).toISOString();
}

// Hindi kailanman kasama ang password_hash.
export function toUser(row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    isBlocked: row.is_blocked,
    createdAt: iso(row.created_at),
  };
}

export function toDocument(row) {
  return {
    id: row.id,
    userId: row.user_id,
    filename: row.filename,
    sizeBytes: row.size_bytes,
    status: row.status,
    pageCount: row.page_count,
    errorMessage: row.error_message,
    createdAt: iso(row.created_at),
  };
}

export function toMessage(row) {
  return {
    id: row.id,
    userId: row.user_id,
    documentId: row.document_id,
    role: row.role,
    content: row.content,
    sources: row.sources ?? [],
    notFound: row.not_found,
    createdAt: iso(row.created_at),
  };
}

// Kasama ang tamang sagot dito; ang route ang nagpapasya kung ano ang ipapadala.
export function toQuiz(row) {
  return {
    id: row.id,
    userId: row.user_id,
    documentId: row.document_id,
    documentName: row.document_name,
    questions: row.questions,
    createdAt: iso(row.created_at),
  };
}

export function toAttempt(row) {
  return {
    id: row.id,
    userId: row.user_id,
    quizId: row.quiz_id,
    documentName: row.document_name,
    answers: row.answers,
    correct: row.correct,
    total: row.total,
    score: row.score,
    createdAt: iso(row.created_at),
  };
}
