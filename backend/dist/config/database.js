"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = connectDb;
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("./env");
async function connectDb() {
    await mongoose_1.default.connect(env_1.env.mongodbUri, { serverSelectionTimeoutMS: 10_000 });
    try {
        const topology = await mongoose_1.default.connection.db.admin().command({ hello: 1 });
        if (!topology.setName && topology.msg !== "isdbgrid") {
            throw new Error("A replica set or sharded MongoDB deployment is required");
        }
    }
    catch (error) {
        await mongoose_1.default.disconnect();
        throw error;
    }
    console.info("MongoDB connected");
}
