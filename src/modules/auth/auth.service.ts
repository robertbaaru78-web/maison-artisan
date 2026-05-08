import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import type { Response } from "express";
import { Role } from "@prisma/client";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { signAccessToken, signRefreshToken, type AuthUser } from "../../middleware/auth";
import { AppError } from "../../utils/errors";

const cookieOptions = {
  httpOnly: true,
  signed: true,
  sameSite: "lax" as const,
  secure: env.NODE_ENV === "production"
};

function tokenHash(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function randomToken() {
  return crypto.randomBytes(48).toString("hex");
}

function publicUser(user: { id: string; fullName: string; email: string; role: Role; profileImage: string | null }) {
  return { id: user.id, fullName: user.fullName, email: user.email, role: user.role, profileImage: user.profileImage };
}

export async function register(input: {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
  role: "CUSTOMER" | "VENDOR";
  businessName?: string;
  businessEmail?: string;
  businessPhone?: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new AppError(409, "Email is already registered", "EMAIL_EXISTS");
  if (input.role === "VENDOR" && (!input.businessName || !input.businessEmail)) {
    throw new AppError(422, "Vendor registrations require business details", "VENDOR_DETAILS_REQUIRED");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      phoneNumber: input.phoneNumber,
      role: input.role,
      vendor:
        input.role === "VENDOR"
          ? {
              create: {
                businessName: input.businessName!,
                businessEmail: input.businessEmail!,
                businessPhone: input.businessPhone
              }
            }
          : undefined,
      cart: { create: {} }
    }
  });

  const verificationToken = randomToken();
  await prisma.emailVerificationToken.create({
    data: {
      userId: user.id,
      tokenHash: tokenHash(verificationToken),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    }
  });

  return {
    user: publicUser(user),
    verificationToken: env.NODE_ENV === "production" ? undefined : verificationToken
  };
}

export async function login(email: string, password: string, res: Response) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new AppError(401, "Invalid credentials", "INVALID_CREDENTIALS");
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AppError(401, "Invalid credentials", "INVALID_CREDENTIALS");

  const authUser: AuthUser = { id: user.id, email: user.email, role: user.role };
  const accessToken = signAccessToken(authUser);
  const refreshToken = signRefreshToken(authUser);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: tokenHash(refreshToken),
      expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000)
    }
  });

  res.cookie("accessToken", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
  res.cookie("refreshToken", refreshToken, { ...cookieOptions, maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000 });
  return { user: publicUser(user), accessToken, refreshToken };
}

export async function refresh(refreshToken: string, res: Response) {
  if (!refreshToken) throw new AppError(401, "Refresh token is required", "REFRESH_TOKEN_REQUIRED");
  try {
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as AuthUser;
    const stored = await prisma.refreshToken.findFirst({
      where: { userId: payload.id, tokenHash: tokenHash(refreshToken), revokedAt: null, expiresAt: { gt: new Date() } },
      include: { user: true }
    });
    if (!stored) throw new AppError(401, "Refresh token is invalid", "INVALID_REFRESH_TOKEN");

    const authUser = { id: stored.user.id, email: stored.user.email, role: stored.user.role };
    const accessToken = signAccessToken(authUser);
    const nextRefreshToken = signRefreshToken(authUser);

    await prisma.$transaction([
      prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } }),
      prisma.refreshToken.create({
        data: {
          userId: stored.user.id,
          tokenHash: tokenHash(nextRefreshToken),
          expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000)
        }
      })
    ]);

    res.cookie("accessToken", accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    res.cookie("refreshToken", nextRefreshToken, { ...cookieOptions, maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000 });
    return { accessToken, refreshToken: nextRefreshToken };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(401, "Refresh token is invalid", "INVALID_REFRESH_TOKEN");
  }
}

export async function logout(userId: string | undefined, refreshToken: string | undefined, res: Response) {
  if (userId && refreshToken) {
    await prisma.refreshToken.updateMany({
      where: { userId, tokenHash: tokenHash(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }
  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");
}

export async function verifyEmail(token: string) {
  const stored = await prisma.emailVerificationToken.findFirst({
    where: { tokenHash: tokenHash(token), usedAt: null, expiresAt: { gt: new Date() } }
  });
  if (!stored) throw new AppError(400, "Verification token is invalid or expired", "INVALID_VERIFICATION_TOKEN");

  await prisma.$transaction([
    prisma.user.update({ where: { id: stored.userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailVerificationToken.update({ where: { id: stored.id }, data: { usedAt: new Date() } })
  ]);
  return { verified: true };
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { accepted: true };

  const resetToken = randomToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: tokenHash(resetToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000)
    }
  });

  return {
    accepted: true,
    resetToken: env.NODE_ENV === "production" ? undefined : resetToken
  };
}

export async function resetPassword(token: string, password: string) {
  const stored = await prisma.passwordResetToken.findFirst({
    where: { tokenHash: tokenHash(token), usedAt: null, expiresAt: { gt: new Date() } }
  });
  if (!stored) throw new AppError(400, "Reset token is invalid or expired", "INVALID_RESET_TOKEN");

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: stored.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: stored.id }, data: { usedAt: new Date() } }),
    prisma.refreshToken.updateMany({ where: { userId: stored.userId, revokedAt: null }, data: { revokedAt: new Date() } })
  ]);
  return { reset: true };
}
