const mongoose = require("mongoose")

const interviewSessionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    report: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewReport", required: true },
    focus: { type: String, enum: ["mixed", "technical", "behavioral", "hr"], default: "mixed" },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
    maxTurns: { type: Number, enum: [4, 6, 8], default: 4 },
    // Questions asked so far. The verdict comes after answer number maxTurns.
    turn: { type: Number, default: 1 },
    messages: [{
        _id: false,
        role: { type: String, enum: ["ai", "user"], required: true },
        text: { type: String, required: true },
        question: { type: String, default: "" },
        topic: { type: String, default: "" }
    }],
    status: { type: String, enum: ["active", "done"], default: "active" },
    verdict: { type: mongoose.Schema.Types.Mixed, default: null }
}, { timestamps: true })

interviewSessionSchema.index({ user: 1, createdAt: 1 })
interviewSessionSchema.index({ report: 1, createdAt: -1 })

module.exports = mongoose.model("InterviewSession", interviewSessionSchema)
