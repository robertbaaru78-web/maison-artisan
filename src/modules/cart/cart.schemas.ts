import { z } from "zod";

export const cartAddSchema = z.object({
  body: z.object({
    productId: z.string().uuid(),
    quantity: z.coerce.number().int().min(1).max(20)
  })
});

export const cartRemoveSchema = z.object({
  body: z.object({
    productId: z.string().uuid()
  })
});
