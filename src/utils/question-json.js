// What a client is allowed to see of a question. Only the owner of the set (or
// an admin) can reach these endpoints, so the correct choice may be shown.
function toJson(question) {
  const texts = question.choices || [];
  return {
    id: question.question_id,
    set_id: question.set_id,
    position: question.position,
    question_text: question.question_text,
    time_limit_sec: question.time_limit_sec,
    choices: texts.map((text, i) => ({ text, correct: i === question.correct_index })),
  };
}

module.exports = { toJson };
