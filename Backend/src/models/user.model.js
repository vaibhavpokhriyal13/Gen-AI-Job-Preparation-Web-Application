const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        unique: [true, "Username already taken"],
        required: true,
        trim: true,
    },

    email: {
        type: String,
        unique: [true, "Email already registered"],
        required: true,
        lowercase: true,
        trim: true,
    },

    password: {
        type: String,
        required: true,
        minlength: [6, "Password must be at least 6 characters"],
    },

    // Reused for new plans, so the PDF is uploaded only once
    savedResume: {
        text: { type: String, default: "" },
        fileName: { type: String, default: "" },
        savedAt: { type: Date, default: null }
    },

    // Only a hash of the emailed token is stored
    resetTokenHash: { type: String, default: "" },
    resetTokenExpires: { type: Date, default: null },
    // Sessions that began before this moment are no longer valid
    passwordChangedAt: { type: Date, default: null }
}, {
    timestamps: true
});

module.exports = mongoose.model("users", userSchema);