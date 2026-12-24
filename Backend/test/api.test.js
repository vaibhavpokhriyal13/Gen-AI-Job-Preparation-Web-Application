const test = require("node:test")
const assert = require("node:assert/strict")
const mongoose = require("mongoose")
const { MongoMemoryServer } = require("mongodb-memory-server-core")

process.env.JWT_SECRET = "test-secret"
process.env.NODE_ENV = "test"
process.env.CLIENT_URL = "https://prepai.example"
process.env.BREVO_API_KEY = "test-key"
process.env.EMAIL_FROM = "hello@prepai.example"

const { install, RESUME, JOB } = require("./fake-ai")
const ai = install()
const app = require("../src/app")
const { planDaysUntil } = require("../src/controllers/interview.controller")

let database, server, base, reportId
const emails = []
const realFetch = globalThis.fetch

async function call(method, path, { body, token, form } = {}) {
    const response = await realFetch(base + path, {
        method,
        headers: { ...(body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: form || (body ? JSON.stringify(body) : undefined)
    })
    const type = response.headers.get("content-type") || ""
    return { status: response.status, type, data: type.includes("json") ? await response.json() : Buffer.from(await response.arrayBuffer()) }
}
const signUp = async (name) => (await call("POST", "/api/auth/register", { body: { username: name, email: `${name}@example.com`, password: "secret1" } })).data.token
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)

let priya, other

test.before(async () => {
    database = await MongoMemoryServer.create()
    await mongoose.connect(database.getUri())
    server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)) })
    base = `http://127.0.0.1:${server.address().port}`
    // Catches the emails instead of sending them
    globalThis.fetch = async (url, options) => { emails.push({ url, ...JSON.parse(options.body) }); return { ok: true } }
    priya = await signUp("priya")
    other = await signUp("other")
})
test.after(async () => {
    globalThis.fetch = realFetch
    server.close()
    await mongoose.disconnect()
    await database.stop()
})

test("a plan needs a job and a person, and fits the interview date", async () => {
    const make = (body) => call("POST", "/api/interview", { token: priya, body })
    assert.equal((await make({ selfDescription: RESUME })).status, 400)
    assert.equal((await make({ jobDescription: JOB })).status, 400)
    assert.equal((await make({ jobDescription: "asdf", selfDescription: RESUME })).status, 400)
    assert.equal((await make({ jobDescription: JOB, selfDescription: RESUME, interviewDate: "2020-01-01" })).status, 400)
    const { status, data } = await make({ jobDescription: JOB, selfDescription: RESUME, interviewDate: inDays(3) })
    assert.equal(status, 201)
    const report = data.interviewReport
    reportId = report._id
    assert.equal(report.preparationPlan.length, 3)
    assert.equal(report.application.company, "Northwind")
    assert.ok(!report.requirements.some((r) => r.skill === "Kubernetes"))
    assert.deepEqual(report.skillGaps.map((g) => [g.skill, g.severity]), [["GraphQL", "high"], ["Accessibility", "high"], ["Docker", "medium"]])
    const again = await make({ jobDescription: JOB, selfDescription: RESUME })
    assert.equal(again.data.interviewReport.matchScore, report.matchScore)
    assert.equal(again.data.interviewReport.preparationPlan.length, 7)
    assert.equal(planDaysUntil(new Date(Date.now() + 90 * 86400000)), 14)
})

test("nobody else can open, change or use a plan", async () => {
    const tries = [["GET", `report/${reportId}`], ["PATCH", `report/${reportId}`], ["DELETE", `report/${reportId}`], ["POST", `practice/${reportId}`], ["POST", `live/${reportId}`], ["POST", `resume/${reportId}`], ["PUT", `resume/${reportId}`], ["GET", `resume/pdf/${reportId}`], ["POST", `cover-letter/${reportId}`], ["GET", `elevator-pitch/${reportId}`]]
    for (const [method, path] of tries) {
        const body = method === "GET" || method === "DELETE" ? undefined : { task: { id: "0-0", done: true } }
        assert.equal((await call(method, `/api/interview/${path}`, { token: other, body })).status, 404, `${method} ${path}`)
        assert.equal((await call(method, `/api/interview/${path}`, { body })).status, 401, `${method} ${path}`)
    }
})

test("practice, tasks, skills and application details are saved", async () => {
    const path = `/api/interview/report/${reportId}`
    const patch = (body) => call("PATCH", path, { token: priya, body })
    await Promise.all([patch({ task: { id: "0-0", done: true } }), patch({ task: { id: "0-1", done: true } }), patch({ skill: { name: "GraphQL", added: true } })])
    await patch({ task: { id: "0-1", done: false } })
    assert.equal((await patch({ task: { id: "9-9", done: true } })).status, 400)
    assert.equal((await patch({ application: { status: "nonsense" } })).status, 400)
    assert.equal((await patch({ application: { status: "applied", company: "Northwind", appliedOn: "2026-12-01", notes: "Spoke to Sam" }, interviewDate: inDays(3) })).status, 200)
    assert.equal((await call("POST", `/api/interview/practice/${reportId}`, { token: priya, body: { kind: "technical", index: 99, answer: "x" } })).status, 400)
    const { status, data } = await call("POST", `/api/interview/practice/${reportId}`, { token: priya, body: { kind: "technical", index: 1, answer: "I would look at the client first." } })
    assert.equal(status, 201)
    assert.equal(data.attempt.skill, "GraphQL")
    const saved = (await call("GET", path, { token: priya })).data
    assert.deepEqual(saved.interviewReport.doneTasks, ["0-0"])
    assert.deepEqual(saved.interviewReport.addedSkills, ["GraphQL"])
    assert.equal(saved.interviewReport.application.status, "applied")
    assert.equal(saved.attempts.length, 1)
    const progress = (await call("GET", "/api/interview/progress", { token: priya })).data
    assert.equal(progress.totalAnswers, 1)
    assert.equal((await call("GET", "/api/interview/progress", { token: other })).data.totalAnswers, 0)
})

test("a live interview is kept, survives an AI failure and ends with a verdict", async () => {
    const start = await call("POST", `/api/interview/live/${reportId}`, { token: priya, body: { focus: "hr", difficulty: "hard", maxTurns: 4 } })
    assert.equal(start.data.session.focus, "hr")
    const path = `/api/interview/live/session/${start.data.session._id}/reply`
    assert.equal((await call("POST", path, { token: other, body: { reply: "hi" } })).status, 404)
    assert.equal((await call("POST", path, { token: priya, body: { reply: "  " } })).status, 400)
    ai.failNext = "503 UNAVAILABLE"
    assert.equal((await call("POST", path, { token: priya, body: { reply: "First answer" } })).status, 503)
    // A double click counts once
    const twice = await Promise.all([1, 2].map(() => call("POST", path, { token: priya, body: { reply: "First answer" } })))
    assert.deepEqual(twice.map((r) => r.status).sort(), [200, 409])
    let last
    for (let i = 0; i < 3; i++) last = await call("POST", path, { token: priya, body: { reply: `Answer ${i}` } })
    assert.equal(last.data.session.status, "done")
    assert.equal(last.data.session.verdict.decision, "Lean Hire")
    assert.equal(last.data.session.messages.length, 9)
    assert.equal((await call("POST", path, { token: priya, body: { reply: "More" } })).status, 409)
    assert.equal((await call("GET", "/api/interview/progress", { token: priya })).data.interviews.length, 1)
})

test("the resume PDF waits until every doubtful line is settled", async () => {
    const pdf = `/api/interview/resume/pdf/${reportId}`
    assert.equal((await call("GET", pdf, { token: priya })).status, 409)
    const { data } = await call("POST", `/api/interview/resume/${reportId}`, { token: priya })
    assert.equal(data.openChecks, 1)
    assert.ok(!JSON.stringify(data.resumeDraft).includes("40%"))
    assert.equal((await call("GET", pdf, { token: priya })).status, 409)
    data.resumeDraft.experience[0].bullets.pop()
    const saved = await call("PUT", `/api/interview/resume/${reportId}`, { token: priya, body: { resumeDraft: data.resumeDraft } })
    assert.equal(saved.data.openChecks, 0)
    const file = await call("GET", pdf, { token: priya })
    assert.equal(file.status, 200)
    assert.equal(file.data.subarray(0, 5).toString(), "%PDF-")

    // An applicant tracking system has to be able to read it, so read it back; then use it as an upload
    const form = new FormData()
    form.set("resume", new Blob([file.data], { type: "application/pdf" }), "priya.pdf")
    form.set("jobDescription", JOB)
    const upload = await call("POST", "/api/interview", { token: priya, form })
    assert.equal(upload.status, 201)
    assert.match(upload.data.interviewReport.resume, /Kitebank/)
    assert.equal((await call("GET", "/api/interview/saved-resume", { token: priya })).data.savedResume.fileName, "priya.pdf")
    const reuse = await call("POST", "/api/interview", { token: priya, body: { jobDescription: JOB, useSavedResume: "true" } })
    assert.match(reuse.data.interviewReport.resume, /Kitebank/)
    await call("DELETE", "/api/interview/saved-resume", { token: priya })
    assert.equal((await call("POST", "/api/interview", { token: priya, body: { jobDescription: JOB, useSavedResume: "true" } })).status, 400)
})

test("pitch, cover letter and a new plan date", async () => {
    assert.equal((await call("GET", `/api/interview/elevator-pitch/${reportId}`, { token: priya })).data.pitchData.check, "")
    const letter = await call("POST", `/api/interview/cover-letter/${reportId}`, { token: priya })
    assert.equal(letter.data.coverLetter.check, "")
    await call("PUT", `/api/interview/cover-letter/${reportId}`, { token: priya, body: { text: "Mine" } })
    const plan = await call("POST", `/api/interview/report/${reportId}/plan`, { token: priya, body: { interviewDate: inDays(5) } })
    assert.equal(plan.data.preparationPlan.length, 5)
    const saved = (await call("GET", `/api/interview/report/${reportId}`, { token: priya })).data.interviewReport
    assert.equal(saved.coverLetter.text, "Mine")
    assert.deepEqual(saved.doneTasks, [])
})

test("a password reset works once and ends old sessions", async () => {
    const forgot = (email) => call("POST", "/api/auth/forgot-password", { body: { email } })
    const known = await forgot("PRIYA@example.com")
    const unknown = await forgot("nobody@example.com")
    assert.deepEqual(known.data, unknown.data)
    for (let i = 0; i < 50 && !emails.length; i++) await new Promise((r) => setTimeout(r, 20))
    assert.equal(emails.length, 1)
    assert.equal(emails[0].to[0].email, "priya@example.com")
    const token = emails[0].textContent.match(/https:\/\/prepai\.example\/reset-password#([a-f0-9]{64})/)[1]
    const reset = (body) => call("POST", "/api/auth/reset-password", { body })
    assert.equal((await reset({ token, password: "123" })).status, 400)
    assert.equal((await reset({ token: { $ne: "" }, password: "newpass1" })).status, 400)
    assert.equal((await reset({ token: "", password: "newpass1" })).status, 400)
    await new Promise((r) => setTimeout(r, 1000)) // login tokens only know whole seconds
    assert.equal((await reset({ token, password: "newpass1" })).status, 200)
    assert.equal((await reset({ token, password: "again123" })).status, 400)
    assert.equal((await call("GET", "/api/auth/get-me", { token: priya })).status, 401)
    const login = (password) => call("POST", "/api/auth/login", { body: { email: "priya@example.com", password } })
    assert.equal((await login("secret1")).status, 400)
    const fresh = await login("newpass1")
    assert.equal((await call("GET", "/api/auth/get-me", { token: fresh.data.token })).status, 200)
    priya = fresh.data.token
})

test("deleting a plan removes its practice too", async () => {
    assert.equal((await call("DELETE", `/api/interview/report/${reportId}`, { token: priya })).status, 200)
    assert.equal((await call("GET", `/api/interview/report/${reportId}`, { token: priya })).status, 404)
    assert.equal((await call("GET", "/api/interview/progress", { token: priya })).data.totalAnswers, 0)
})

test("only our own website may call the backend from a browser", async () => {
    const { LIVE_SITE } = require("../src/config/site")
    const from = (origin, method = "GET") => realFetch(base + "/api/interview", { method, headers: { origin, authorization: `Bearer ${priya}` } })
    const ours = await from(LIVE_SITE)
    assert.equal(ours.status, 200)
    assert.equal(ours.headers.get("access-control-allow-origin"), LIVE_SITE)
    assert.equal((await from(LIVE_SITE, "OPTIONS")).status, 204)
    assert.equal((await from("https://prepai.example")).status, 200) // CLIENT_URL
    for (const other of ["https://evil.vercel.app", "https://evil.onrender.com", LIVE_SITE + ".evil.com", "null"]) {
        const refused = await from(other)
        assert.equal(refused.status, 403, other)
        assert.equal(refused.headers.get("access-control-allow-origin"), null)
    }

    assert.equal((await from("http://localhost:9999")).status, 200)
    process.env.RENDER = "true"
    process.env.CLIENT_URL = "http://localhost:5173/"
    try {
        assert.equal((await from("http://localhost:9999")).status, 403)
        assert.equal((await from(LIVE_SITE)).status, 200)
        assert.equal(require("../src/config/site").siteUrl(), LIVE_SITE) // emailed links never point to localhost
    } finally {
        delete process.env.RENDER
        process.env.CLIENT_URL = "https://prepai.example"
    }
})
