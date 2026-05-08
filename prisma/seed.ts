import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("MaisonAdmin2026!", 12);
  await prisma.user.upsert({
    where: { email: "admin@maisonartisan.test" },
    update: {},
    create: {
      fullName: "Maison Artisan Admin",
      email: "admin@maisonartisan.test",
      passwordHash,
      role: Role.ADMIN,
      cart: { create: {} }
    }
  });

  const categories = ["Sofas", "Dining", "Chairs", "Tables", "Storage", "Lighting"];
  for (const name of categories) {
    await prisma.category.upsert({
      where: { slug: name.toLowerCase() },
      update: {},
      create: { name, slug: name.toLowerCase() }
    });
  }

  for (const zone of [
    { zoneName: "Nairobi Metro", baseFee: 35, ratePerKm: 2.5, estimatedDeliveryDays: 2 },
    { zoneName: "Regional Kenya", baseFee: 75, ratePerKm: 3.75, estimatedDeliveryDays: 5 },
    { zoneName: "White Glove International", baseFee: 250, ratePerKm: 6.5, estimatedDeliveryDays: 14 }
  ]) {
    await prisma.transportZone.upsert({ where: { zoneName: zone.zoneName }, update: zone, create: zone });
  }
}

main().finally(async () => prisma.$disconnect());
