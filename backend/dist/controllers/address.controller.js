"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeAddress = exports.updateAddress = exports.getAddress = exports.createOrUpdateAddress = void 0;
const zod_1 = require("zod");
const address_model_1 = __importDefault(require("../models/address.model"));
const api_error_1 = __importDefault(require("../utils/api-error"));
const api_response_1 = __importDefault(require("../utils/api-response"));
const catalog_validation_1 = require("../validation/catalog.validation");
const inventory_service_1 = require("../services/inventory.service");
const field = (limit) => zod_1.z.string().trim().min(1).max(limit);
const addressInput = zod_1.z.object({
    fullName: field(120),
    phone: field(32).refine((value) => /^[+\d() .-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ""))),
    addressLine1: field(250),
    addressLine2: zod_1.z.string().trim().max(250).optional(),
    city: field(100),
    state: field(100),
    pincode: field(32),
    country: field(100),
    isDefault: zod_1.z.boolean().optional(),
}).strict();
function validated(schema, input) {
    const result = schema.safeParse(input);
    if (!result.success)
        throw new api_error_1.default(400, "Check the shipping address fields and phone number");
    return result.data;
}
function writeError(error) {
    return error && typeof error === "object" && "code" in error && error.code === 11000
        ? new api_error_1.default(409, "Default address changed. Reload and retry.") : error;
}
const createOrUpdateAddress = async (req, res, next) => {
    try {
        const user = req.user.userId;
        const body = validated(addressInput, req.body);
        const address = await (0, inventory_service_1.stockTransaction)(async (session) => {
            const isDefault = body.isDefault === true || !(await address_model_1.default.exists({ user, isDefault: true }).session(session));
            if (isDefault)
                await address_model_1.default.updateMany({ user, isDefault: true }, { $set: { isDefault: false } }, { session });
            const [created] = await address_model_1.default.create([{ ...body, user, isDefault }], { session });
            return created;
        });
        res.status(201).json(new api_response_1.default("Address added successfully", address));
    }
    catch (error) {
        next(writeError(error));
    }
};
exports.createOrUpdateAddress = createOrUpdateAddress;
const getAddress = async (req, res, next) => {
    try {
        const addresses = await address_model_1.default.find({ user: req.user.userId }).sort({ isDefault: -1, _id: -1 }).lean();
        if (!addresses.length)
            throw new api_error_1.default(404, "No addresses found");
        res.json(new api_response_1.default("Addresses", addresses));
    }
    catch (error) {
        next(error);
    }
};
exports.getAddress = getAddress;
const updateAddress = async (req, res, next) => {
    try {
        const user = req.user.userId;
        const id = (0, catalog_validation_1.parse)(catalog_validation_1.objectId, req.params.addressId);
        const { isDefault, ...fields } = validated(addressInput.partial(), req.body);
        const result = await (0, inventory_service_1.stockTransaction)(async (session) => {
            const address = await address_model_1.default.findOne({ _id: id, user }).session(session);
            if (!address)
                throw new api_error_1.default(404, "Address not found");
            if (isDefault === true) {
                await address_model_1.default.updateMany({ user, _id: { $ne: id }, isDefault: true }, { $set: { isDefault: false } }, { session });
                address.isDefault = true;
            }
            else if (isDefault === false && address.isDefault) {
                const alternate = await address_model_1.default.findOne({ user, _id: { $ne: id } }).sort({ _id: 1 }).session(session);
                if (alternate) {
                    address.isDefault = false;
                    await address.save({ session });
                    alternate.isDefault = true;
                    await alternate.save({ session });
                }
            }
            Object.assign(address, fields);
            return address.save({ session });
        });
        res.json(new api_response_1.default("Address updated successfully", result));
    }
    catch (error) {
        next(writeError(error));
    }
};
exports.updateAddress = updateAddress;
const removeAddress = async (req, res, next) => {
    try {
        const user = req.user.userId;
        const id = (0, catalog_validation_1.parse)(catalog_validation_1.objectId, req.params.addressId);
        const result = await (0, inventory_service_1.stockTransaction)(async (session) => {
            const address = await address_model_1.default.findOneAndDelete({ _id: id, user }).session(session);
            if (!address)
                throw new api_error_1.default(404, "Address not found");
            if (address.isDefault) {
                const alternate = await address_model_1.default.findOne({ user }).sort({ _id: 1 }).session(session);
                if (alternate) {
                    alternate.isDefault = true;
                    await alternate.save({ session });
                }
            }
            return address;
        });
        res.json(new api_response_1.default("Address removed successfully", result));
    }
    catch (error) {
        next(writeError(error));
    }
};
exports.removeAddress = removeAddress;
