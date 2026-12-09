"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const not_found_middleware_1 = __importDefault(require("./middleware/not-found.middleware"));
const error_middleware_1 = __importDefault(require("./middleware/error.middleware"));
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const category_routes_1 = __importDefault(require("./routes/category.routes"));
const brand_routes_1 = __importDefault(require("./routes/brand.routes"));
const product_routes_1 = __importDefault(require("./routes/product.routes"));
const varient_routes_1 = __importDefault(require("./routes/varient.routes"));
const inventory_routes_1 = __importDefault(require("./routes/inventory.routes"));
const imageUploads_route_1 = __importDefault(require("./routes/imageUploads.route"));
const cart_routes_1 = __importDefault(require("./routes/cart.routes"));
const whishList_routes_1 = __importDefault(require("./routes/whishList.routes"));
const address_routes_1 = __importDefault(require("./routes/address.routes"));
const order_routes_1 = __importDefault(require("./routes/order.routes"));
const adminOrder_routes_1 = __importDefault(require("./routes/adminOrder.routes"));
const adminCatalog_routes_1 = __importDefault(require("./routes/adminCatalog.routes"));
const payment_route_1 = __importDefault(require("./routes/payment.route"));
const cors_1 = __importDefault(require("cors"));
const mongoose_1 = __importDefault(require("mongoose"));
const helmet_1 = __importDefault(require("helmet"));
const payment_controller_1 = require("./controllers/payment.controller");
const session_service_1 = require("./services/session.service");
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const browser_auth_1 = require("./config/browser-auth");
const api_error_1 = __importDefault(require("./utils/api-error"));
const ai_routes_1 = __importDefault(require("./routes/ai-routes"));
const knowledgeRoutes_1 = __importDefault(require("./routes/knowledgeRoutes"));
const app = (0, express_1.default)();
const allowedOrigins = browser_auth_1.browserOrigins;
app.use((0, cors_1.default)({
    credentials: true,
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(new Error("Not allowed by CORS"));
        }
    },
}));
app.use((0, helmet_1.default)());
app.post("/api/payment/webhook", express_1.default.raw({ type: "application/json", limit: "100kb" }), payment_controller_1.paymentWebhook);
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
app.use((req, _res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        (req.cookies?.[browser_auth_1.authCookieName] ||
            req.cookies?.[session_service_1.refreshCookieName] ||
            req.get("X-Auth-Mode") === "cookie") &&
        (!req.get("Origin") || !allowedOrigins.includes(req.get("Origin")))) {
        return next(new api_error_1.default(403, "Untrusted request origin"));
    }
    next();
});
// Liveness only: database and external service readiness are not checked here.
app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});
app.get("/api/ready", (_req, res) => {
    const ready = mongoose_1.default.connection.readyState === 1;
    res
        .status(ready ? 200 : 503)
        .json({ status: ready ? "ready" : "unavailable" });
});
app.use("/api/users", user_routes_1.default);
app.use("/api/categories", category_routes_1.default);
app.use("/api/brands", brand_routes_1.default);
app.use("/api/products", product_routes_1.default);
app.use("/api/varients", varient_routes_1.default);
app.use("/api/inventories", inventory_routes_1.default);
app.use("/api/product-images", imageUploads_route_1.default);
app.use("/api/cart", cart_routes_1.default);
app.use("/api/wishList", whishList_routes_1.default);
app.use("/api/address", address_routes_1.default);
app.use("/api/orders", order_routes_1.default);
app.use("/api/admin/orders", adminOrder_routes_1.default);
app.use("/api/admin", adminCatalog_routes_1.default);
app.use("/api/payment", payment_route_1.default);
app.use("/api/ai", ai_routes_1.default);
app.use("/api/knowlege", knowledgeRoutes_1.default);
app.use(not_found_middleware_1.default);
app.use(error_middleware_1.default);
exports.default = app;
