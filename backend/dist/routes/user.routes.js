"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const node_crypto_1 = require("node:crypto");
const browser_auth_1 = require("../config/browser-auth");
const api_error_1 = __importDefault(require("../utils/api-error"));
const emailVerification_controller_1 = require("../controllers/emailVerification.controller");
const user_controller_1 = require("../controllers/user.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const passport_1 = __importDefault(require("../config/passport"));
const rateLimitMiddleware_1 = require("../middleware/rateLimitMiddleware");
const router = express_1.default.Router();
router.post("/register", rateLimitMiddleware_1.authLimiter, user_controller_1.registerUser);
router.post("/login", rateLimitMiddleware_1.authLimiter, user_controller_1.loginUser);
router.get("/profile", auth_middleware_1.authenticate, user_controller_1.userProfile);
router.put("/update-profile", auth_middleware_1.authenticate, user_controller_1.updateProfile);
router.put("/update-password", auth_middleware_1.authenticate, user_controller_1.updatePassword);
const stateCookie = "google_oauth_state";
const stateOptions = {
    ...browser_auth_1.authCookieOptions,
    path: "/api/users/google/callback",
};
router.get("/google", rateLimitMiddleware_1.authLimiter, (req, res, next) => {
    const state = (0, node_crypto_1.randomBytes)(32).toString("hex");
    res.cookie(stateCookie, state, { ...stateOptions, maxAge: 10 * 60 * 1000 });
    passport_1.default.authenticate("google", {
        scope: ["profile", "email"],
        state,
        session: false,
    })(req, res, next);
});
router.get("/google/callback", rateLimitMiddleware_1.authLimiter, (req, res, next) => {
    const expected = req.cookies?.[stateCookie];
    const provided = req.query.state;
    res.clearCookie(stateCookie, stateOptions);
    if (typeof expected !== "string" ||
        typeof provided !== "string" ||
        !/^[a-f\d]{64}$/.test(expected) ||
        !/^[a-f\d]{64}$/.test(provided) ||
        !(0, node_crypto_1.timingSafeEqual)(Buffer.from(expected), Buffer.from(provided))) {
        return next(new api_error_1.default(400, "Google sign-in state is invalid or expired"));
    }
    next();
}, passport_1.default.authenticate("google", { session: false }), user_controller_1.googleCallback);
router.post("/forgot-password", rateLimitMiddleware_1.forgotPasswordLimiter, user_controller_1.forgotPassword);
router.put("/reset-password", rateLimitMiddleware_1.authLimiter, user_controller_1.resetPassword);
router.post("/refresh", rateLimitMiddleware_1.authLimiter, user_controller_1.refresh);
router.post("/email-verification", auth_middleware_1.authenticate, rateLimitMiddleware_1.emailVerificationLimiter, emailVerification_controller_1.requestEmailVerification);
router.post("/verify-email", rateLimitMiddleware_1.authLimiter, emailVerification_controller_1.verifyEmail);
router.post("/logout", user_controller_1.logout);
router.post("/logout-all", auth_middleware_1.authenticate, user_controller_1.logoutAll);
router.get("/sessions", auth_middleware_1.authenticate, user_controller_1.listSessions);
router.delete("/sessions/:id", auth_middleware_1.authenticate, user_controller_1.logoutDevice);
exports.default = router;
