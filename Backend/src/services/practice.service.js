const DAY = 24 * 60 * 60 * 1000

/** Weak answers come back tomorrow, solid ones in a week. */
const daysUntilRetry = (score) => (score < 5 ? 1 : score < 7 ? 3 : 7)

const average = (numbers) => Math.round((10 * numbers.reduce((a, b) => a + b, 0)) / numbers.length) / 10

/** `attempts` must be sorted oldest first. */
function summarizeProgress(attempts, sessions, now = Date.now()) {
    const latest = new Map()
    const bySkill = new Map()
    for (const a of attempts) {
        latest.set(`${a.report}-${a.kind}-${a.index}`, a)
        if (!bySkill.has(a.skill)) bySkill.set(a.skill, [])
        bySkill.get(a.skill).push(a.score)
    }
    const due = [...latest.values()]
        .map((a) => ({ report: a.report, kind: a.kind, index: a.index, question: a.question, score: a.score, dueAt: new Date(new Date(a.createdAt).getTime() + daysUntilRetry(a.score) * DAY) }))
        .filter((a) => a.dueAt.getTime() <= now)
        .sort((a, b) => a.score - b.score)
    const skills = [...bySkill.entries()]
        // The last three tries say more than the first ones
        .map(([skill, scores]) => ({ skill, score: average(scores.slice(-3)), tries: scores.length }))
        .sort((a, b) => a.score - b.score)
    return {
        answers: attempts.slice(-30).map((a) => ({ score: a.score, question: a.question, at: a.createdAt, report: a.report })),
        interviews: sessions.filter((s) => s.verdict).map((s) => ({ id: s._id, report: s.report, score: s.verdict.overallScore, decision: s.verdict.decision, at: s.updatedAt })),
        averageScore: attempts.length ? average(attempts.map((a) => a.score)) : null,
        totalAnswers: attempts.length,
        skills,
        due
    }
}

module.exports = { summarizeProgress, daysUntilRetry }
