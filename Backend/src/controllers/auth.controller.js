const userModel = require("../models/user.model")
const crypto = require("crypto")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")
const { isEmailReady, sendPasswordResetEmail } = require("../services/email.service")
const { isProduction, siteUrl } = require("../config/site")

const getClearCookieOptions = (req) => {
    // The live website is on another address, which browsers only allow with these two settings
    const crossSite = isProduction() || (req.get("origin") || "").startsWith("https://")
    return { httpOnly: true, secure: crossSite, sameSite: crossSite ? "none" : "lax" }
}

const getCookieOptions = (req) => ({
    ...getClearCookieOptions(req),
    maxAge: 24 * 60 * 60 * 1000 // 1 day, same as the JWT expiry
})

/**
 * @route POST /api/auth/register
 * @description Register a new user by creating an account with username, email, and password
 * @access Public
 */

async function registerUserController(req, res) {

    const { username, email, password } = req.body


    if (typeof username !== "string" || typeof email !== "string" || typeof password !== "string" ||
        !username.trim() || !email.trim() || !password) {
        return res.status(400).json({
            message: "Please provide username,email and password"
        })
    }
    // The schema's minlength only sees the bcrypt hash, so check the raw password here
    if (password.length < 6) {
        return res.status(400).json({
            message: "Password must be at least 6 characters"
        })
    }
    const isUserAlreadyExists = await userModel.findOne({
        $or: [{ username: username.trim() }, { email: email.trim().toLowerCase() }]
    });
    if (isUserAlreadyExists) {
        return res.status(400).json({
            message: "Account already exists with this email address or username"
        });
    }


    const hash = await bcrypt.hash(password, 10)

    const user = await userModel.create({
        username,
        email,
        password: hash
    })

    const token = jwt.sign(
        { id: user._id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    )

    res.cookie("token", token, getCookieOptions(req))

    res.status(201).json({
        message: "User registered successfully",
        token, // also return in body for mobile localStorage fallback
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })
}

/**
 * @name loginUserController
 * @description login a user, expects email and password in the request body
 * @access Public
 */

async function loginUserController(req, res) {
    const { email, password } = req.body

    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
        return res.status(400).json({
            message: "Invalid email or password"
        })
    }

    const user = await userModel.findOne({ email: email.trim().toLowerCase() })

    if (!user) {
        return res.status(400).json({
            message: "Invalid email or password"
        })
    }
    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
        return res.status(400).json({
            message: "Invalid email or password"
        })
    }

    const token = jwt.sign(
        { id: user._id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    )

    res.cookie("token", token, getCookieOptions(req))
    res.status(200).json({
        message: "User loggedIn successfully",
        token, // also return in body for mobile localStorage fallback
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })



}

/**
 * @name logoutUserController
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */


async function logoutUserController(req, res) {
    // Blacklist both the cookie token and the Authorization header token (mobile fallback)
    const tokens = new Set()
    if (req.cookies.token) tokens.add(req.cookies.token)
    const authHeader = req.headers["authorization"]
    if (authHeader && authHeader.startsWith("Bearer ")) tokens.add(authHeader.split(" ")[1])
    for (const token of tokens) {
        await tokenBlacklistModel.create({ token })
    }

    res.clearCookie("token", getClearCookieOptions(req))

    res.status(200).json({
        message: "User logged out successfully"
    })

}

/**
 * @name getMeController
 * @description get the current logged in user details
 * @access private
 */

async function getMeController(req, res) {
    const user = await userModel.findById(req.user.id)

    if (!user) {
        return res.status(401).json({
            message: "User no longer exists"
        })
    }

    res.status(200).json({
        message: "User detail fetched Successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })


}


const RESET_MINUTES = 30
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex")

/**
 * @name forgotPasswordController
 * @description email a one-time link for choosing a new password
 * @access public
 */
async function forgotPasswordController(req, res) {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : ""
    if (!email) return res.status(400).json({ message: "Enter your email address." })
    if (!isEmailReady() && isProduction()) {
        console.error("Password reset needs BREVO_API_KEY and EMAIL_FROM")
        return res.status(503).json({ message: "Password reset emails aren’t available right now." })
    }

    // Same answer whether or not the account exists, so nobody can test who has one.
    // The work happens after the answer, so the response time gives nothing away either.
    res.json({ message: "If that email has an account, a reset link is on its way." })
    try {
        const user = await userModel.findOne({ email })
        if (!user) return
        const token = crypto.randomBytes(32).toString("hex")
        user.resetTokenHash = hashToken(token)
        user.resetTokenExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000)
        await user.save()
        // The address comes from settings, never from the request, so a link can't point elsewhere
        await sendPasswordResetEmail({ to: user.email, username: user.username, link: `${siteUrl()}/reset-password#${token}` })
    } catch (error) {
        console.error("Could not send password reset email:", error.message)
    }
}

/**
 * @name resetPasswordController
 * @description set a new password with the emailed token, and end every earlier session
 * @access public
 */
async function resetPasswordController(req, res) {
    const { token, password } = req.body
    if (typeof password !== "string" || password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters" })
    }
    const valid = typeof token === "string" && /^[a-f0-9]{64}$/.test(token)
    // Clearing the token in the same step means a link can only ever work once
    const user = valid && await userModel.findOneAndUpdate(
        { resetTokenHash: hashToken(token), resetTokenExpires: { $gt: new Date() } },
        {
            password: await bcrypt.hash(password, 10),
            resetTokenHash: "",
            resetTokenExpires: null,
            // Login tokens only store whole seconds
            passwordChangedAt: new Date(Math.floor(Date.now() / 1000) * 1000)
        }
    )
    if (!user) return res.status(400).json({ message: "This link has expired or was already used. Ask for a new one." })
    res.json({ message: "Your password is changed. You can sign in now." })
}

module.exports = {
    forgotPasswordController,
    resetPasswordController,
    registerUserController,
    loginUserController,
    logoutUserController,
    getMeController,
}