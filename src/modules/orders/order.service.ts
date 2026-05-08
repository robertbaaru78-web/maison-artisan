import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/errors";
import { quoteTransport } from "../transport/transport.service";

export async function createOrder(userId: string, input: { zoneId: string; distanceKm: number; deliveryAddress: Prisma.InputJsonValue }) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { include: { product: true } } }
  });
  if (!cart || cart.items.length === 0) throw new AppError(422, "Cart is empty", "EMPTY_CART");

  for (const item of cart.items) {
    if (item.product.stockQuantity < item.quantity) throw new AppError(409, `${item.product.title} is low in stock`, "INSUFFICIENT_STOCK");
  }

  const subtotal = cart.items.reduce((sum, item) => sum + Number(item.product.discountPrice ?? item.product.price) * item.quantity, 0);
  const quote = await quoteTransport(
    input.zoneId,
    input.distanceKm,
    cart.items.map((item) => ({ productId: item.productId, quantity: item.quantity }))
  );
  const totalAmount = subtotal + quote.transportCost;

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        userId,
        subtotal,
        transportCost: quote.transportCost,
        totalAmount,
        deliveryAddress: input.deliveryAddress,
        items: {
          create: cart.items.map((item) => {
            const unitPrice = Number(item.product.discountPrice ?? item.product.price);
            return { productId: item.productId, quantity: item.quantity, unitPrice, totalPrice: unitPrice * item.quantity };
          })
        }
      },
      include: { items: true }
    });

    for (const item of cart.items) {
      await tx.product.update({ where: { id: item.productId }, data: { stockQuantity: { decrement: item.quantity } } });
    }
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return order;
  });
}

export async function getOrder(userId: string, orderId: string, isAdmin: boolean) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, ...(isAdmin ? {} : { userId }) },
    include: { items: { include: { product: true } }, user: true }
  });
  if (!order) throw new AppError(404, "Order not found", "ORDER_NOT_FOUND");
  return order;
}
