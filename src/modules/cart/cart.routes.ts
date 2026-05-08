import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { addToCart, getCart, removeFromCart } from "./cart.service";
import { cartAddSchema, cartRemoveSchema } from "./cart.schemas";

export const cartRouter = Router();
cartRouter.use(requireAuth);

cartRouter.get("/", async (req, res, next) => {
  try {
    res.json(await getCart(req.user!.id));
  } catch (error) {
    next(error);
  }
});

cartRouter.post("/add", validate(cartAddSchema), async (req, res, next) => {
  try {
    res.json(await addToCart(req.user!.id, req.body.productId, req.body.quantity));
  } catch (error) {
    next(error);
  }
});

cartRouter.delete("/remove", validate(cartRemoveSchema), async (req, res, next) => {
  try {
    res.json(await removeFromCart(req.user!.id, req.body.productId));
  } catch (error) {
    next(error);
  }
});
