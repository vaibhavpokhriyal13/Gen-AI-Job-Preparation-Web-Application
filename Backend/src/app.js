const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const helmet = require("helmet")
const rateLimit = require("express-rate-limit")
const { isOurSite } = require("./config/site")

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
    max: 400,
    message: { message: "Too many requests from this IP, please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false,
})

// Almost every POST under /api/interview calls the AI, which has a limited free quota
const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 60,
    skip: (req) => req.method !== "POST",
    message: { message: "That’s a lot of practice at once. Take a short break and try again in 15 minutes." },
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

// Each request here can send an email, so it is much stricter
const resetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5,
    message: { message: "Too many reset requests. Try again in 15 minutes." },
    standardHeaders: true,
    legacyHeaders: false,
})

// Tools without a browser send no Origin, and still need a valid token.
// Other websites are refused outright: hiding the reply alone would still run the request.
app.use((req, res, next) => {
    const origin = req.get("origin")
    if (origin && !isOurSite(origin)) return res.status(403).json({ message: "This website isn’t allowed to use PrepAi." })
    next()
})
app.use(cors({ origin: (origin, callback) => callback(null, Boolean(origin) && isOurSite(origin)), credentials: true }))

app.use(express.json({ limit: "200kb" }))
app.use(cookieParser())

const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")

app.use("/api/auth/forgot-password", resetLimiter)
// Every page load checks the session, so only the password routes count toward the strict limit
app.use(["/api/auth/login", "/api/auth/register", "/api/auth/reset-password"], authLimiter)
app.use("/api/auth", authRouter)
app.use("/api/interview", apiLimiter, aiLimiter, interviewRouter)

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

