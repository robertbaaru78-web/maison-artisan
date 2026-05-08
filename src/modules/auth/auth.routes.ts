import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { authLimiter } from "../../middleware/security";
import { validate } from "../../middleware/validate";
import { login, logout, refresh, register, requestPasswordReset, resetPassword, verifyEmail } from "./auth.service";
import { forgotPasswordSchema, loginSchema, refreshSchema, registerSchema, resetPasswordSchema, verifyEmailSchema } from "./auth.schemas";

export const authRouter = Router();

authRouter.post("/register", authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const result = await register(req.body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

authRouter.post("/login", authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const session = await login(req.body.email, req.body.password, res);
    res.json(session);
  } catch (error) {
    next(error);
  }
});

authRouter.post("/refresh-token", validate(refreshSchema), async (req, res, next) => {
  try {
    const token = req.body.refreshToken || req.signedCookies?.refreshToken;
    const session = await refresh(token, res);
    res.json(session);
  } catch (error) {
    next(error);
  }
});

authRouter.post("/verify-email", validate(verifyEmailSchema), async (req, res, next) => {
  try {
    res.json(await verifyEmail(req.body.token));
  } catch (error) {
    next(error);
  }
});

authRouter.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), async (req, res, next) => {
  try {
    res.json(await requestPasswordReset(req.body.email));
  } catch (error) {
    next(error);
  }
});

authRouter.post("/reset-password", authLimiter, validate(resetPasswordSchema), async (req, res, next) => {
  try {
    res.json(await resetPassword(req.body.token, req.body.password));
  } catch (error) {
    next(error);
  }
});

authRouter.post("/logout", requireAuth, async (req, res, next) => {
  try {
    await logout(req.user?.id, req.signedCookies?.refreshToken, res);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
