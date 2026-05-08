import { Role } from "@prisma/client";
import { Router } from "express";
import { requireAuth, requireRoles } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { archiveProduct, createProduct, getProduct, listProducts, updateProduct } from "./product.service";
import { productCreateSchema, productPatchSchema, productQuerySchema } from "./product.schemas";

export const productRouter = Router();

productRouter.get("/", validate(productQuerySchema), async (req, res, next) => {
  try {
    res.json(await listProducts(req.query));
  } catch (error) {
    next(error);
  }
});

productRouter.get("/:id", async (req, res, next) => {
  try {
    res.json(await getProduct(req.params.id));
  } catch (error) {
    next(error);
  }
});

productRouter.post("/", requireAuth, requireRoles(Role.VENDOR, Role.ADMIN), validate(productCreateSchema), async (req, res, next) => {
  try {
    res.status(201).json(await createProduct(req.body, req.user!));
  } catch (error) {
    next(error);
  }
});

productRouter.patch("/:id", requireAuth, requireRoles(Role.VENDOR, Role.ADMIN), validate(productPatchSchema), async (req, res, next) => {
  try {
    res.json(await updateProduct(req.params.id, req.body, req.user!));
  } catch (error) {
    next(error);
  }
});

productRouter.delete("/:id", requireAuth, requireRoles(Role.VENDOR, Role.ADMIN), async (req, res, next) => {
  try {
    res.json(await archiveProduct(req.params.id, req.user!));
  } catch (error) {
    next(error);
  }
});
