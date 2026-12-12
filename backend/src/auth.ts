import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export type AuthContext = {
  userId: string;
  shopId: string;
  role: "SHOPKEEPER";
};

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

const cookieName = "myapp_session";
const sessionDurationMs = 7 * 24 * 60 * 60 * 1000;

function useSecureCookies(): boolean {
  const setting = process.env.COOKIE_SECURE;
  return setting === undefined ? process.env.NODE_ENV === "production" : setting === "true";
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return secret;
}

export function setSessionCookie(response: Response, context: AuthContext): void {
  const token = jwt.sign(
    { shopId: context.shopId, role: context.role },
    getJwtSecret(),
    { subject: context.userId, expiresIn: "7d" },
  );
  response.cookie(cookieName, token, {
    httpOnly: true,
    secure: useSecureCookies(),
    sameSite: "lax",
    path: "/",
    maxAge: sessionDurationMs,
  });
}

export function clearSessionCookie(response: Response): void {
  response.clearCookie(cookieName, {
    httpOnly: true,
    secure: useSecureCookies(),
    sameSite: "lax",
    path: "/",
  });
}

export function requireShopkeeper(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const token = request.cookies?.[cookieName];
  if (!token) {
    response.status(401).json({ error: "Please sign in to continue." });
    return;
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (typeof payload !== "object" || payload === null) {
      response.status(401).json({ error: "Your session is invalid. Please sign in again." });
      return;
    }
    const userId = payload.sub;
    const shopId = payload.shopId;
    if (
      typeof userId !== "string" ||
      typeof shopId !== "string" ||
      payload.role !== "SHOPKEEPER"
    ) {
      response.status(401).json({ error: "Your session is invalid. Please sign in again." });
      return;
    }

    request.auth = { userId, shopId, role: "SHOPKEEPER" };
    next();
  } catch {
    clearSessionCookie(response);
    response.status(401).json({ error: "Your session has expired. Please sign in again." });
  }
}

export function requireAuthContext(request: Request): AuthContext {
  if (!request.auth) {
    throw new Error("Authenticated route ran without the shopkeeper middleware.");
  }
  return request.auth;
}
