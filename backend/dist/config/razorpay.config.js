"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const zod_1 = require("zod");
const env_1 = require("./env");
const api_error_1 = __importDefault(require("../utils/api-error"));
const origin = "https://api.razorpay.com/v1";
const orderResponse = zod_1.z.object({
    id: zod_1.z.string().regex(/^order_[a-zA-Z\d]+$/),
    amount: zod_1.z.number().int(),
    currency: zod_1.z.literal("INR"),
});
async function request(path, body) {
    const authorization = Buffer.from(`${env_1.env.RAZOR_PAY_KEY}:${env_1.env.RAZOR_PAY_SECRET}`).toString("base64");
    try {
        const response = await fetch(origin + path, {
            method: body ? "POST" : "GET",
            headers: { Authorization: `Basic ${authorization}`, ...(body ? { "Content-Type": "application/json" } : {}) },
            body: body && JSON.stringify(body),
            redirect: "error",
            signal: AbortSignal.timeout(10_000),
        });
        if (response.ok)
            return await response.json();
    }
    catch {
        throw new api_error_1.default(502, "Payment provider is unavailable");
    }
    throw new api_error_1.default(502, "Payment provider rejected the request");
}
exports.default = {
    orders: {
        async create(input) {
            const result = orderResponse.safeParse(await request("/orders", input));
            if (!result.success || result.data.amount !== input.amount) {
                throw new api_error_1.default(502, "Payment provider returned an unexpected order");
            }
            return result.data;
        },
    },
    payments: {
        fetch: (id) => request("/payments/" + encodeURIComponent(id)),
    },
};
