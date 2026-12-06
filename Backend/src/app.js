const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const helmet = require("helmet")
const rateLimit = require("express-rate-limit")

const app = express()

app.set("trust proxy", 1);

// Trust proxy header setup and basic secure HTTP headers
app.use(helmet())

// Custom NoSQL query injection prevention (compatible with Express 5 req.query getter)
const mongoSanitizer = (req, res, next) => {
    const sanitize = (obj) => {
        if (obj && typeof obj === 'object') {
            for (const key in obj) {
                if (key.startsWith('$')) {
                    delete obj[key]
                } else {
                    sanitize(obj[key])
                }
            }
        }
    }
    sanitize(req.body)
    sanitize(req.query)
    sanitize(req.params)
    next()
}
app.use(mongoSanitizer)


// Limiters to prevent service spam and brute forcing
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 150,
    message: { message: "Too many requests from this IP, please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false,
})

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30,
    message: { message: "Too many login/registration attempts, please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false,
})

const allowedOrigins = [
    process.env.CLIENT_URL,
    "http://localhost:5173",
    "http://localhost:3000"
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);
        let hostname = "";
        try { hostname = new URL(origin).hostname } catch { return callback(null, false) }
        const isAllowed = allowedOrigins.includes(origin) ||
            hostname === "localhost" ||
            hostname.endsWith(".vercel.app") ||
            hostname.endsWith(".onrender.com");
        if (isAllowed) {
            callback(null, true);
        } else {
            callback(null, false);
        }
    },
    credentials: true
}));

app.use(express.json({ limit: "200kb" }))
app.use(cookieParser())

const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")

app.use("/api/auth", authLimiter, authRouter)
app.use("/api/interview", apiLimiter, interviewRouter)

// Central JSON error handler: invalid ObjectIds, upload errors and anything uncaught
// come back as JSON instead of Express's default HTML page.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    if (err?.name === "CastError") {
        return res.status(404).json({ message: "Interview report not found" })
    }
    if (err?.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "Resume file must be 3 MB or smaller" })
    }
    if (err?.status === 400 || err?.type === "entity.parse.failed" || err?.isUploadError) {
        return res.status(400).json({ message: err.message || "Invalid request" })
    }
    if (err?.type === "entity.too.large") {
        return res.status(413).json({ message: "Request is too large" })
    }
    console.error("Unhandled error:", err)
    res.status(500).json({ message: "Something went wrong. Please try again." })
})

module.exports = app

