const mongoose = require("mongoose")

const practiceAttemptSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true },
    report: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewReport", required: true },
    kind: { type: String, enum: ["technical", "behavioral"], required: true },
    index: { type: Number, required: true },
    question: { type: String, required: true },
    skill: { type: String, default: "General" },
    answer: { type: String, required: true },
    score: { type: Number, min: 0, max: 10, required: true },
    evaluation: { type: mongoose.Schema.Types.Mixed, required: true }
}, { timestamps: true })

practiceAttemptSchema.index({ user: 1, createdAt: 1 })
practiceAttemptSchema.index({ report: 1, createdAt: 1 })

module.exports = mongoose.model("PracticeAttempt", practiceAttemptSchema)
