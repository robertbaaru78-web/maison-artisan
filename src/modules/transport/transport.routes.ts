import { Role } from "@prisma/client";
import { Router } from "express";
import { requireAuth, requireRoles } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { listZones, quoteTransport, upsertZone } from "./transport.service";
import { transportQuoteSchema, zoneSchema } from "./transport.schemas";

export const transportRouter = Router();

transportRouter.get("/zones", async (_req, res, next) => {
  try {
    res.json(await listZones());
  } catch (error) {
    next(error);
  }
});

transportRouter.post("/quote", validate(transportQuoteSchema), async (req, res, next) => {
  try {
    res.json(await quoteTransport(req.body.zoneId, req.body.distanceKm, req.body.items));
  } catch (error) {
    next(error);
  }
});

transportRouter.post("/zones", requireAuth, requireRoles(Role.ADMIN), validate(zoneSchema), async (req, res, next) => {
  try {
    res.status(201).json(await upsertZone(req.body));
  } catch (error) {
    next(error);
  }
});
