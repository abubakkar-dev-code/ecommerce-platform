"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentWebhook = exports.verifyPayment = exports.createPayment = void 0;
const node_crypto_1 = require("node:crypto");
const zod_1 = require("zod");
const api_error_1 = __importDefault(require("../utils/api-error"));
const api_response_1 = __importDefault(require("../utils/api-response"));
const order_model_1 = __importDefault(require("../models/order.model"));
const payment_model_1 = __importDefault(require("../models/payment.model"));
const paymentEvent_model_1 = __importDefault(require("../models/paymentEvent.model"));
const checkoutCart_service_1 = require("../services/checkoutCart.service");
const stockReservation_model_1 = __importDefault(require("../models/stockReservation.model"));
const razorpay_config_1 = __importDefault(require("../config/razorpay.config"));
const env_1 = require("../config/env");
const inventory_service_1 = require("../services/inventory.service");
const pricing_service_1 = require("../services/pricing.service");
const orderNotification_service_1 = require("../services/orderNotification.service");
const catalog_validation_1 = require("../validation/catalog.validation");
const providerId = zod_1.z.string().regex(/^[a-zA-Z\d_]{3,100}$/);
const confirmation = zod_1.z.object({ razorpay_order_id: providerId, razorpay_payment_id: providerId, razorpay_signature: zod_1.z.string() }).strict();
const captured = zod_1.z.object({ id: providerId, order_id: providerId, amount: zod_1.z.number().int().nonnegative(), currency: zod_1.z.literal("INR"), status: zod_1.z.literal("captured") });
const capturedEvent = zod_1.z.object({ payload: zod_1.z.object({ payment: zod_1.z.object({ entity: captured }) }) });
const failedEvent = zod_1.z.object({ payload: zod_1.z.object({ payment: zod_1.z.object({ entity: zod_1.z.object({
                id: providerId, order_id: providerId, status: zod_1.z.literal("failed"),
            }) }) }) });
const duplicate = (error) => !!error && typeof error === "object" && "code" in error && error.code === 11000;
function checkSignature(data, signature, secret) {
    if (typeof signature !== "string" || !/^[a-f\d]{64}$/i.test(signature))
        return false;
    return (0, node_crypto_1.timingSafeEqual)((0, node_crypto_1.createHmac)("sha256", secret).update(data).digest(), Buffer.from(signature, "hex"));
}
const createPayment = async (req, res, next) => {
    try {
        const key = env_1.env.RAZOR_PAY_KEY;
        const enabled = process.env.RAZORPAY_TEST_CHECKOUT === "true" ||
            (env_1.env.NODE_ENV === "development" && process.env.RAZORPAY_TEST_CHECKOUT !== "false");
        if (!enabled || !key?.startsWith("rzp_test_")) {
            throw new api_error_1.default(503, "Test checkout is unavailable");
        }
        const userId = req.user.userId;
        const orderId = (0, catalog_validation_1.parse)(catalog_validation_1.objectId, req.body?.orderId);
        const order = await order_model_1.default.findOne({ _id: orderId, user: userId });
        if (!order)
            throw new api_error_1.default(404, "Order not found");
        if (order.paymentMethod === "cod")
            throw new api_error_1.default(409, "This order uses Cash on Delivery");
        if (order.orderStatus !== "pending" || order.paymentStatus !== "pending" ||
            !(await stockReservation_model_1.default.exists({ order: order._id, status: "active", expiresAt: { $gt: new Date() } }))) {
            throw new api_error_1.default(409, "Order reservation is unavailable");
        }
        const amount = (0, pricing_service_1.toPaise)(order.totalAmount);
        if (amount <= 0)
            throw new api_error_1.default(400, "Invalid order amount");
        let payment = await payment_model_1.default.findOne({ order: order._id, user: userId }).sort({ createdAt: -1 });
        if (!payment) {
            try {
                payment = await payment_model_1.default.create({
                    order: order._id, user: userId, amount: order.totalAmount, currency: "INR", checkoutManaged: true, status: "initializing",
                });
            }
            catch (error) {
                if (duplicate(error))
                    throw new api_error_1.default(409, "Payment initialization is in progress. Retry shortly.");
                throw error;
            }
            try {
                const provider = await razorpay_config_1.default.orders.create({ amount, currency: "INR", receipt: String(order._id) });
                payment.razorpayOrderId = provider.id;
                payment.status = "created";
                await payment.save();
            }
            catch {
                await payment_model_1.default.updateOne({ _id: payment._id, status: "initializing" }, { $set: { status: "provider_review" } });
                throw new api_error_1.default(502, "Payment initialization requires review");
            }
        }
        if (payment.status !== "created" || !payment.razorpayOrderId || (0, pricing_service_1.toPaise)(payment.amount) !== amount) {
            throw new api_error_1.default(409, "Payment is not ready for checkout");
        }
        res.status(201).json(new api_response_1.default("Payment order ready", {
            paymentId: payment._id, orderId: order._id, razorpayOrderId: payment.razorpayOrderId,
            amount, currency: "INR", razorpayKeyId: key,
        }));
    }
    catch (error) {
        next(error);
    }
};
exports.createPayment = createPayment;
async function confirmPayment(entity, userId, eventId) {
    return (0, inventory_service_1.stockTransaction)(async (session) => {
        const payment = await payment_model_1.default.findOne({
            razorpayOrderId: entity.order_id, ...(userId ? { user: userId } : {}),
        }).session(session);
        if (!payment)
            throw new api_error_1.default(404, "Payment record not found");
        const order = await order_model_1.default.findOne({ _id: payment.order, user: payment.user }).session(session);
        if (!order)
            throw new api_error_1.default(404, "Order not found");
        if (order.paymentMethod === "cod")
            throw new api_error_1.default(409, "This order uses Cash on Delivery");
        if (entity.amount !== (0, pricing_service_1.toPaise)(order.totalAmount) || entity.amount !== (0, pricing_service_1.toPaise)(payment.amount) || entity.currency !== payment.currency) {
            throw new api_error_1.default(409, "Payment amount or currency does not match the order");
        }
        if (eventId && await paymentEvent_model_1.default.exists({ _id: eventId }).session(session))
            return { payment, order };
        if (order.paymentStatus === "refunded")
            throw new api_error_1.default(409, "The order was already refunded");
        if (order.paymentStatus === "paid" && payment.razorpayPaymentId !== entity.id) {
            throw new api_error_1.default(409, "Order already has a different captured payment");
        }
        if (order.paymentStatus !== "paid") {
            const stock = await (0, inventory_service_1.confirmStock)(order._id, session);
            payment.razorpayPaymentId = entity.id;
            payment.status = "paid";
            order.paymentStatus = "paid";
            order.orderStatus = stock === "review" ? "payment_review" : "confirmed";
            await payment.save({ session });
            await order.save({ session });
            await (0, orderNotification_service_1.queueOrderNotification)(order._id, payment.user, stock === "review" ? "payment_review" : "confirmed", session);
            if (stock !== "review" && order.checkoutSource !== "buy-now") {
                await (0, checkoutCart_service_1.removePurchasedItems)(order.user, order.items, session);
            }
        }
        if (eventId)
            await paymentEvent_model_1.default.create([{ _id: eventId, order: order._id, providerPaymentId: entity.id, kind: "captured" }], { session });
        return { payment, order };
    });
}
const verifyPayment = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = (0, catalog_validation_1.parse)(confirmation, req.body);
        const payment = await payment_model_1.default.findOne({ user: userId, razorpayOrderId: razorpay_order_id }).lean();
        if (!payment?.razorpayOrderId)
            throw new api_error_1.default(404, "Payment record not found");
        if (!checkSignature(`${payment.razorpayOrderId}|${razorpay_payment_id}`, razorpay_signature, env_1.env.RAZOR_PAY_SECRET)) {
            throw new api_error_1.default(400, "Payment verification failed");
        }
        const response = await razorpay_config_1.default.payments.fetch(razorpay_payment_id);
        const entity = captured.safeParse(response);
        if (!entity.success || entity.data.id !== razorpay_payment_id || entity.data.order_id !== payment.razorpayOrderId) {
            throw new api_error_1.default(409, "Payment capture is not confirmed");
        }
        const result = await confirmPayment(entity.data, userId);
        res.json(new api_response_1.default("Payment verified successfully", {
            payment: { _id: result.payment._id, status: result.payment.status }, order: result.order,
        }));
    }
    catch (error) {
        next(error);
    }
};
exports.verifyPayment = verifyPayment;
const paymentWebhook = async (req, res, next) => {
    try {
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
        if (!secret)
            throw new api_error_1.default(503, "Payment webhooks are not configured");
        if (!Buffer.isBuffer(req.body) || !checkSignature(req.body, req.get("X-Razorpay-Signature"), secret)) {
            throw new api_error_1.default(400, "Invalid webhook signature");
        }
        const eventId = req.get("X-Razorpay-Event-Id");
        if (!eventId || !/^[a-zA-Z\d_-]{4,128}$/.test(eventId))
            throw new api_error_1.default(400, "Invalid webhook event identifier");
        let event;
        try {
            event = JSON.parse(req.body.toString("utf8"));
        }
        catch {
            throw new api_error_1.default(400, "Invalid webhook payload");
        }
        if (!event || typeof event !== "object" || !("event" in event) ||
            (event.event !== "payment.captured" && event.event !== "payment.failed")) {
            res.sendStatus(204);
            return;
        }
        if (await paymentEvent_model_1.default.exists({ _id: eventId })) {
            res.sendStatus(204);
            return;
        }
        try {
            if (event.event === "payment.captured") {
                await confirmPayment((0, catalog_validation_1.parse)(capturedEvent, event).payload.payment.entity, undefined, eventId);
            }
            else {
                const failure = (0, catalog_validation_1.parse)(failedEvent, event).payload.payment.entity;
                const payment = await payment_model_1.default.findOne({ razorpayOrderId: failure.order_id }).select("order").lean();
                if (!payment)
                    throw new api_error_1.default(404, "Payment record not found");
                await paymentEvent_model_1.default.create({ _id: eventId, order: payment.order, providerPaymentId: failure.id, kind: "failed" });
            }
        }
        catch (error) {
            if (!duplicate(error) || !(await paymentEvent_model_1.default.exists({ _id: eventId })))
                throw error;
        }
        res.sendStatus(204);
    }
    catch (error) {
        next(error);
    }
};
exports.paymentWebhook = paymentWebhook;
