"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const passport_1 = __importDefault(require("passport"));
const passport_google_oauth20_1 = require("passport-google-oauth20");
const env_1 = require("./env");
const user_model_1 = __importDefault(require("../models/user.model"));
const api_error_1 = __importDefault(require("../utils/api-error"));
passport_1.default.use(new passport_google_oauth20_1.Strategy({
    clientID: env_1.env.CLIENT_ID,
    clientSecret: env_1.env.CLIENT_SECRET,
    callbackURL: env_1.env.CLIENT_CALLBACK_URI,
}, async (_accessToken, _refreshToken, profile, done) => {
    try {
        const googleId = profile.id;
        const name = profile.displayName;
        const providerEmail = profile.emails?.find((entry) => entry.verified === true);
        const email = providerEmail?.value.trim().toLowerCase();
        if (!email || !googleId)
            return done(new api_error_1.default(401, "Google could not verify this email"));
        const user = await user_model_1.default.findOne({ googleId });
        if (!user) {
            if (await user_model_1.default.exists({ email }))
                return done(new api_error_1.default(409, "Sign in using your existing account method"));
            const newUser = await user_model_1.default.create({
                name,
                email,
                emailVerifiedAt: new Date(),
                googleId,
            });
            return done(null, newUser);
        }
        if (user.isActive !== true) {
            return done(new api_error_1.default(403, "Account is disabled"));
        }
        return done(null, user);
    }
    catch (error) {
        done(error, undefined);
    }
}));
exports.default = passport_1.default;
