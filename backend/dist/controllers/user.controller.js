"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logoutDevice = exports.listSessions = exports.logoutAll = exports.logout = exports.refresh = exports.resetPassword = exports.forgotPassword = exports.googleCallback = exports.updatePassword = exports.updateProfile = exports.userProfile = exports.loginUser = exports.registerUser = void 0;
const api_error_1 = __importDefault(require("../utils/api-error"));
const user_model_1 = __importDefault(require("../models/user.model"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const api_response_1 = __importDefault(require("../utils/api-response"));
const jwt_1 = require("../utils/jwt");
const authToken_1 = __importDefault(require("../models/authToken"));
const sendmail_1 = require("../services/sendmail");
const resetTokenGeneration_1 = require("../config/resetTokenGeneration");
const resetTokenHash_1 = require("../config/resetTokenHash");
const user_dto_1 = require("../dto/user.dto");
const zod_1 = require("zod");
const session_model_1 = __importDefault(require("../models/session.model"));
const session_service_1 = require("../services/session.service");
const catalog_validation_1 = require("../validation/catalog.validation");
const accountEmail = zod_1.z.string().trim().toLowerCase().email().max(254);
const accountPassword = zod_1.z.string().min(8).refine((value) => Buffer.byteLength(value) <= 72);
const accountName = zod_1.z.string().trim().min(1).max(160);
const registration = zod_1.z.object({ name: accountName, email: accountEmail, password: accountPassword });
const credentials = zod_1.z.object({ email: accountEmail, password: zod_1.z.string().min(1).max(256) });
const registerUser = async (req, res, next) => {
    try {
        const { name, email, password } = (0, catalog_validation_1.parse)(registration, req.body);
        const existingUser = await user_model_1.default.findOne({ email });
        if (existingUser) {
            throw new api_error_1.default(409, "User with email already exist");
        }
        const hashedPassword = await bcryptjs_1.default.hash(password, 12);
        const user = await user_model_1.default.create({
            name,
            email,
            password: hashedPassword,
        });
        res.status(201).json(new api_response_1.default("user registered successfully", (0, user_dto_1.toUserDto)(user)));
    }
    catch (error) {
        next(error);
    }
};
exports.registerUser = registerUser;
const loginUser = async (req, res, next) => {
    try {
        const { email, password } = (0, catalog_validation_1.parse)(credentials, req.body);
        const user = await user_model_1.default.findOne({ email }).select("+password");
        if (!user) {
            throw new api_error_1.default(400, "user not found");
        }
        if (user.isActive !== true) {
            throw new api_error_1.default(403, "Account is disabled");
        }
        if (!user.password) {
            throw new api_error_1.default(401, "Invalid credentials");
        }
        const isPasswordCorrect = await bcryptjs_1.default.compare(password, user.password);
        if (!isPasswordCorrect) {
            throw new api_error_1.default(401, "Invalid credentials");
        }
        const cookieMode = req.get("X-Auth-Mode") === "cookie";
        if (cookieMode)
            await (0, session_service_1.startSession)(String(user._id), res);
        const token = cookieMode ? undefined : (0, jwt_1.generateToken)(String(user._id));
        res.setHeader("Cache-Control", "no-store");
        res.status(200).json(new api_response_1.default("Login successfull", {
            user: (0, user_dto_1.toUserDto)(user),
            ...(cookieMode ? {} : { token }),
        }));
    }
    catch (error) {
        next(error);
    }
};
exports.loginUser = loginUser;
const userProfile = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const user = await user_model_1.default.findById(userId);
        if (!user) {
            throw new api_error_1.default(404, "user not found");
        }
        res.status(200).json(new api_response_1.default("Profile fetched successfully", (0, user_dto_1.toUserDto)(user)));
    }
    catch (error) {
        next(error);
    }
};
exports.userProfile = userProfile;
const updateProfile = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { name, email } = (0, catalog_validation_1.parse)(zod_1.z.object({ name: accountName.optional(), email: accountEmail.optional() }), req.body);
        if (!name && !email) {
            throw new api_error_1.default(400, "name and email are required");
        }
        const user = await user_model_1.default.findById(userId);
        if (!user) {
            throw new api_error_1.default(404, "user not found");
        }
        if (email && email != user.email) {
            const existingUser = await user_model_1.default.findOne({ email });
            if (existingUser) {
                throw new api_error_1.default(409, "user with this email already exist");
            }
            user.email = email;
            user.emailVerifiedAt = undefined;
        }
        if (name) {
            user.name = name;
        }
        await user.save();
        res.status(201).json(new api_response_1.default("profile updated successfully", (0, user_dto_1.toUserDto)(user)));
    }
    catch (error) {
        next(error);
    }
};
exports.updateProfile = updateProfile;
const updatePassword = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            throw new api_error_1.default(400, "Current password and new password are required");
        }
        const user = await user_model_1.default.findById(userId).select("+password");
        if (!user) {
            throw new api_error_1.default(404, "User not found");
        }
        if (!user.password) {
            throw new api_error_1.default(401, "Invalid credentials");
        }
        const isCurrentPasswordCorrect = await bcryptjs_1.default.compare(currentPassword, user.password);
        if (!isCurrentPasswordCorrect) {
            throw new api_error_1.default(401, "Current password is incorrect");
        }
        const isSamePassword = await bcryptjs_1.default.compare(newPassword, user.password);
        if (isSamePassword) {
            throw new api_error_1.default(400, "New password should be different from old password");
        }
        const hashedPassword = await bcryptjs_1.default.hash(newPassword, 12);
        user.password = hashedPassword;
        await user.save();
        await (0, session_service_1.revokeAllSessions)(String(user._id));
        (0, session_service_1.clearSessionCookies)(res);
        res
            .status(200)
            .json(new api_response_1.default("Password updated successfully", null));
    }
    catch (error) {
        next(error);
    }
};
exports.updatePassword = updatePassword;
const googleCallback = async (req, res, next) => {
    try {
        const userId = req.user?._id;
        if (!userId) {
            throw new api_error_1.default(401, "Account is unavailable");
        }
        // Recheck after Passport: the account may have changed during OAuth.
        const user = await user_model_1.default.findById(userId);
        if (!user) {
            throw new api_error_1.default(401, "Account is unavailable");
        }
        if (user.isActive !== true) {
            throw new api_error_1.default(403, "Account is disabled");
        }
        await (0, session_service_1.startSession)(String(user._id), res);
        res.redirect(new URL("/", process.env.STOREFRONT_URL || "http://localhost:5173").href);
    }
    catch (error) {
        next(error);
    }
};
exports.googleCallback = googleCallback;
const forgotPassword = async (req, res, next) => {
    try {
        const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
        if (!email || email.length > 254)
            throw new api_error_1.default(400, "Email is required");
        const user = await user_model_1.default.findOne({ email });
        if (!user || user.isActive !== true) {
            res
                .status(200)
                .json(new api_response_1.default("If this email is registered,a passowrd reset link has been sent to our email "));
            return;
        }
        const resetToken = (0, resetTokenGeneration_1.resetTokenGeneration)();
        const hashedToken = (0, resetTokenHash_1.resetTokenHash)(resetToken);
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await authToken_1.default.create({
            userId: user._id,
            token: hashedToken,
            expiresAt,
        });
        const resetLink = new URL("/reset-password", process.env.STOREFRONT_URL || "http://localhost:5173");
        resetLink.searchParams.set("token", resetToken);
        try {
            await (0, sendmail_1.passwordResetLink)(user.email, resetLink.href);
        }
        catch {
            console.error("Password reset email delivery failed");
        }
        res
            .status(200)
            .json(new api_response_1.default("If this email is registered,a passowrd reset link has been sent to our email "));
    }
    catch (error) {
        next(error);
    }
};
exports.forgotPassword = forgotPassword;
const resetPassword = async (req, res, next) => {
    try {
        const token = req.query.token;
        const { newPassword, confirmPassword } = req.body ?? {};
        if (typeof token !== "string" || !/^[a-f\d]{64}$/i.test(token)) {
            throw new api_error_1.default(400, "Reset link is invalid or expired");
        }
        if (typeof newPassword !== "string" || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72) {
            throw new api_error_1.default(400, "Use a password with at least 8 characters and at most 72 bytes");
        }
        if (newPassword !== confirmPassword)
            throw new api_error_1.default(400, "Passwords do not match");
        const hashedToken = (0, resetTokenHash_1.resetTokenHash)(token);
        if (!(await authToken_1.default.exists({ token: hashedToken, expiresAt: { $gt: new Date() } }))) {
            throw new api_error_1.default(400, "Reset link is invalid or expired");
        }
        const hashedPassword = await bcryptjs_1.default.hash(newPassword, 12);
        const resetRecord = await authToken_1.default.findOneAndDelete({ token: hashedToken, expiresAt: { $gt: new Date() } });
        if (!resetRecord)
            throw new api_error_1.default(400, "Reset link is invalid or expired");
        const user = await user_model_1.default.findById(resetRecord.userId);
        if (!user || user.isActive !== true)
            throw new api_error_1.default(400, "Reset link is invalid or expired");
        user.password = hashedPassword;
        await user.save();
        await (0, session_service_1.revokeAllSessions)(String(user._id));
        (0, session_service_1.clearSessionCookies)(res);
        res.status(201).json(new api_response_1.default("Password reset successfully", (0, user_dto_1.toUserDto)(user)));
    }
    catch (error) {
        next(error);
    }
};
exports.resetPassword = resetPassword;
const refresh = async (req, res, next) => {
    try {
        const user = await (0, session_service_1.rotateSession)(req, res);
        res.json(new api_response_1.default("Session refreshed", (0, user_dto_1.toUserDto)(user)));
    }
    catch (error) {
        if (error instanceof api_error_1.default && error.statusCode === 401)
            (0, session_service_1.clearSessionCookies)(res);
        next(error);
    }
};
exports.refresh = refresh;
const logout = async (req, res, next) => {
    try {
        await (0, session_service_1.logoutSession)(req);
        (0, session_service_1.clearSessionCookies)(res);
        res.json(new api_response_1.default("Logged out"));
    }
    catch (error) {
        next(error);
    }
};
exports.logout = logout;
const logoutAll = async (req, res, next) => {
    try {
        await (0, session_service_1.revokeAllSessions)(req.user.userId);
        (0, session_service_1.clearSessionCookies)(res);
        res.json(new api_response_1.default("Browser sessions revoked"));
    }
    catch (error) {
        next(error);
    }
};
exports.logoutAll = logoutAll;
const listSessions = async (req, res, next) => {
    try {
        const sessions = await session_model_1.default.find({ user: req.user.userId, revokedAt: null, expiresAt: { $gt: new Date() } })
            .select("createdAt updatedAt expiresAt").sort({ updatedAt: -1 }).limit(50).lean();
        res.setHeader("Cache-Control", "no-store");
        res.json(new api_response_1.default("Browser sessions", sessions.map((session) => ({
            ...session, current: String(session._id) === req.user?.sessionId,
        }))));
    }
    catch (error) {
        next(error);
    }
};
exports.listSessions = listSessions;
const logoutDevice = async (req, res, next) => {
    try {
        const id = (0, catalog_validation_1.parse)(catalog_validation_1.objectId, req.params.id);
        await (0, session_service_1.revokeSession)(id, req.user.userId);
        if (id === req.user?.sessionId)
            (0, session_service_1.clearSessionCookies)(res);
        res.json(new api_response_1.default("Browser session revoked"));
    }
    catch (error) {
        next(error);
    }
};
exports.logoutDevice = logoutDevice;
