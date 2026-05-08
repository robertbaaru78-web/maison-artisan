import { Prisma, ProductAvailabilityStatus, Role } from "@prisma/client";
import slugify from "slugify";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { cacheDel, cacheGet, cacheSet } from "../../config/redis";
import { AppError } from "../../utils/errors";
import { pagination } from "../../utils/pagination";
import type { AuthUser } from "../../middleware/auth";
import { productCreateSchema } from "./product.schemas";

type ProductCreateInput = z.infer<typeof productCreateSchema>["body"];
type ProductUpdateInput = Partial<ProductCreateInput>;

export async function listProducts(query: Record<string, unknown>) {
  const cacheKey = `products:${JSON.stringify(query)}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const { skip, take, page, limit } = pagination(query);
  const where: Prisma.ProductWhereInput = {
    availabilityStatus: ProductAvailabilityStatus.ACTIVE,
    ...(query.q ? { OR: [{ title: { contains: String(query.q), mode: "insensitive" } }, { description: { contains: String(query.q), mode: "insensitive" } }] } : {}),
    ...(query.category ? { category: { slug: String(query.category) } } : {}),
    ...(query.featured === "true" ? { featured: true } : {}),
    ...(query.minPrice || query.maxPrice
      ? { price: { gte: query.minPrice ? Number(query.minPrice) : undefined, lte: query.maxPrice ? Number(query.maxPrice) : undefined } }
      : {})
  };
  const orderBy =
    query.sort === "price_asc" ? { price: "asc" as const } : query.sort === "price_desc" ? { price: "desc" as const } : { createdAt: "desc" as const };

  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({ where, skip, take, orderBy, include: { images: { orderBy: { imageOrder: "asc" } }, category: true, vendor: true } }),
    prisma.product.count({ where })
  ]);
  const result = { items, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
  await cacheSet(cacheKey, result, 60);
  return result;
}

export async function getProduct(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: { images: { orderBy: { imageOrder: "asc" } }, category: true, vendor: true, reviews: true }
  });
  if (!product || product.availabilityStatus === "ARCHIVED") throw new AppError(404, "Product not found", "PRODUCT_NOT_FOUND");
  return product;
}

export async function createProduct(input: ProductCreateInput, user: AuthUser) {
  const vendor =
    user.role === Role.ADMIN && input.vendorId
      ? await prisma.vendor.findUnique({ where: { id: input.vendorId } })
      : await prisma.vendor.findUnique({ where: { userId: user.id } });
  if (!vendor) throw new AppError(403, "Approved vendor account required", "VENDOR_REQUIRED");

  const slug = `${slugify(input.title, { lower: true, strict: true })}-${Date.now()}`;
  const product = await prisma.product.create({
    data: {
      vendorId: vendor.id,
      categoryId: input.categoryId,
      title: input.title,
      slug,
      description: input.description,
      material: input.material,
      dimensions: input.dimensions,
      weight: input.weight,
      stockQuantity: input.stockQuantity,
      price: input.price,
      discountPrice: input.discountPrice,
      featured: user.role === Role.ADMIN ? input.featured ?? false : false,
      availabilityStatus: input.availabilityStatus ?? "DRAFT",
      images: { create: input.images.map((imageUrl: string, imageOrder: number) => ({ imageUrl, imageOrder })) }
    },
    include: { images: true }
  });
  await cacheDel("products:*");
  return product;
}

export async function updateProduct(id: string, input: ProductUpdateInput, user: AuthUser) {
  const existing = await prisma.product.findUnique({ where: { id }, include: { vendor: true } });
  if (!existing) throw new AppError(404, "Product not found", "PRODUCT_NOT_FOUND");
  if (user.role !== Role.ADMIN && existing.vendor.userId !== user.id) throw new AppError(403, "Cannot edit this product", "FORBIDDEN");

  const product = await prisma.product.update({
    where: { id },
    data: {
      ...input,
      slug: input.title ? `${slugify(input.title, { lower: true, strict: true })}-${Date.now()}` : undefined,
      images: input.images
        ? {
            deleteMany: {},
            create: input.images.map((imageUrl: string, imageOrder: number) => ({ imageUrl, imageOrder }))
          }
        : undefined
    },
    include: { images: true }
  });
  await cacheDel("products:*");
  return product;
}

export async function archiveProduct(id: string, user: AuthUser) {
  return updateProduct(id, { availabilityStatus: "ARCHIVED" }, user);
}
