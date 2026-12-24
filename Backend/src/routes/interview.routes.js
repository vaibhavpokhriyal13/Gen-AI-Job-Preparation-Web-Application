const express = require("express")
const { authUser } = require("../middlewares/auth.middleware")
const upload = require("../middlewares/file.middleware")
const interview = require("../controllers/interview.controller")

// Every route here is private. All of them only touch the signed-in person's own data.
const router = express.Router()
router.use(authUser)

// Plans
router.post("/", upload.single("resume"), interview.createReport)
router.get("/", interview.listReports)
router.get("/progress", interview.getProgress)
router.get("/saved-resume", interview.getSavedResume)
router.delete("/saved-resume", interview.deleteSavedResume)
router.get("/report/:interviewId", interview.getReport)
router.patch("/report/:interviewId", interview.updateReport)
router.delete("/report/:interviewId", interview.deleteReport)
router.post("/report/:interviewId/plan", interview.replan)

// Practice
router.post("/practice/:interviewId", interview.practiceAnswer)
router.get("/elevator-pitch/:interviewId", interview.getPitch)
router.post("/live/:interviewId", interview.startSession)
router.post("/live/session/:sessionId/reply", interview.replyToSession)

// Resume and cover letter
router.post("/resume/:interviewId", interview.createResumeDraft)
router.put("/resume/:interviewId", interview.saveResumeDraft)
router.get("/resume/pdf/:interviewId", interview.downloadResume)
router.post("/cover-letter/:interviewId", interview.createCoverLetter)
router.put("/cover-letter/:interviewId", interview.saveCoverLetter)

module.exports = router
