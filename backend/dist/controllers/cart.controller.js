"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.clearCart = exports.removeCart = exports.updateCart = exports.getCart = exports.createCart = void 0;
const mongoose_1 = require("mongoose");
const api_error_1 = __importDefault(require("../utils/api-error"));
const product_model_1 = __importDefault(require("../models/product.model"));
const productVariant_model_1 = __importDefault(require("../models/productVariant.model"));
const Inventory_model_1 = require("../models/Inventory.model");
const cart_model_1 = __importDefault(require("../models/cart.model"));
const api_response_1 = __importDefault(require("../utils/api-response"));
const catalog_validation_1 = require("../validation/catalog.validation");
const catalog_service_1 = require("../services/catalog.service");
const pricing_service_1 = require("../services/pricing.service");
const cartError = (error) => error instanceof mongoose_1.Error.VersionError ||
    (!!error && typeof error === "object" && "code" in error && error.code === 11000)
    ? new api_error_1.default(409, "Cart changed. Refresh your cart and retry.") : error;
const createCart = async (req, res, next) => {
    try {
        const { productId, varientId } = req.params;
        const { quantity } = req.body ?? {};
        const userId = req.user?.userId;
        if (!userId) {
            throw new api_error_1.default(401, "Please login to add items to cart");
        }
        (0, catalog_validation_1.parse)(catalog_validation_1.objectId, productId);
        (0, catalog_validation_1.parse)(catalog_validation_1.objectId, varientId);
        if (!Number.isSafeInteger(quantity) || quantity < 1) {
            throw new api_error_1.default(400, "Quantity must be at least 1");
        }
        const product = await product_model_1.default.findById(productId);
        if (!product?.isActive) {
            throw new api_error_1.default(404, "Product not found");
        }
        const varient = await productVariant_model_1.default.findById(varientId);
        if (!varient?.isActive) {
            throw new api_error_1.default(404, "Varient not found");
        }
        await (0, catalog_service_1.requireActiveParents)(String(product.category), String(product.brand));
        if (varient.product.toString() !== product._id.toString()) {
            throw new api_error_1.default(400, "Varient doesn't belong to this product");
        }
        const inventoryDetails = await Inventory_model_1.Inventory.findOne({
            varient: varientId,
        });
        if (!inventoryDetails) {
            throw new api_error_1.default(404, "Inventory details not found");
        }
        const available = inventoryDetails.quantity - (inventoryDetails.reservedQuantity ?? 0);
        if (available < quantity) {
            throw new api_error_1.default(400, "The requested quantity is unavailable");
        }
        const productPrice = varient.price;
        const orderedItems = {
            product: productId,
            varient: varientId,
            quantity,
            price: productPrice,
        };
        let cart = await cart_model_1.default.findOne({ user: userId });
        if (!cart) {
            cart = await cart_model_1.default.create({
                user: userId,
                items: [orderedItems],
            });
            res.status(201).json(new api_response_1.default("Added to cart successfully", cart));
            return;
        }
        const existingItem = cart.items.find((item) => item.varient.equals(varientId));
        if (existingItem) {
            const newQuantity = existingItem.quantity + quantity;
            if (newQuantity > available) {
                throw new api_error_1.default(400, "The requested quantity is unavailable");
            }
            existingItem.quantity = newQuantity;
        }
        else {
            cart.items.push(orderedItems);
        }
        await cart.save();
        res.status(201).json(new api_response_1.default("Added to cart successfully", cart));
    }
    catch (error) {
        next(cartError(error));
    }
};
exports.createCart = createCart;
const getCart = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            throw new api_error_1.default(400, "please login to see your cart");
        }
        const cart = await cart_model_1.default.findOne({ user: userId })
            .populate("items.product")
            .populate("items.varient")
            .lean();
        if (!cart) {
            throw new api_error_1.default(400, "Cart is Empty,keep shopping");
        }
        let subtotalPaise = 0;
        const cartItems = cart.items.map((item) => {
            const price = item.varient?.price ?? item.price;
            const itemPaise = (0, pricing_service_1.toPaise)(price) * item.quantity;
            if (!Number.isSafeInteger(itemPaise) || !Number.isSafeInteger(subtotalPaise + itemPaise)) {
                throw new api_error_1.default(400, "Cart amount exceeds supported range");
            }
            subtotalPaise += itemPaise;
            return { ...item, price, itemTotal: itemPaise / 100 };
        });
        const totalAmount = subtotalPaise / 100;
        res.status(200).json(new api_response_1.default("Cart fetched successfully", {
            cartItems,
            totalAmount,
        }));
    }
    catch (error) {
        next(cartError(error));
    }
};
exports.getCart = getCart;
const updateCart = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            throw new api_error_1.default(401, "Please login to update your cart");
        }
        const { varientId } = req.params;
        const { quantity } = req.body ?? {};
        (0, catalog_validation_1.parse)(catalog_validation_1.objectId, varientId);
        if (!Number.isSafeInteger(quantity) || quantity < 1) {
            throw new api_error_1.default(400, "quantity must be at least 1");
        }
        const cart = await cart_model_1.default.findOne({ user: userId });
        if (!cart) {
            throw new api_error_1.default(400, "Cart is Empty");
        }
        const requiredItem = cart.items.find((item) => item.varient.equals(varientId));
        if (!requiredItem) {
            throw new api_error_1.default(404, "Item not found");
        }
        const inventory = await Inventory_model_1.Inventory.findOne({ varient: varientId });
        if (!inventory) {
            throw new api_error_1.default(404, "Inventory not found");
        }
        if (quantity > requiredItem.quantity && inventory.quantity - (inventory.reservedQuantity ?? 0) < quantity) {
            throw new api_error_1.default(400, "The requested quantity is unavailable");
        }
        requiredItem.quantity = quantity;
        await cart.save();
        res.status(200).json(new api_response_1.default("Cart updated successfully", cart));
    }
    catch (error) {
        next(cartError(error));
    }
};
exports.updateCart = updateCart;
const removeCart = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            throw new api_error_1.default(404, "unauthorized,please login");
        }
        const { varientId } = req.params;
        const cart = await cart_model_1.default.findOne({ user: userId });
        if (!cart) {
            throw new api_error_1.default(400, "cart is empty");
        }
        const existingVarient = cart.items.find((item) => item.varient.equals(varientId));
        if (!existingVarient) {
            throw new api_error_1.default(404, "item not found in cart");
        }
        cart.items.pull({ varient: varientId });
        await cart?.save();
        res.status(200).json(new api_response_1.default("Item removed from cart", cart));
    }
    catch (error) {
        next(cartError(error));
    }
};
exports.removeCart = removeCart;
const clearCart = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            throw new api_error_1.default(400, "unauthorized,please login");
        }
        const cart = await cart_model_1.default.findOne({ user: userId });
        if (!cart) {
            throw new api_error_1.default(400, "cart is empty");
        }
        cart.items.splice(0, cart.items.length);
        await cart.save();
        res.status(200).json(new api_response_1.default("Cart cleared successfully", cart));
    }
    catch (error) {
        next(cartError(error));
    }
};
exports.clearCart = clearCart;
