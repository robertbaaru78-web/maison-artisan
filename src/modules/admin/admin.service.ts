import { OrderStatus, PaymentStatus, Prisma, VendorVerificationStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { pagination } from "../../utils/pagination";

export async function listUsers(query: Record<string, unknown>) {
  const { skip, take, page, limit } = pagination(query);
  const where: Prisma.UserWhereInput = query.q
    ? { OR: [{ fullName: { contains: String(query.q), mode: "insensitive" } }, { email: { contains: String(query.q), mode: "insensitive" } }] }
    : {};
  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: query.sort === "oldest" ? "asc" : "desc" },
      select: { id: true, fullName: true, email: true, role: true, phoneNumber: true, profileImage: true, emailVerifiedAt: true, createdAt: true, updatedAt: true }
    }),
    prisma.user.count({ where })
  ]);
  return { items, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function listOrders(query: Record<string, unknown>) {
  const { skip, take, page, limit } = pagination(query);
  const status = query.status && Object.values(OrderStatus).includes(String(query.status) as OrderStatus) ? (String(query.status) as OrderStatus) : undefined;
  const where: Prisma.OrderWhereInput = status ? { orderStatus: status } : {};
  const [items, total] = await prisma.$transaction([
    prisma.order.findMany({ where, skip, take, orderBy: { createdAt: query.sort === "oldest" ? "asc" : "desc" }, include: { user: true, items: true } }),
    prisma.order.count({ where })
  ]);
  return { items, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function listVendors(query: Record<string, unknown>) {
  const { skip, take, page, limit } = pagination(query);
  const status =
    query.status && Object.values(VendorVerificationStatus).includes(String(query.status) as VendorVerificationStatus)
      ? (String(query.status) as VendorVerificationStatus)
      : undefined;
  const where: Prisma.VendorWhereInput = {
    ...(status ? { verificationStatus: status } : {}),
    ...(query.q ? { businessName: { contains: String(query.q), mode: "insensitive" } } : {})
  };
  const [items, total] = await prisma.$transaction([
    prisma.vendor.findMany({ where, skip, take, orderBy: { createdAt: query.sort === "oldest" ? "asc" : "desc" }, include: { user: true, products: true } }),
    prisma.vendor.count({ where })
  ]);
  return { items, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export function updateVendorStatus(id: string, verificationStatus: "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED") {
  return prisma.vendor.update({ where: { id }, data: { verificationStatus } });
}

export function updateOrderStatus(id: string, data: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus }) {
  return prisma.order.update({ where: { id }, data });
}

export async function analytics() {
  const [orders, users, vendors, products, revenue] = await prisma.$transaction([
    prisma.order.count(),
    prisma.user.count(),
    prisma.vendor.count(),
    prisma.product.count(),
    prisma.order.aggregate({ _sum: { totalAmount: true }, where: { paymentStatus: "PAID" } })
  ]);
  return { orders, users, vendors, products, paidRevenue: revenue._sum.totalAmount ?? 0 };
}
