import { z } from "zod";

export const registerSchema = z.object({
  body: z.object({
    fullName: z.string().min(2).max(120),
    email: z.string().email().toLowerCase(),
    password: z.string().min(10).max(128),
    phoneNumber: z.string().max(40).optional(),
    role: z.enum(["CUSTOMER", "VENDOR"]).default("CUSTOMER"),
    businessName: z.string().min(2).max(160).optional(),
    businessEmail: z.string().email().optional(),
    businessPhone: z.string().max(40).optional()
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email().toLowerCase(),
    password: z.string().min(1)
  })
});

export const refreshSchema = z.object({
  body: z.object({
    refreshToken: z.string().optional()
  })
});

export const verifyEmailSchema = z.object({
  body: z.object({
    token: z.string().min(32)
  })
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email().toLowerCase()
  })
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(32),
    password: z.string().min(10).max(128)
  })
});
