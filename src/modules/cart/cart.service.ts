import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/errors";

export async function getCart(userId: string) {
  const cart = await prisma.cart.upsert({
    where: { userId },
    create: { userId },
    update: {},
    include: { items: { include: { product: { include: { images: { orderBy: { imageOrder: "asc" }, take: 1 } } } } } }
  });
  const subtotal = cart.items.reduce((sum, item) => {
    const price = Number(item.product.discountPrice ?? item.product.price);
    return sum + price * item.quantity;
  }, 0);
  return { ...cart, subtotal };
}

export async function addToCart(userId: string, productId: string, quantity: number) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.availabilityStatus !== "ACTIVE") throw new AppError(404, "Product unavailable", "PRODUCT_UNAVAILABLE");
  if (product.stockQuantity < quantity) throw new AppError(409, "Insufficient stock", "INSUFFICIENT_STOCK");

  const cart = await prisma.cart.upsert({ where: { userId }, create: { userId }, update: {} });
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId } },
    create: { cartId: cart.id, productId, quantity },
    update: { quantity: { increment: quantity } }
  });
  return getCart(userId);
}

export async function removeFromCart(userId: string, productId: string) {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) return getCart(userId);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id, productId } });
  return getCart(userId);
}
