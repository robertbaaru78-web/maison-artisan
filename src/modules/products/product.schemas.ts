import { z } from "zod";

export const productQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    q: z.string().optional(),
    category: z.string().optional(),
    featured: z.string().optional(),
    minPrice: z.string().optional(),
    maxPrice: z.string().optional(),
    sort: z.enum(["newest", "price_asc", "price_desc"]).optional()
  })
});

export const productCreateSchema = z.object({
  body: z.object({
    vendorId: z.string().uuid().optional(),
    categoryId: z.string().uuid(),
    title: z.string().min(2).max(180),
    description: z.string().min(20),
    material: z.string().optional(),
    dimensions: z.record(z.unknown()).optional(),
    weight: z.coerce.number().positive(),
    stockQuantity: z.coerce.number().int().min(0),
    price: z.coerce.number().positive(),
    discountPrice: z.coerce.number().positive().optional(),
    featured: z.boolean().optional(),
    availabilityStatus: z.enum(["DRAFT", "ACTIVE", "OUT_OF_STOCK", "ARCHIVED"]).optional(),
    images: z.array(z.string().url()).default([])
  })
});

export const productPatchSchema = productCreateSchema.deepPartial().extend({
  params: z.object({ id: z.string().uuid() })
});
