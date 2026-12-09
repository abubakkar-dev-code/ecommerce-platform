"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiRateLimiter = exports.forgotPasswordLimiter = exports.authLimiter = exports.emailVerificationLimiter = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
exports.emailVerificationLimiter = (0, express_rate_limit_1.default)({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false });
exports.authLimiter = (0, express_rate_limit_1.default)({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false });
exports.forgotPasswordLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: "Too many password reset requests. Please try again later.",
    standardHeaders: true,
    legacyHeaders: false,
});
exports.aiRateLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000,
    limit: 3,
    message: "Too many AI request,please try again later",
    keyGenerator: (req) => String(req.user?.userId)
});
