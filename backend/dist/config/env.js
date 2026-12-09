"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const requiredEnvVariables = [
    "GROQ_API",
    "MONGODB_URI",
    "JWT_SECRET",
    "JWT_EXPIRES_IN",
    "CLIENT_ID",
    "CLIENT_SECRET",
    "CLIENT_CALLBACK_URI",
    "MAIL_HOST",
    "MAIL_PORT",
    "MAIL_USER",
    "MAIL_PASSWORD",
    "MAIL_FROM",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
    "RAZOR_PAY_KEY",
    "RAZOR_PAY_SECRET",
    "GROQ_MODEL",
    "OLLAMA_BASE_URL",
    "EMBEDDING_MODEL",
];
for (const variable of requiredEnvVariables) {
    if (!process.env[variable]) {
        throw new Error(`Missing required Enviroment variables ${variable}`);
    }
}
const port = Number(process.env.PORT ?? 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("PORT must be a valid TCP port");
exports.env = {
    NODE_ENV: process.env.NODE_ENV || "development",
    port,
    mongodbUri: process.env.MONGODB_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN,
    CLIENT_ID: process.env.CLIENT_ID,
    CLIENT_SECRET: process.env.CLIENT_SECRET,
    CLIENT_CALLBACK_URI: process.env.CLIENT_CALLBACK_URI,
    MAIL_HOST: process.env.MAIL_HOST,
    MAIL_PORT: process.env.MAIL_PORT,
    MAIL_USER: process.env.MAIL_USER,
    MAIL_PASSWORD: process.env.MAIL_PASSWORD,
    MAIL_FROM: process.env.MAIL_FROM,
    RAZOR_PAY_KEY: process.env.RAZOR_PAY_KEY,
    RAZOR_PAY_SECRET: process.env.RAZOR_PAY_SECRET,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    GROQ_API: process.env.GROQ_API,
    GROQ_MODEL: process.env.GROQ_MODEL,
    OLLAMA_BASE_URL: process.env.OLLAMA_BASE_URL,
    EMBEDDING_MODEL: process.env.EMBEDDING_MODEL,
};
