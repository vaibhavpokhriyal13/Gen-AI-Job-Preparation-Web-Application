const pdfParse = require('pdf-parse')
const { generateInterviewReport, generateResumePDF, evaluateAnswer, generateElevatorPitch, conductLiveInterviewTurn } = require("../services/ai.service")
const interviewReportModel = require("../models/interviewReport.model")


/**
 * @description generate new interview report on the basis of user self description ,resyme pdf, and job description.
 
 */


async function generateInterviewReportController(req, res) {
    try {
        let resumeContent = "";

        // 1. Check if file is uploaded before trying to parse
        if (req.file) {
            try {
                if (typeof pdfParse === 'function') {
                    const pdfData = await pdfParse(req.file.buffer);
                    resumeContent = pdfData?.text || "";
                } else {
                    const PdfClass = pdfParse.PDFParse || pdfParse.default || pdfParse;
                    const parser = new PdfClass({ data: req.file.buffer });
                    const result = await parser.getText();
                    resumeContent = typeof result === 'string' ? result : (result?.text || "");
                    if (typeof parser.destroy === 'function') {
                        await parser.destroy();
                    }
                }
            } catch (parseErr) {
                console.warn("Primary PDF parse attempt failed, trying fallback:", parseErr.message);
                try {
                    const PdfClass = pdfParse.PDFParse || pdfParse.default || pdfParse;
                    const parser = new PdfClass(Uint8Array.from(req.file.buffer));
                    const result = await parser.getText();
                    resumeContent = typeof result === 'string' ? result : (result?.text || "");
                    if (typeof parser.destroy === 'function') {
                        await parser.destroy();
                    }
                } catch (fallbackErr) {
                    console.error("All PDF parse attempts failed:", fallbackErr);
                }
            }
        }

        // Guarantee resumeContent is a pure string (never an object or [object Object])
        if (typeof resumeContent === 'object' && resumeContent !== null) {
            resumeContent = resumeContent.text || "";
        }
        resumeContent = String(resumeContent || "").trim();

        const { selfDescription = "", jobDescription = "" } = req.body;

        if (typeof jobDescription !== "string" || !jobDescription.trim()) {
            return res.status(400).json({ message: "Please paste the job description to continue." });
        }
        if (!resumeContent && !(typeof selfDescription === "string" && selfDescription.trim())) {
            return res.status(400).json({
                message: req.file
                    ? "We couldn't read any text from that PDF. Try another file or add a self-description."
                    : "Please provide either a resume or a self-description to continue."
            });
        }

        // 2. Call the AI service
        const interviewReportByAi = await generateInterviewReport({
            resume: resumeContent,
            selfDescription,
            jobDescription
        });

        // Validation safety check for gibberish/keyboard-mashing inputs
        if (interviewReportByAi.isValid === false) {
            return res.status(400).json({
                message: interviewReportByAi.errorMessage || "The provided job description or candidate profile could not be parsed as valid text. Please verify your input."
            });
        }

        const finalResumeString = typeof resumeContent === 'string' ? resumeContent : (resumeContent?.text || "");

        const { resume: aiEchoedResume, ...cleanAiData } = interviewReportByAi;

        // 3. Save to database
        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: String(finalResumeString),
            selfDescription,
            jobDescription,
            ...cleanAiData
        });

        res.status(201).json({
            message: "Interview report generated successfully",
            interviewReport
        });
    } catch (error) {
        // Log the exact error to console for debugging
        console.error("Error generating interview report:", error);

        let clientMessage = "Error generating interview report. Please try again.";
        const errMsg = error?.message || "";
        if (errMsg.includes("503") || errMsg.includes("high demand") || errMsg.includes("UNAVAILABLE")) {
            clientMessage = "The AI model is experiencing temporary high traffic. Please wait a moment and try again.";
        } else if (errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED")) {
            clientMessage = "Gemini rate limit reached. Please wait a moment before trying again.";
        }

        res.status(500).json({
            message: clientMessage,
            error: error.message
        });
    }
}




/**
 *  @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {
    const { interviewId } = req.params
    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found"
        })
    }
    res.status(200).json({
        message: "Interview report found",
        interviewReport
    })
}


/**
 * @description Controller to get all interview reports of the user.
 */
async function getAllInterviewReportsController(req, res) {
    try {
        // FIX: Using the correct model name (interviewReportModel)
        const interviewReports = await interviewReportModel
            .find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .select("-resume -selfDescription -jobDescription -__v -technicalQuestion -behavioralQuestion -skillGaps -preparationPlan");

        res.status(200).json({
            message: "Interview reports fetched successfully",
            interviewReports
        });
    } catch (error) {
        console.error("Error fetching all reports:", error);
        res.status(500).json({ message: "Error fetching reports" });
    }
}



/**
 * @description Controller to generate resume pdf.
 */
async function generateResumePdfController(req, res) {
    try {
        const { interviewReportId } = req.params

        const interviewReport = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found"
            })
        }

        const { resume, selfDescription, jobDescription } = interviewReport

        const pdfBuffer = await generateResumePDF({
            resume,
            selfDescription,
            jobDescription
        })
        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
        })

        res.send(pdfBuffer);
    } catch (error) {
        console.error("Error generating resume pdf:", error);

        let clientMessage = "Error generating resume pdf. Please try again.";
        const errMsg = error?.message || "";
        if (errMsg.includes("503") || errMsg.includes("high demand") || errMsg.includes("UNAVAILABLE")) {
            clientMessage = "The AI model is experiencing temporary high traffic. Please wait a moment and try again.";
        } else if (errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED")) {
            clientMessage = "Gemini rate limit reached. Please wait a moment before trying again.";
        }

        res.status(500).json({
            message: clientMessage,
            error: error.message
        });
    }
}

async function deleteInterviewReportController(req, res) {
    try {
        const { interviewId } = req.params;
        const result = await interviewReportModel.deleteOne({ _id: interviewId, user: req.user.id });
        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Interview report not found or you are not authorized to delete it"
            });
        }
        res.status(200).json({
            message: "Interview report deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting interview report:", error);
        res.status(500).json({
            message: "Error deleting interview report",
            error: error.message
        });
    }
}

/**
 * @description Controller to evaluate a practice interview answer using AI.
 */
async function evaluateAnswerController(req, res) {
    try {
        const { question, intention, modelAnswer, candidateAnswer } = req.body;
        if (typeof question !== "string" || !question.trim() || typeof candidateAnswer !== "string" || !candidateAnswer.trim()) {
            return res.status(400).json({
                message: "Both the question and your practice answer are required for evaluation."
            });
        }

        const evaluation = await evaluateAnswer({
            question,
            intention,
            modelAnswer,
            candidateAnswer
        });

        res.status(200).json({
            message: "Answer evaluated successfully",
            evaluation
        });
    } catch (error) {
        console.error("Error evaluating answer:", error);
        res.status(500).json({
            message: "Failed to evaluate answer with AI. Please try again.",
            error: error.message
        });
    }
}

/**
 * @description Controller to generate (or return cached) 60-second elevator pitch.
 */
async function getElevatorPitchController(req, res) {
    try {
        const { interviewId } = req.params;
        const regenerate = req.query.regenerate === "true";
        const report = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id });
        if (!report) {
            return res.status(404).json({
                message: "Interview report not found"
            });
        }

        // Return cached elevator pitch if already generated and not regenerating
        if (!regenerate && report.elevatorPitch && report.elevatorPitch.pitch) {
            return res.status(200).json({
                message: "Elevator pitch loaded from cache",
                pitchData: report.elevatorPitch,
                cached: true
            });
        }

        const pitchData = await generateElevatorPitch({
            resume: report.resume,
            jobDescription: report.jobDescription,
            selfDescription: report.selfDescription,
            roleTitle: report.title
        });

        // Persist in MongoDB so future visits don't burn Gemini quota
        report.elevatorPitch = pitchData;
        await report.save();

        res.status(200).json({
            message: "Elevator pitch generated successfully",
            pitchData,
            cached: false
        });
    } catch (error) {
        console.error("Error generating elevator pitch:", error);
        res.status(500).json({
            message: "Failed to generate elevator pitch. Please try again.",
            error: error.message
        });
    }
}

/**
 * @description Controller to conduct a multi-turn live AI interview with dynamic follow-ups.
 */
async function liveInterviewTurnController(req, res) {
    try {
        const { interviewId } = req.params;
        const { history: rawHistory = [], candidateReply: rawReply = "", turnNumber: rawTurn = 1, maxTurns: rawMax = 4 } = req.body;

        // Clamp client-supplied values so a request can't run an unbounded interview or prompt
        const maxTurns = Math.min(Math.max(parseInt(rawMax, 10) || 4, 1), 8);
        // turnNumber === maxTurns + 1 is the verdict turn (see conductLiveInterviewTurn)
        const turnNumber = Math.min(Math.max(parseInt(rawTurn, 10) || 1, 1), maxTurns + 1);
        const candidateReply = String(rawReply || "").slice(0, 5000);
        const history = (Array.isArray(rawHistory) ? rawHistory : [])
            .slice(-20)
            .filter((m) => m && typeof m.text === "string")
            .map((m) => ({ role: m.role === "ai" ? "ai" : "user", text: m.text.slice(0, 5000) }));
        // The client sends the latest reply both in history and as candidateReply; keep it only once
        const last = history[history.length - 1];
        if (last && last.role === "user" && last.text.trim() === candidateReply.trim()) {
            history.pop();
        }

        const report = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id });
        if (!report) {
            return res.status(404).json({
                message: "Interview report not found"
            });
        }

        const turnResult = await conductLiveInterviewTurn({
            resume: report.resume,
            jobDescription: report.jobDescription,
            selfDescription: report.selfDescription,
            roleTitle: report.title,
            history,
            candidateReply,
            turnNumber,
            maxTurns
        });

        res.status(200).json({
            message: "Live interview turn completed",
            turnResult
        });
    } catch (error) {
        console.error("Error in live interview turn:", error);
        res.status(500).json({
            message: "AI interviewer encountered an issue. Please try submitting your response again.",
            error: error.message
        });
    }
}

module.exports = { 
    generateInterviewReportController, 
    getInterviewReportByIdController, 
    getAllInterviewReportsController, 
    generateResumePdfController,
    deleteInterviewReportController,
    evaluateAnswerController,
    getElevatorPitchController,
    liveInterviewTurnController
}