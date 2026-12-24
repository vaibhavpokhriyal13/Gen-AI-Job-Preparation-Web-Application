const crypto = require("crypto")
const pdfParse = require("pdf-parse")
const ai = require("../services/ai.service")
const { htmlToPdf } = require("../services/pdf.service")
const { cleanRequirements, scoreMatch, buildSkillGaps } = require("../services/score.service")
const { shapeDraft, checkDraft, openChecks, renderResumeHtml } = require("../services/resume.service")
const { unsupportedNumbers } = require("../services/facts.service")
const { summarizeProgress } = require("../services/practice.service")
const reportModel = require("../models/interviewReport.model")
const attemptModel = require("../models/practiceAttempt.model")
const sessionModel = require("../models/interviewSession.model")
const userModel = require("../models/user.model")

const DAY = 24 * 60 * 60 * 1000
const MAX_TEXT = 20000

/** An error whose message is safe and useful to show to the person. */
class UserError extends Error {
    constructor(status, message) {
        super(message)
        this.userStatus = status
    }
}

/** Wraps a controller: known problems keep their message, AI outages get a clear one. */
const handle = (fallback, controller) => async (req, res, next) => {
    try {
        await controller(req, res)
    } catch (error) {
        if (error.userStatus) return res.status(error.userStatus).json({ message: error.message })
        if (error.name === "CastError") return next(error)
        console.error(`${fallback}`, error)
        const details = String(error?.message || "")
        if (/503|high demand|UNAVAILABLE/.test(details)) {
            return res.status(503).json({ message: "The AI is very busy right now. Wait a moment and try again." })
        }
        if (/429|RESOURCE_EXHAUSTED/.test(details)) {
            return res.status(503).json({ message: "The free AI limit is used up for now. Try again later." })
        }
        res.status(500).json({ message: fallback })
    }
}

const cleanText = (value, max = MAX_TEXT) => (typeof value === "string" ? value.trim().slice(0, max) : "")

async function findReport(req, id = req.params.interviewId) {
    const report = await reportModel.findOne({ _id: id, user: req.user.id })
    if (!report) throw new UserError(404, "Interview plan not found")
    return report
}

/** "2027-01-15" → Date, or null when empty. */
function parseDay(value, label) {
    if (value === undefined || value === null || value === "") return null
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? new Date(`${value}T00:00:00Z`) : new Date(NaN)
    if (Number.isNaN(date.getTime())) throw new UserError(400, `Choose a valid ${label}.`)
    return date
}

/** The plan fits the time left: 1 to 14 days, or 7 when there is no date. */
function planDaysUntil(date, now = Date.now()) {
    if (!date) return 7
    const days = Math.ceil((date.getTime() - now) / DAY)
    // One day of slack, because "today" differs between time zones
    if (days < -1) throw new UserError(400, "The interview date is in the past.")
    return Math.min(Math.max(days, 1), 14)
}

async function readPdf(file) {
    try {
        const parser = new pdfParse.PDFParse({ data: file.buffer })
        try {
            return cleanText((await parser.getText()).text)
        } finally {
            await parser.destroy()
        }
    } catch (error) {
        console.warn("Could not read PDF:", error.message)
        return ""
    }
}

const createReport = handle("We couldn’t prepare your interview. Please try again.", async (req, res) => {
    const jobDescription = cleanText(req.body.jobDescription)
    const selfDescription = cleanText(req.body.selfDescription)
    if (!jobDescription) throw new UserError(400, "Paste the job description to continue.")
    const interviewDate = parseDay(req.body.interviewDate, "interview date")
    const planDays = planDaysUntil(interviewDate)

    let resume = ""
    if (req.file) {
        resume = await readPdf(req.file)
        if (!resume && !selfDescription) {
            throw new UserError(400, "We couldn’t read any text in that PDF. Try another file, or write a few lines about yourself.")
        }
        if (resume && req.body.saveResume !== "false") {
            await userModel.updateOne({ _id: req.user.id }, { savedResume: { text: resume, fileName: cleanText(req.file.originalname, 120), savedAt: new Date() } })
        }
    } else if (req.body.useSavedResume === "true") {
        const user = await userModel.findById(req.user.id).select("savedResume")
        resume = user?.savedResume?.text || ""
    }
    if (!resume && !selfDescription) throw new UserError(400, "Add your resume or a few lines about yourself to continue.")

    const result = await ai.generateInterviewReport({ resume, selfDescription, jobDescription, planDays })
    if (result.isValid === false) {
        throw new UserError(400, result.errorMessage || "We couldn’t understand that text. Check the job description and your details.")
    }

    // Reuse the requirements from an earlier plan for the same job, so the score only changes when the resume does
    const jobHash = crypto.createHash("sha256").update(jobDescription.toLowerCase().replace(/\s+/g, " ")).digest("hex")
    const earlier = await reportModel.findOne({ user: req.user.id, jobHash, "requirements.0": { $exists: true } }).sort({ createdAt: 1 }).select("requirements title")
    const requirements = earlier ? earlier.requirements.map((r) => r.toObject()) : cleanRequirements(result.requirements, jobDescription)
    const title = earlier?.title || cleanText(result.title, 120) || "Interview"
    const { missing, ...score } = scoreMatch({ requirements, title, resume, selfDescription })

    const interviewReport = await reportModel.create({
        user: req.user.id,
        resume,
        selfDescription,
        jobDescription,
        jobHash,
        title,
        requirements,
        ...score,
        skillGaps: buildSkillGaps(missing, result.skillGaps),
        technicalQuestion: result.technicalQuestion,
        behavioralQuestion: result.behavioralQuestion,
        preparationPlan: result.preparationPlan,
        interviewDate,
        application: { company: cleanText(result.company, 120) }
    })
    res.status(201).json({ interviewReport })
})

const getReport = handle("We couldn’t load this interview plan.", async (req, res) => {
    const [interviewReport, attempts, sessions] = await Promise.all([
        findReport(req),
        attemptModel.find({ report: req.params.interviewId, user: req.user.id }).sort({ createdAt: 1 }).lean(),
        sessionModel.find({ report: req.params.interviewId, user: req.user.id }).sort({ createdAt: -1 }).lean()
    ])
    res.json({ interviewReport, attempts, sessions, resumeChecks: interviewReport.resumeDraft ? openChecks(interviewReport.resumeDraft) : 0 })
})

const listReports = handle("We couldn’t load your interview plans.", async (req, res) => {
    const interviewReports = await reportModel.find({ user: req.user.id }).sort({ createdAt: -1 })
        .select("title matchScore createdAt application interviewDate doneTasks preparationPlan.day")
    res.json({ interviewReports })
})

const deleteReport = handle("We couldn’t delete this interview plan.", async (req, res) => {
    const report = await findReport(req)
    await Promise.all([
        attemptModel.deleteMany({ report: report._id, user: req.user.id }),
        sessionModel.deleteMany({ report: report._id, user: req.user.id })
    ])
    await report.deleteOne()
    res.json({ message: "Interview plan deleted" })
})

/** Small changes the page saves as you go: finished tasks, added skills and application details. */
const updateReport = handle("We couldn’t save that change.", async (req, res) => {
    const report = await findReport(req)
    const { task, skill, application, interviewDate } = req.body
    // Atomic updates, so two quick clicks can't overwrite each other
    const update = {}
    const toggle = (field, value, on) => { update[on ? "$addToSet" : "$pull"] = { [field]: value } }
    if (task) {
        const [day, index] = String(task.id).split("-").map(Number)
        if (!report.preparationPlan[day]?.tasks?.[index]) throw new UserError(400, "That task isn’t in this plan.")
        toggle("doneTasks", `${day}-${index}`, task.done === true)
    } else if (skill) {
        if (!report.skillGaps.some((g) => g.skill === skill.name)) throw new UserError(400, "That skill isn’t in this plan.")
        toggle("addedSkills", skill.name, skill.added === true)
    } else if (application) {
        const statuses = reportModel.schema.path("application.status").enumValues
        if (!statuses.includes(application.status)) throw new UserError(400, "Choose a status from the list.")
        update.$set = {
            "application.status": application.status,
            "application.company": cleanText(application.company, 120),
            "application.notes": cleanText(application.notes, 2000),
            "application.appliedOn": parseDay(application.appliedOn, "applied date"),
            "application.followUpOn": parseDay(application.followUpOn, "follow-up date"),
            interviewDate: parseDay(interviewDate, "interview date")
        }
    } else {
        throw new UserError(400, "Nothing to save.")
    }
    const saved = await reportModel.findOneAndUpdate({ _id: report._id, user: req.user.id }, update, { returnDocument: "after" })
    res.json({ doneTasks: saved.doneTasks, addedSkills: saved.addedSkills, application: saved.application, interviewDate: saved.interviewDate })
})

/** Rewrite the road map to fit an interview date. */
const replan = handle("We couldn’t write a new plan. Please try again.", async (req, res) => {
    const report = await findReport(req)
    const interviewDate = parseDay(req.body.interviewDate, "interview date")
    if (!interviewDate) throw new UserError(400, "Choose the interview date first.")
    const preparationPlan = await ai.generatePlan({ title: report.title, skillGaps: report.skillGaps, planDays: planDaysUntil(interviewDate) })
    report.set({ preparationPlan, interviewDate, doneTasks: [] })
    await report.save()
    res.json({ preparationPlan: report.preparationPlan, interviewDate, doneTasks: [] })
})

const practiceAnswer = handle("We couldn’t check your answer. Please try again.", async (req, res) => {
    const report = await findReport(req)
    const { kind, index } = req.body
    const answer = cleanText(req.body.answer, 5000)
    const item = { technical: report.technicalQuestion, behavioral: report.behavioralQuestion }[kind]?.[index]
    if (!item) throw new UserError(400, "That question isn’t in this plan.")
    if (!answer) throw new UserError(400, "Write or say a few words first.")
    const evaluation = await ai.evaluateAnswer({ question: item.question, intention: item.intention, modelAnswer: item.answer, candidateAnswer: answer })
    const score = Math.min(Math.max(Math.round(Number(evaluation.score)) || 1, 1), 10)
    const attempt = await attemptModel.create({
        user: req.user.id,
        report: report._id,
        kind,
        index,
        question: item.question,
        skill: item.skill || (kind === "technical" ? "Technical" : "Behavioral"),
        answer,
        score,
        evaluation: { ...evaluation, score }
    })
    res.status(201).json({ attempt })
})

const askNext = (report, session, messages, turn) => ai.conductLiveInterviewTurn({
    resume: report.resume,
    jobDescription: report.jobDescription,
    selfDescription: report.selfDescription,
    roleTitle: report.title,
    messages,
    turn,
    maxTurns: session.maxTurns,
    focus: session.focus,
    difficulty: session.difficulty
})

const aiMessage = (step) => ({
    role: "ai",
    text: `${step.reaction ? `${step.reaction} ` : ""}${step.question}`,
    question: step.question,
    topic: step.topic || ""
})

const startSession = handle("We couldn’t start the interview. Please try again.", async (req, res) => {
    const report = await findReport(req)
    const pick = (field, value) => {
        const path = sessionModel.schema.path(field)
        const options = field === "maxTurns" ? [4, 6, 8] : path.enumValues
        return options.includes(value) ? value : path.defaultValue
    }
    const session = new sessionModel({
        user: req.user.id,
        report: report._id,
        focus: pick("focus", req.body.focus),
        difficulty: pick("difficulty", req.body.difficulty),
        maxTurns: pick("maxTurns", Number(req.body.maxTurns))
    })
    const step = await askNext(report, session, [], 1)
    session.messages.push(aiMessage(step))
    await session.save()
    // Only one interview per plan stays open
    await sessionModel.deleteMany({ report: report._id, user: req.user.id, status: "active", _id: { $ne: session._id } })
    res.status(201).json({ session, hint: step.hint || "" })
})

const replyToSession = handle("The interviewer didn’t get that. Please send your answer again.", async (req, res) => {
    const reply = cleanText(req.body.reply, 5000)
    if (!reply) throw new UserError(400, "Say or type an answer first.")
    const session = await sessionModel.findOne({ _id: req.params.sessionId, user: req.user.id })
    if (!session) throw new UserError(404, "Interview not found")
    if (session.status === "done") throw new UserError(409, "This interview is already finished.")
    const report = await findReport(req, session.report)

    const turn = session.turn + 1
    const messages = [...session.messages.map((m) => m.toObject()), { role: "user", text: reply }]
    const step = await askNext(report, session, messages, turn)

    const change = { turn }
    if (turn > session.maxTurns) {
        const { closing, ...verdict } = step
        messages.push({ role: "ai", text: closing || "Thank you for your time." })
        const clamp = (value, max) => Math.min(Math.max(Math.round(Number(value)) || 0, 0), max)
        change.status = "done"
        change.verdict = {
            ...verdict,
            overallScore: clamp(verdict.overallScore, 100),
            technicalDepth: clamp(verdict.technicalDepth, 10),
            communication: clamp(verdict.communication, 10),
            problemSolving: clamp(verdict.problemSolving, 10)
        }
    } else {
        messages.push(aiMessage(step))
    }
    change.messages = messages
    // The turn check stops a double click from answering twice
    const saved = await sessionModel.findOneAndUpdate({ _id: session._id, turn: session.turn }, change, { returnDocument: "after" })
    if (!saved) throw new UserError(409, "That answer was already sent. Reload the page to continue.")
    res.json({ session: saved, hint: step.hint || "" })
})

const getPitch = handle("We couldn’t write your pitch. Please try again.", async (req, res) => {
    const report = await findReport(req)
    if (req.query.regenerate !== "true" && report.elevatorPitch?.pitch) return res.json({ pitchData: report.elevatorPitch })
    const pitch = await ai.generateElevatorPitch({
        resume: report.resume,
        jobDescription: report.jobDescription,
        selfDescription: report.selfDescription,
        roleTitle: report.title
    })
    const numbers = unsupportedNumbers(pitch.pitch, `${report.resume}\n${report.selfDescription}`)
    report.elevatorPitch = { ...pitch, check: numbers.length ? `Check this before you say it: your resume doesn’t mention ${numbers.join(" or ")}.` : "" }
    await report.save()
    res.json({ pitchData: report.elevatorPitch })
})

const createResumeDraft = handle("We couldn’t write your resume. Please try again.", async (req, res) => {
    const report = await findReport(req)
    const raw = await ai.generateResumeDraft(report)
    const resumeDraft = checkDraft(raw, report)
    report.resumeDraft = resumeDraft
    await report.save()
    res.status(201).json({ resumeDraft, openChecks: openChecks(resumeDraft) })
})

const saveResumeDraft = handle("We couldn’t save your resume.", async (req, res) => {
    const report = await findReport(req)
    if (!report.resumeDraft) throw new UserError(404, "Write the resume first.")
    report.resumeDraft = shapeDraft(req.body.resumeDraft)
    report.markModified("resumeDraft")
    await report.save()
    res.json({ resumeDraft: report.resumeDraft, openChecks: openChecks(report.resumeDraft) })
})

const downloadResume = handle("We couldn’t make the PDF. Please try again.", async (req, res) => {
    const report = await findReport(req)
    if (!report.resumeDraft) throw new UserError(409, "Write the resume first.")
    const open = openChecks(report.resumeDraft)
    if (open) throw new UserError(409, `Check ${open === 1 ? "one more line" : `${open} more lines`} before you download.`)
    const pdf = await htmlToPdf(renderResumeHtml(report.resumeDraft))
    res.set({ "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="resume_${report._id}.pdf"` })
    res.send(pdf)
})

const createCoverLetter = handle("We couldn’t write your cover letter. Please try again.", async (req, res) => {
    const report = await findReport(req)
    const text = cleanText(await ai.generateCoverLetter({
        resume: report.resume,
        selfDescription: report.selfDescription,
        jobDescription: report.jobDescription,
        title: report.title,
        company: report.application?.company
    }), 6000)
    const numbers = unsupportedNumbers(text, `${report.resume}\n${report.selfDescription}\n${report.jobDescription}`)
    report.coverLetter = { text, check: numbers.length ? `Check this before you send it: your resume doesn’t mention ${numbers.join(" or ")}.` : "" }
    await report.save()
    res.status(201).json({ coverLetter: report.coverLetter })
})

const saveCoverLetter = handle("We couldn’t save your cover letter.", async (req, res) => {
    const report = await findReport(req)
    report.coverLetter = { text: cleanText(req.body.text, 6000), check: "" }
    await report.save()
    res.json({ coverLetter: report.coverLetter })
})

const getSavedResume = handle("We couldn’t load your saved resume.", async (req, res) => {
    const user = await userModel.findById(req.user.id).select("savedResume")
    const saved = user?.savedResume
    res.json({ savedResume: saved?.text ? { fileName: saved.fileName, savedAt: saved.savedAt } : null })
})

const deleteSavedResume = handle("We couldn’t remove your saved resume.", async (req, res) => {
    await userModel.updateOne({ _id: req.user.id }, { savedResume: { text: "", fileName: "", savedAt: null } })
    res.json({ savedResume: null })
})

const getProgress = handle("We couldn’t load your progress.", async (req, res) => {
    const [attempts, sessions] = await Promise.all([
        attemptModel.find({ user: req.user.id }).sort({ createdAt: 1 }).select("-evaluation -answer").lean(),
        sessionModel.find({ user: req.user.id, status: "done" }).sort({ createdAt: 1 }).select("-messages").lean()
    ])
    res.json(summarizeProgress(attempts, sessions))
})

module.exports = {
    planDaysUntil,
    createReport, getReport, listReports, deleteReport, updateReport, replan,
    practiceAnswer, startSession, replyToSession, getPitch,
    createResumeDraft, saveResumeDraft, downloadResume, createCoverLetter, saveCoverLetter,
    getSavedResume, deleteSavedResume, getProgress
}
