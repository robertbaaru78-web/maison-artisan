import { z } from "zod";

export const transportQuoteSchema = z.object({
  body: z.object({
    zoneId: z.string().uuid(),
    distanceKm: z.coerce.number().min(0),
    items: z.array(z.object({ productId: z.string().uuid(), quantity: z.coerce.number().int().min(1) })).min(1)
  })
});

export const zoneSchema = z.object({
  body: z.object({
    zoneName: z.string().min(2).max(120),
    baseFee: z.coerce.number().min(0),
    ratePerKm: z.coerce.number().min(0),
    estimatedDeliveryDays: z.coerce.number().int().min(1).max(90)
  })
});
