import { z } from "zod";

export const createOrderSchema = z.object({
  body: z.object({
    zoneId: z.string().uuid(),
    distanceKm: z.coerce.number().min(0),
    deliveryAddress: z.object({
      fullName: z.string().min(2),
      phoneNumber: z.string().min(5),
      line1: z.string().min(3),
      line2: z.string().optional(),
      city: z.string().min(2),
      country: z.string().min(2),
      notes: z.string().optional()
    })
  })
});
