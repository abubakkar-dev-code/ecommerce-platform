"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.semanticSearch = exports.deleteProduct = exports.updateProduct = exports.getSingleProduct = exports.filterProducts = exports.searchProducts = exports.getProducts = exports.createProduct = void 0;
const product_model_1 = __importDefault(require("../models/product.model"));
const category_model_1 = __importDefault(require("../models/category.model"));
const api_error_1 = __importDefault(require("../utils/api-error"));
const api_response_1 = __importDefault(require("../utils/api-response"));
const catalog_service_1 = require("../services/catalog.service");
const catalog_validation_1 = require("../validation/catalog.validation");
const generateEmbeddings_1 = require("../utils/generateEmbeddings");
const createProduct = async (req, res, next) => {
    try {
        const body = (0, catalog_validation_1.parse)(catalog_validation_1.productCreate, req.body);
        await (0, catalog_service_1.requireActiveParents)(body.category, body.brand);
        const text = `search_document: ${body.name} ${body.description}`;
        const embedding = await (0, generateEmbeddings_1.generateEmbeddings)(text);
        const product = await product_model_1.default.create({ ...body, embedding });
        res
            .status(201)
            .json(new api_response_1.default("Product created successfully", product));
    }
    catch (error) {
        next((0, catalog_validation_1.catalogError)(error));
    }
};
exports.createProduct = createProduct;
const list = async (req, res, next, searchRequired = false) => {
    try {
        const query = (0, catalog_validation_1.parse)(catalog_validation_1.catalogQuery, req.query);
        if (searchRequired && !query.search)
            throw new api_error_1.default(400, "please provide the search value");
        // Parse original string query once in the service; transformed values stay internal.
        const result = await (0, catalog_service_1.listProducts)(req.query);
        res.status(200).json({
            ...new api_response_1.default("Products fetched successfully", result.data, result.pagination),
            brandIds: result.brandIds,
        });
    }
    catch (error) {
        next((0, catalog_validation_1.catalogError)(error));
    }
};
const getProducts = (req, res, next) => list(req, res, next);
exports.getProducts = getProducts;
const searchProducts = (req, res, next) => list(req, res, next, true);
exports.searchProducts = searchProducts;
const filterProducts = (req, res, next) => list(req, res, next);
exports.filterProducts = filterProducts;
const getSingleProduct = async (req, res, next) => {
    try {
        const id = (0, catalog_validation_1.parse)(catalog_validation_1.objectId, req.params.id);
        const result = await (0, catalog_service_1.listProducts)({}, id);
        const product = result.data[0];
        if (!product)
            throw new api_error_1.default(404, "Product not found");
        const category = await category_model_1.default.findById(product.category);
        res.status(200).json(new api_response_1.default("Product fetched successfully", {
            ...product,
            categories: category,
            brand: product.brandDetails,
        }));
    }
    catch (error) {
        next((0, catalog_validation_1.catalogError)(error));
    }
};
exports.getSingleProduct = getSingleProduct;
const updateProduct = async (req, res, next) => {
    try {
        const id = (0, catalog_validation_1.parse)(catalog_validation_1.objectId, req.params.id);
        const body = (0, catalog_validation_1.parse)(catalog_validation_1.productUpdate, req.body);
        const product = await product_model_1.default.findById(id);
        if (!product)
            throw new api_error_1.default(404, "No Product found");
        // Validate unchanged relationships too when publishing an existing product.
        if ((body.isActive ?? product.isActive) || body.category || body.brand) {
            await (0, catalog_service_1.requireActiveParents)(body.category ?? String(product.category), body.brand ?? String(product.brand));
        }
        Object.assign(product, body);
        await product.save();
        res
            .status(201)
            .json(new api_response_1.default("Product updated successfully", product));
    }
    catch (error) {
        next((0, catalog_validation_1.catalogError)(error));
    }
};
exports.updateProduct = updateProduct;
const deleteProduct = async (req, res, next) => {
    try {
        const product = await product_model_1.default.findById((0, catalog_validation_1.parse)(catalog_validation_1.objectId, req.params.id));
        if (!product)
            throw new api_error_1.default(404, "Product not found");
        product.isActive = false;
        await product.save();
        res
            .status(201)
            .json(new api_response_1.default("Product deactivated successfully", product));
    }
    catch (error) {
        next((0, catalog_validation_1.catalogError)(error));
    }
};
exports.deleteProduct = deleteProduct;
const semanticSearch = async (req, res, next) => {
    try {
        const { search } = req.query;
        if (typeof search !== "string" || !search.trim()) {
            throw new api_error_1.default(400, "please provide proper search value");
        }
        const queryVector = await (0, generateEmbeddings_1.generateEmbeddings)(`search query:${search}`);
        console.log("Database:", product_model_1.default.db.name);
        console.log("Collection:", product_model_1.default.collection.name);
        const indexes = await product_model_1.default.collection.listSearchIndexes().toArray();
        console.log("Search indexes:", JSON.stringify(indexes, null, 2));
        const products = await product_model_1.default.aggregate([
            {
                $vectorSearch: {
                    index: "roduct_vector_index",
                    path: "embedding",
                    queryVector: queryVector,
                    numCandidates: 100,
                    limit: 10,
                    filter: {
                        isActive: true,
                    },
                },
            },
            {
                $project: {
                    embedding: 0,
                    score: {
                        $meta: "vectorSearchScore",
                    },
                },
            },
        ]);
        res
            .status(200)
            .json(new api_response_1.default("Products fetched successfully", products));
    }
    catch (error) {
        next(error);
    }
};
exports.semanticSearch = semanticSearch;
