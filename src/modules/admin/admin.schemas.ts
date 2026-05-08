import { z } from "zod";

export const adminListSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    q: z.string().optional(),
    sort: z.enum(["newest", "oldest"]).optional(),
    status: z.string().optional()
  })
});

export const vendorApprovalSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    verificationStatus: z.enum(["PENDING", "APPROVED", "REJECTED", "SUSPENDED"])
  })
});

export const orderStatusSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    orderStatus: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "DISPATCHED", "DELIVERED", "CANCELLED"]).optional(),
    paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional()
  })
});
