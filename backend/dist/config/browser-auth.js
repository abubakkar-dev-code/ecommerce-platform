"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authCookieOptions = exports.authCookieName = exports.browserOrigins = void 0;
const configuredOrigins = process.env.CLIENT_ORIGINS?.trim();
if (process.env.NODE_ENV === "production" && !configuredOrigins)
    throw new Error("CLIENT_ORIGINS is required in production");
exports.browserOrigins = (configuredOrigins || "http://localhost:5173,http://localhost:5174")
    .split(",").map((value) => value.trim()).filter(Boolean);
exports.authCookieName = "access_token";
exports.authCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api",
};
