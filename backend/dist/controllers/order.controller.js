"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelOrder = exports.getSingleOrder = exports.getOrders = exports.createOrder = void 0;
const zod_1 = require("zod");
const cart_model_1 = __importDefault(require("../models/cart.model"));
const mongoose_1 = require("mongoose");
const catalog_validation_1 = require("../validation/catalog.validation");
const inventory_service_1 = require("../services/inventory.service");
const address_model_1 = __importDefault(require("../models/address.model"));
const product_model_1 = __importDefault(require("../models/product.model"));
const productImageSchema_1 = __importDefault(require("../models/productImageSchema"));
const order_model_1 = __importDefault(require("../models/order.model"));
const api_error_1 = __importDefault(require("../utils/api-error"));
const api_response_1 = __importDefault(require("../utils/api-response"));
const Inventory_model_1 = require("../models/Inventory.model");
const productVariant_model_1 = __importDefault(require("../models/productVariant.model"));
const pricing_service_1 = require("../services/pricing.service");
const checkoutCart_service_1 = require("../services/checkoutCart.service");
const orderNotification_service_1 = require("../services/orderNotification.service");
const createOrder = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            throw new api_error_1.default(401, "Unauthorized, please login");
        }
        const addressId = (0, catalog_validation_1.parse)(catalog_validation_1.objectId, req.body?.addressId).toLowerCase();
        const direct = req.body?.buyNow === undefined ? undefined : (0, catalog_validation_1.parse)(zod_1.z.object({
            productId: catalog_validation_1.objectId, variantId: catalog_validation_1.objectId, quantity: zod_1.z.number().int().min(1).max(1_000_000),
        }).strict(), req.body.buyNow);
        const checkoutSource = direct ? "buy-now" : "cart";
        const paymentMethod = (0, catalog_validation_1.parse)(zod_1.z.enum(["razorpay", "cod"]).default("razorpay"), req.body?.paymentMethod);
        const checkoutKey = req.get("Idempotency-Key");
        if (((req.user?.sessionId || direct || paymentMethod === "cod") && !checkoutKey) || (checkoutKey !== undefined && !/^[a-zA-Z\d_-]{16,100}$/.test(checkoutKey))) {
            throw new api_error_1.default(400, "Invalid checkout idempotency key");
        }
        const checkCheckout = (existing) => {
            const item = existing.items[0];
            if ((existing.paymentMethod ?? "razorpay") !== paymentMethod || (existing.checkoutSource ?? "cart") !== checkoutSource || (direct && (!item || existing.items.length !== 1 ||
                String(item.product) !== direct.productId.toLowerCase() || String(item.varient) !== direct.variantId.toLowerCase() || item.quantity !== direct.quantity))) {
                throw new api_error_1.default(409, "Checkout key already belongs to a different purchase");
            }
            if (String(existing.checkoutAddress) !== addressId)
                throw new api_error_1.default(409, "Checkout key was already used with another address");
        };
        const { order, created } = await (0, inventory_service_1.stockTransaction)(async (session) => {
            if (checkoutKey) {
                const existing = await order_model_1.default.findOne({ user: userId, checkoutKey }).select("+checkoutAddress").session(session);
                if (existing) {
                    checkCheckout(existing);
                    return { order: existing, created: false };
                }
            }
            const lines = direct ? [{
                    product: new mongoose_1.Types.ObjectId(direct.productId), varient: new mongoose_1.Types.ObjectId(direct.variantId), quantity: direct.quantity,
                }] : (await cart_model_1.default.findOne({ user: userId }).session(session))?.items;
            if (!lines?.length) {
                throw new api_error_1.default(400, "Cart is empty");
            }
            const address = await address_model_1.default.findOne({
                _id: addressId,
                user: userId,
            }).session(session);
            if (!address) {
                throw new api_error_1.default(404, "Address not found");
            }
            if (lines.length > 100)
                throw new api_error_1.default(400, "Orders support at most 100 cart lines");
            const variantIds = lines.map((item) => item.varient);
            const productIds = lines.map((item) => item.product);
            const products = await product_model_1.default.find({ _id: { $in: productIds } })
                .select("isActive name").session(session).lean();
            const variants = await productVariant_model_1.default.find({ _id: { $in: variantIds } }).select("product isActive price sku attributes").session(session).lean();
            const inventory = await Inventory_model_1.Inventory.find({ varient: { $in: variantIds } })
                .select("varient quantity reservedQuantity").session(session).lean();
            const activeProducts = new Map(products.filter((product) => product.isActive).map((product) => [String(product._id), product]));
            const photos = await productImageSchema_1.default.find({ product: { $in: productIds }, isActive: true })
                .select("product primaryImage thumbnails.url").session(session).lean();
            const photoByProduct = new Map(photos.map((photo) => [String(photo.product), photo.primaryImage || photo.thumbnails?.[0]?.url]));
            const variantById = new Map(variants.map((variant) => [String(variant._id), variant]));
            const stockByVariant = new Map(inventory.map((record) => [String(record.varient), record.quantity - (record.reservedQuantity ?? 0)]));
            const orderItems = lines.map((item) => {
                const variantId = String(item.varient);
                const variant = variantById.get(variantId);
                if (!activeProducts.has(String(item.product)) || !variant?.isActive || String(variant.product) !== String(item.product)) {
                    throw new api_error_1.default(400, "A cart product or variant is unavailable");
                }
                if (!Number.isSafeInteger(item.quantity) || item.quantity < 1 || (stockByVariant.get(variantId) ?? 0) < item.quantity) {
                    throw new api_error_1.default(400, "Insufficient available stock");
                }
                return { product: item.product, varient: item.varient, quantity: item.quantity, price: variant.price,
                    productName: activeProducts.get(String(item.product))?.name, image: photoByProduct.get(String(item.product)), sku: variant.sku, attributes: variant.attributes };
            });
            const { subtotal, shippingCharge, totalAmount } = (0, pricing_service_1.priceCheckout)(orderItems);
            const orderId = new mongoose_1.Types.ObjectId();
            await (0, inventory_service_1.reserveStock)(orderId, userId, orderItems, session);
            if (paymentMethod === "cod") {
                if (await (0, inventory_service_1.confirmStock)(orderId, session) !== "confirmed")
                    throw new api_error_1.default(409, "Stock changed before order placement");
                if (!direct)
                    await (0, checkoutCart_service_1.removePurchasedItems)(userId, orderItems, session);
                await (0, orderNotification_service_1.queueOrderNotification)(orderId, userId, "cod_confirmed", session);
            }
            const [createdOrder] = await order_model_1.default.create([{
                    _id: orderId,
                    user: userId,
                    checkoutSource,
                    ...(checkoutKey ? { checkoutKey, checkoutAddress: address._id } : {}),
                    items: orderItems,
                    shippingAddress: {
                        fullName: address.fullName,
                        phone: address.phone,
                        addressLine1: address.addressLine1,
                        addressLine2: address.addressLine2,
                        city: address.city,
                        state: address.state,
                        pincode: address.pincode,
                        country: address.country,
                    },
                    subtotal,
                    shippingCharge,
                    totalAmount,
                    paymentMethod,
                    paymentStatus: "pending",
                    orderStatus: paymentMethod === "cod" ? "confirmed" : "pending",
                }], { session });
            return { order: createdOrder, created: true };
        }).catch(async (error) => {
            if (!checkoutKey || !error || typeof error !== "object" || !("code" in error) || error.code !== 11000)
                throw error;
            const existing = await order_model_1.default.findOne({ user: userId, checkoutKey }).select("+checkoutAddress");
            if (!existing)
                throw error;
            checkCheckout(existing);
            return { order: existing, created: false };
        });
        const result = order.toObject();
        delete result.checkoutKey;
        delete result.checkoutAddress;
        res.status(created ? 201 : 200).json(new api_response_1.default(created ? "Order created successfully" : "Existing order returned", result));
    }
    catch (error) {
        next(error);
    }
};
exports.createOrder = createOrder;
const getOrders = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            throw new api_error_1.default(400, "Unauthorized,please login to access");
        }
        const orders = await order_model_1.default.find({
            user: userId,
        })
            .populate("items.product")
            .populate("items.varient");
        if (orders.length === 0) {
            throw new api_error_1.default(404, "Orders not found");
        }
        res
            .status(200)
            .json(new api_response_1.default("Orders fetched successfully", orders));
    }
    catch (error) {
        next(error);
    }
};
exports.getOrders = getOrders;
const getSingleOrder = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            throw new api_error_1.default(400, "Unauthorized,please login to access");
        }
        const { orderId } = req.params;
        const order = await order_model_1.default.findOne({ _id: orderId, user: userId })
            .populate("items.product")
            .populate("items.varient");
        if (!order) {
            throw new api_error_1.default(404, "order not found");
        }
        res.status(200).json(new api_response_1.default("single order fetched successfully", order));
    }
    catch (error) {
        next(error);
    }
};
exports.getSingleOrder = getSingleOrder;
const cancelOrder = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            throw new api_error_1.default(401, "Unauthorized, please login");
        }
        const orderId = (0, catalog_validation_1.parse)(catalog_validation_1.objectId, req.params.orderId);
        const order = await (0, inventory_service_1.stockTransaction)(async (session) => {
            const current = await order_model_1.default.findOne({ user: userId, _id: orderId }).session(session);
            if (!current)
                throw new api_error_1.default(404, "Order not found");
            if (current.orderStatus === "cancelled")
                return current;
            if (["shipped", "delivered", "payment_review"].includes(current.orderStatus)) {
                throw new api_error_1.default(409, "Order cannot be cancelled at this stage");
            }
            // Until the durable refund workflow exists, do not restore stock and
            // acknowledge cancellation while retaining a captured customer payment.
            if (current.paymentStatus === "paid") {
                throw new api_error_1.default(409, "Paid order cancellation requires refund processing; contact support");
            }
            await (0, inventory_service_1.releaseStock)(orderId, "cancelled", session, true);
            current.orderStatus = "cancelled";
            await (0, orderNotification_service_1.queueOrderNotification)(current._id, userId, "cancelled", session);
            await current.save({ session });
            return current;
        });
        res
            .status(200)
            .json(new api_response_1.default("Order cancelled successfully", order));
    }
    catch (error) {
        next(error);
    }
};
exports.cancelOrder = cancelOrder;
