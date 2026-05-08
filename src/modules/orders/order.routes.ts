import { Role } from "@prisma/client";
import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { createOrder, getOrder } from "./order.service";
import { createOrderSchema } from "./order.schemas";

export const orderRouter = Router();
orderRouter.use(requireAuth);

orderRouter.post("/", validate(createOrderSchema), async (req, res, next) => {
  try {
    res.status(201).json(await createOrder(req.user!.id, req.body));
  } catch (error) {
    next(error);
  }
});

orderRouter.get("/:id", async (req, res, next) => {
  try {
    res.json(await getOrder(req.user!.id, req.params.id, req.user!.role === Role.ADMIN));
  } catch (error) {
    next(error);
  }
});
