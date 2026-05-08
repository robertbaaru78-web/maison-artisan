import type { Request } from "express";
import { prisma } from "../config/prisma";
import { logger } from "./logger";

export async function audit(req: Request, action: string, entity: string, entityId?: string, metadata?: Record<string, unknown>) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: req.user?.id,
        action,
        entity,
        entityId,
        metadata,
        ipAddress: req.ip
      }
    });
  } catch (error) {
    logger.warn({ error }, "audit log write failed");
  }
}
