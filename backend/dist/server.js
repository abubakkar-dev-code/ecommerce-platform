"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const app_1 = __importDefault(require("./app"));
const database_1 = __importDefault(require("./config/database"));
const env_1 = require("./config/env");
const image_service_1 = require("./services/image.service");
const inventory_service_1 = require("./services/inventory.service");
const cart_model_1 = __importDefault(require("./models/cart.model"));
const order_model_1 = __importDefault(require("./models/order.model"));
const payment_model_1 = __importDefault(require("./models/payment.model"));
const address_model_1 = __importDefault(require("./models/address.model"));
const orderNotification_model_1 = __importDefault(require("./models/orderNotification.model"));
const orderNotification_service_1 = require("./services/orderNotification.service");
function schedule(work, delay, name) {
    let running;
    const timer = setInterval(() => {
        running ??= work().catch(() => console.warn("Background task deferred", { task: name }))
            .finally(() => { running = undefined; });
    }, delay);
    timer.unref();
    return async () => {
        clearInterval(timer);
        await running;
    };
}
async function startServer() {
    await (0, database_1.default)();
    try {
        await Promise.all([cart_model_1.default.init(), order_model_1.default.init(), payment_model_1.default.init(), address_model_1.default.init(), orderNotification_model_1.default.init()]);
    }
    catch (error) {
        await mongoose_1.default.disconnect();
        throw error;
    }
    const server = app_1.default.listen(env_1.env.port, () => console.info("API listening", { port: env_1.env.port }));
    const stopCleanup = schedule(image_service_1.drainImageCleanup, 60_000, "image cleanup");
    const stopExpiry = schedule(inventory_service_1.expireReservations, 30_000, "reservation expiry");
    const stopNotifications = schedule(orderNotification_service_1.drainOrderNotifications, 30_000, "order notifications");
    let closing = false;
    const shutdown = async (exitCode = 0) => {
        if (closing)
            return;
        closing = true;
        const deadline = setTimeout(() => process.exit(1), 15_000).unref();
        try {
            await Promise.all([
                new Promise((resolve) => server.close(() => resolve())),
                stopCleanup(),
                stopExpiry(),
                stopNotifications(),
            ]);
            await mongoose_1.default.disconnect();
            process.exitCode = exitCode;
        }
        catch {
            process.exitCode = 1;
        }
        finally {
            clearTimeout(deadline);
        }
    };
    process.once("SIGINT", () => void shutdown());
    process.once("SIGTERM", () => void shutdown());
    server.once("error", () => {
        console.error("API listener failed");
        void shutdown(1);
    });
}
void startServer().catch(() => {
    console.error("API startup failed");
    process.exitCode = 1;
});
