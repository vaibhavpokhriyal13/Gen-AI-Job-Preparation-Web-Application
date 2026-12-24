const { Router } = require("express");
const authController=require("../controllers/auth.controller")
const authRouter = Router()

const authMiddleware=require("../middlewares/auth.middleware")

/**
 * @route POST /api/auth/register
 * @description Register a new user account
 * @access Public
 */
authRouter.post('/register', authController.registerUserController);


/**
 * @route POST /api/auth/login
 * @description login user with email and password
 * @access Public
 */

authRouter.post("/login",authController.loginUserController);

/**
 * @route GET /api/auth/logout
 * @description clear token from user cookie and add token in the blacklist
 * @access Public
 */

authRouter.get("/logout",authController.logoutUserController)

/**
 * @route GET /api/auth/get-me
 * @description get the current logged in user details
 * @access private
 */

authRouter.get("/get-me",authMiddleware.authUser,authController.getMeController)

/**
 * @route POST /api/auth/forgot-password
 * @description email a one-time password reset link
 * @access Public
 */
authRouter.post("/forgot-password", authController.forgotPasswordController)

/**
 * @route POST /api/auth/reset-password
 * @description choose a new password with the emailed token
 * @access Public
 */
authRouter.post("/reset-password", authController.resetPasswordController)

module.exports = authRouter
