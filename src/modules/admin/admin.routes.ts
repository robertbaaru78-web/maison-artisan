import { Role } from "@prisma/client";
import { Router } from "express";
import { requireAuth, requireRoles } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { audit } from "../../utils/audit";
import { adminListSchema, orderStatusSchema, vendorApprovalSchema } from "./admin.schemas";
import { analytics, listOrders, listUsers, listVendors, updateOrderStatus, updateVendorStatus } from "./admin.service";

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRoles(Role.ADMIN));

adminRouter.get("/analytics", async (_req, res, next) => {
  try {
    res.json(await analytics());
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/users", validate(adminListSchema), async (req, res, next) => {
  try {
    res.json(await listUsers(req.query));
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/orders", validate(adminListSchema), async (req, res, next) => {
  try {
    res.json(await listOrders(req.query));
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/orders/:id", validate(orderStatusSchema), async (req, res, next) => {
  try {
    const order = await updateOrderStatus(req.params.id, req.body);
    await audit(req, "admin.order.update_status", "order", req.params.id, req.body);
    res.json(order);
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/vendors", validate(adminListSchema), async (req, res, next) => {
  try {
    res.json(await listVendors(req.query));
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/vendors/:id", validate(vendorApprovalSchema), async (req, res, next) => {
  try {
    const vendor = await updateVendorStatus(req.params.id, req.body.verificationStatus);
    await audit(req, "admin.vendor.update_status", "vendor", req.params.id, req.body);
    res.json(vendor);
  } catch (error) {
    next(error);
  }
});
