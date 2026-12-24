const test = require("node:test")
const assert = require("node:assert/strict")
const { unsupportedNumbers, mentions, isWritten } = require("../src/services/facts.service")
const { cleanRequirements, scoreMatch, buildSkillGaps } = require("../src/services/score.service")
const { checkDraft, openChecks, renderResumeHtml, shapeDraft } = require("../src/services/resume.service")
const { summarizeProgress } = require("../src/services/practice.service")
const { RESUME, JOB } = require("./fake-ai")

test("numbers that are not in the resume are found", () => {
    assert.deepEqual(unsupportedNumbers("Made it 40% faster for 1200 people", "used by 1,200 people"), ["40"])
    assert.deepEqual(unsupportedNumbers("Led a team of 3", "I led three people"), [])
    assert.deepEqual(unsupportedNumbers("Wrote ES6 and used S3", "JavaScript"), [])
    assert.deepEqual(unsupportedNumbers("approx. 500 student records", "managed students"), ["500"])
})

test("skills match whole words only", () => {
    assert.equal(mentions("I write JavaScript", "Java"), false)
    assert.equal(mentions("I write C++ and C#", "C"), false)
    assert.equal(mentions("Go, Rust and C.", "Go"), true)
    assert.equal(mentions("I go to work", "Go"), false)
    assert.equal(mentions("Built with NodeJS", "Node.js"), true)
    assert.equal(mentions("Built with React", "React.js"), true)
    assert.equal(mentions("What comes next", "Next.js"), false)
    assert.equal(mentions("I know C++", "C++"), true)
    assert.equal(mentions("Deployed to k8s", "Kubernetes", ["k8s"]), true)
    assert.equal(mentions("Designed a REST API", "REST APIs"), true)
})

test("text matches when only the punctuation differs", () => {
    assert.equal(isWritten("Jan 2022 – Present", RESUME), true)
    assert.equal(isWritten("Google", RESUME), false)
})

test("the same input always gets the same score, and it can be explained", () => {
    const requirements = cleanRequirements([
        { skill: "React", importance: "must" }, { skill: "react", importance: "must" }, { skill: "GraphQL", importance: "must" },
        { skill: "Jest", importance: "nice" }, { skill: "Kubernetes", importance: "must" }
    ], JOB)
    assert.deepEqual(requirements.map((r) => r.skill), ["React", "GraphQL", "Jest"])
    const input = { requirements, title: "Senior Frontend Engineer", resume: RESUME, selfDescription: "" }
    const result = scoreMatch(input)
    assert.deepEqual(result, scoreMatch(input))
    // 55 × 1/2 + 20 × 1/1 + 15 × 1/2 + 10 × 4/4
    assert.equal(result.matchScore, 65)
    assert.deepEqual(result.matchedSkills, ["React", "Jest"])
    assert.equal(buildSkillGaps(result.missing, [])[0].skill, "GraphQL")
    // A suggested line without blanks to fill in would be a made-up claim
    assert.match(buildSkillGaps(result.missing, [{ skill: "GraphQL", bulletFix: "Led a move to GraphQL." }])[0].bulletFix, /\[/)
    const better = scoreMatch({ ...input, resume: `${RESUME}\nGraphQL` })
    assert.ok(better.matchScore > result.matchScore)
    assert.equal(scoreMatch({ requirements: [], title: "", resume: "", selfDescription: "x" }).matchScore, 0)
})

test("a resume draft can't smuggle in facts", () => {
    const draft = checkDraft({
        name: "Priya Nair", headline: "Engineer", contact: ["priya@example.com", "github.com/fake"], summary: "Ten years of experience.",
        experience: [
            { title: "Frontend Developer", place: "Google", dates: "Jan 2022 - Present", bullets: [
                { text: "Cut test time by 57%.", source: "Moved the test suite to Jest and cut the run time from 14 to 6 minutes." },
                { text: "Served 9,000 users.", source: "not in the resume" },
                { text: "Built it with GraphQL.", source: "" }
            ] }
        ],
        skills: [{ label: "All", items: ["React", "GraphQL"] }]
    }, { resume: RESUME, selfDescription: "", requirements: [{ skill: "GraphQL", aliases: [] }] })
    const [job] = draft.experience
    assert.equal(job.place, "")
    assert.equal(job.bullets[0].text, "Moved the test suite to Jest and cut the run time from 14 to 6 minutes.")
    assert.equal(job.bullets[0].check, "")
    assert.match(job.bullets[1].check, /9000/)
    assert.match(job.bullets[2].check, /GraphQL/)
    assert.match(draft.summary.check, /10/)
    assert.deepEqual(draft.contact, ["priya@example.com"])
    assert.deepEqual(draft.skills[0].items, ["React"])
    assert.deepEqual(draft.removed, ["Contact: github.com/fake", "Place: Google", "Skill: GraphQL"])
    assert.equal(openChecks(draft), 3)
})

test("the resume page escapes HTML and survives bad input", () => {
    assert.ok(!renderResumeHtml({ name: "<script>alert(1)</script>" }).includes("<script>"))
    for (const bad of [null, "x", { experience: "x", skills: [null], extras: [1, {}] }]) assert.ok(shapeDraft(bad))
})

test("weak answers come back sooner than strong ones", () => {
    const day = 24 * 60 * 60 * 1000
    const now = Date.now()
    const attempt = (index, score, daysAgo) => ({ report: "r", kind: "technical", index, question: `Q${index}`, skill: "React", score, createdAt: new Date(now - daysAgo * day) })
    const progress = summarizeProgress([attempt(0, 3, 2), attempt(1, 9, 2), attempt(2, 3, 9), attempt(2, 8, 1)], [], now)
    assert.deepEqual(progress.due.map((d) => d.question), ["Q0"])
    assert.equal(progress.averageScore, 5.8)
    assert.deepEqual(progress.skills, [{ skill: "React", score: 6.7, tries: 4 }])
    assert.equal(summarizeProgress([], []).averageScore, null)
})
