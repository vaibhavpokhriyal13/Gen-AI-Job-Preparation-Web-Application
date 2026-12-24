// Stands in for ai.service.js, so tests are free, fast and always the same.
// It breaks the rules on purpose (a made-up 40%, a skill the person never named)
// so the tests can prove those lines are caught.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const delay = Number(process.env.FAKE_AI_DELAY || 0)

const RESUME = `Priya Nair
priya@example.com | +91 98765 43210 | Pune
Skills: React, TypeScript, Node.js, REST APIs, Jest, Git
Experience
Frontend Developer, Kitebank, Jan 2022 - Present
Built the customer dashboard in React and TypeScript, used by 1,200 customers.
Moved the test suite to Jest and cut the run time from 14 to 6 minutes.
Projects
Student Records App
Built a Node.js app that managed students for my college.
Education
B.Tech Computer Science, Pune University, 2017 - 2021`

const JOB = `Senior Frontend Engineer at Northwind.
You will lead the web app our customers use every day. You must know React, TypeScript, REST APIs and GraphQL. Accessibility matters to us, and you write tests you trust with Jest. Docker is a bonus.`

const question = (question, skill) => ({ question, skill, intention: "They want to hear how you think, not a definition.", answer: "Start with the situation in one sentence. Say what you decided and why, then finish with what changed. Name one thing you would do differently." })

const fake = {
    async generateInterviewReport({ jobDescription, planDays }) {
        if (/asdf/.test(jobDescription)) return { isValid: false, errorMessage: "That job description doesn’t look like real text." }
        const focuses = ["GraphQL basics", "GraphQL in practice", "Accessibility", "Docker basics", "Testing stories", "Behavioral stories", "Full mock interview"]
        return {
            isValid: true,
            errorMessage: "",
            title: "Senior Frontend Engineer",
            company: "Northwind",
            requirements: [
                { skill: "React", aliases: ["React.js"], importance: "must" },
                { skill: "TypeScript", aliases: ["TS"], importance: "must" },
                { skill: "REST APIs", aliases: ["RESTful"], importance: "must" },
                { skill: "GraphQL", aliases: [], importance: "must" },
                { skill: "Accessibility", aliases: ["a11y"], importance: "must" },
                { skill: "Jest", aliases: [], importance: "nice" },
                { skill: "Docker", aliases: [], importance: "nice" },
                { skill: "Kubernetes", aliases: [], importance: "must" } // not in the job description
            ],
            technicalQuestion: [
                question("How would you find and fix a React page that re-renders too often?", "React"),
                question("When would you choose GraphQL over REST for a new product?", "GraphQL"),
                question("How do you keep a large TypeScript codebase easy to change?", "TypeScript"),
                question("How would you make a checkout form work for people who use a keyboard?", "Accessibility"),
                question("What do you leave out when you write tests with Jest?", "Jest")
            ],
            behavioralQuestion: [
                question("Tell me about a time you disagreed with a teammate about code.", "Teamwork"),
                question("How have you helped a junior engineer grow?", "Mentoring"),
                question("Tell me about a release that went wrong.", "Ownership")
            ],
            skillGaps: [
                { skill: "GraphQL", advice: "Build one small screen with GraphQL so you can talk about it honestly.", bulletFix: "Moved [which page] from REST to GraphQL, cutting requests from [number] to [number]." },
                { skill: "Accessibility", advice: "Use one of your own pages with only a keyboard and note what breaks.", bulletFix: "Made [which page] work fully by keyboard and screen reader." }
            ],
            preparationPlan: Array.from({ length: planDays }, (_, i) => ({ day: i + 1, focus: focuses[i === planDays - 1 ? 6 : i % 6], tasks: ["Read for 30 minutes and write five notes", "Build one small example", "Practice one question out loud"] }))
        }
    },
    async generatePlan({ planDays }) {
        return Array.from({ length: planDays }, (_, i) => ({ day: i + 1, focus: i === planDays - 1 ? "Full mock interview" : `Focus ${i + 1}`, tasks: ["Practice two questions", "Rest early"] }))
    },
    async generateResumeDraft() {
        return {
            name: "Priya Nair",
            headline: "Senior Frontend Engineer",
            contact: ["priya@example.com", "+91 98765 43210", "Pune", "linkedin.com/in/made-up"],
            summary: "Frontend developer who builds customer products in React and TypeScript.",
            experience: [{
                title: "Frontend Developer", place: "Kitebank", dates: "Jan 2022 - Present",
                bullets: [
                    { text: "Built the customer dashboard in React and TypeScript, used by 1,200 customers.", source: "Built the customer dashboard in React and TypeScript, used by 1,200 customers.", ask: "" },
                    { text: "Moved the test suite to Jest, making releases 40% faster.", source: "Moved the test suite to Jest and cut the run time from 14 to 6 minutes.", ask: "" },
                    { text: "Introduced GraphQL across the product.", source: "", ask: "" }
                ]
            }],
            projects: [{ title: "Student Records App", place: "", dates: "", bullets: [{ text: "Built a Node.js app that managed students for the college.", source: "Built a Node.js app that managed students for my college.", ask: "How many students were in it?" }] }],
            education: [{ title: "B.Tech Computer Science", place: "Pune University", dates: "2017 - 2021", bullets: [] }],
            skills: [{ label: "Frontend", items: ["React", "TypeScript", "GraphQL"] }, { label: "Tools", items: ["Node.js", "Jest", "Git"] }],
            extras: []
        }
    },
    async generateCoverLetter() {
        return "Dear hiring team,\n\nAt Kitebank I built the customer dashboard that 1,200 customers use, in React and TypeScript.\n\nI also cut our test time from 14 to 6 minutes. Your team cares about tests you can trust, and that is work I enjoy.\n\nKind regards,\nPriya Nair"
    },
    async evaluateAnswer({ candidateAnswer }) {
        const words = candidateAnswer.split(/\s+/).length
        const score = words < 8 ? 3 : words < 20 ? 6 : 8
        return {
            score,
            summary: score < 5 ? "This is too short to judge. Say what you did and what changed." : "You gave a clear example. Finish with the result so it lands.",
            starCheck: { hasSituation: true, hasTask: words > 8, hasAction: words > 8, hasResult: words > 20 },
            strengths: score < 5 ? [] : ["You named a real project"],
            improvements: ["End with one number that shows what changed"],
            fillerWords: { count: 0, detected: [] }
        }
    },
    async generateElevatorPitch() {
        return {
            pitch: "I am a frontend developer at Kitebank, where I build the customer dashboard in React and TypeScript. About 1,200 customers use it. Last year I moved our tests to Jest and cut the run time from 14 to 6 minutes. Before that I studied computer science in Pune and built an app that managed student records. Your team cares about tests you can trust, and that is the work I want to do next.",
            hook: "", coreProof: "", closer: "",
            keyKeywords: ["Dashboard at Kitebank", "1,200 customers", "14 to 6 minutes", "Why this job"],
            estimatedSeconds: 40
        }
    },
    async conductLiveInterviewTurn({ turn, maxTurns, focus }) {
        if (turn > maxTurns) {
            return { closing: "Thank you, that was a good conversation.", decision: "Lean Hire", overallScore: 74, technicalDepth: 7, communication: 8, problemSolving: 7, summary: "You explain your decisions clearly. Bring numbers earlier, because two answers needed a follow-up.", strengths: ["Naming the trade-off before your choice", "Examples from work you led yourself"], growthAreas: ["Opening with the before and after numbers", "GraphQL caching"] }
        }
        const questions = ["Tell me about the customer dashboard. What was hard about it?", "What did you measure, and what changed?", "Your next team is moving to GraphQL. What would you check first?", "A junior engineer disagrees with your review. What do you do?"]
        return { reaction: turn === 1 ? "Hello, good to meet you." : "Thanks, that helps.", question: questions[(turn - 1) % 4], hint: "Pick one project and stay with it.", topic: focus === "hr" ? "Motivation" : "Dashboard" }
    }
}

for (const name of Object.keys(fake)) {
    const run = fake[name]
    fake[name] = async (input) => {
        if (delay) await wait(delay)
        if (fake.failNext) { const error = fake.failNext; fake.failNext = null; throw new Error(error) }
        return run(input)
    }
}

/** Must run before the app is loaded. */
function install() {
    const path = require.resolve("../src/services/ai.service")
    require.cache[path] = { id: path, filename: path, loaded: true, exports: fake }
    return fake
}

module.exports = { install, RESUME, JOB }
