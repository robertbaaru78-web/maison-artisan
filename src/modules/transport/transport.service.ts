import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/errors";

export async function quoteTransport(zoneId: string, distanceKm: number, items: { productId: string; quantity: number }[]) {
  const zone = await prisma.transportZone.findUnique({ where: { id: zoneId } });
  if (!zone) throw new AppError(404, "Transport zone not found", "ZONE_NOT_FOUND");

  const products = await prisma.product.findMany({ where: { id: { in: items.map((item) => item.productId) } } });
  const totalWeight = items.reduce((sum, item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    return sum + Number(product?.weight ?? 0) * item.quantity;
  }, 0);

  const base = Number(zone.baseFee);
  const distanceCharge = distanceKm * Number(zone.ratePerKm);
  const weightAdjustment = Math.max(totalWeight - 20, 0) * 0.75;
  const oversizeFee = totalWeight >= env.TRANSPORT_OVERSIZE_WEIGHT_KG ? env.TRANSPORT_OVERSIZE_FEE : 0;
  const total = Number((base + distanceCharge + weightAdjustment + oversizeFee).toFixed(2));

  return {
    zone,
    distanceKm,
    totalWeight,
    breakdown: { base, distanceCharge, weightAdjustment, oversizeFee },
    estimatedDeliveryDays: zone.estimatedDeliveryDays,
    transportCost: total
  };
}

export function listZones() {
  return prisma.transportZone.findMany({ orderBy: { zoneName: "asc" } });
}

export function upsertZone(input: { zoneName: string; baseFee: number; ratePerKm: number; estimatedDeliveryDays: number }) {
  return prisma.transportZone.upsert({
    where: { zoneName: input.zoneName },
    create: input,
    update: input
  });
}
