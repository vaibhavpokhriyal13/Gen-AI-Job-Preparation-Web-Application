const userModel = require("../models/user.model")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")

const getCookieOptions = (req) => {
    // Primary: trust NODE_ENV. Secondary: detect if request comes from a known prod origin.
    const isProduction = process.env.NODE_ENV === "production" ||
        (req.get("origin") && (
            req.get("origin").includes("vercel.app") ||
            req.get("origin").includes("onrender.com") ||
            req.get("origin").includes("netlify.app")
        ));
    return {
        httpOnly: true,
        secure: isProduction,           // must be true for SameSite=None
        sameSite: isProduction ? "none" : "lax",  // none = allow cross-origin cookies
        maxAge: 24 * 60 * 60 * 1000 // 1 day, same as the JWT expiry
    };
};

const getClearCookieOptions = (req) => {
    const isProduction = process.env.NODE_ENV === "production" ||
        (req.get("origin") && (
            req.get("origin").includes("vercel.app") ||
            req.get("origin").includes("onrender.com") ||
            req.get("origin").includes("netlify.app")
        ));
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax"
    };
};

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


module.exports = {
    registerUserController,
    loginUserController,
    logoutUserController,
    getMeController,
}