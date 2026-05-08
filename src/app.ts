import express from "express";
import pinoHttp from "pino-http";
import { applySecurity } from "./middleware/security";
import { logger } from "./utils/logger";
import { errorHandler, notFoundHandler } from "./utils/errors";
import { authRouter } from "./modules/auth/auth.routes";
import { productRouter } from "./modules/products/product.routes";
import { cartRouter } from "./modules/cart/cart.routes";
import { orderRouter } from "./modules/orders/order.routes";
import { adminRouter } from "./modules/admin/admin.routes";
import { transportRouter } from "./modules/transport/transport.routes";
import { uploadRouter } from "./modules/uploads/upload.routes";

export function createApp() {
  const app = express();
  applySecurity(app);
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(pinoHttp({ logger }));

  app.get("/health", (_req, res) => res.json({ status: "ok", service: "maison-artisan-api" }));
  app.use("/api/auth", authRouter);
  app.use("/api/products", productRouter);
  app.use("/api/cart", cartRouter);
  app.use("/api/orders", orderRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/transport", transportRouter);
  app.use("/api/uploads", uploadRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
