import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db } from "../config/db";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

type Role = "patient" | "doctor" | "donor" | "ngo" | "admin";

export interface JwtPayload {
  sub: string;
  role: Role;
  iat?: number;
  exp?: number;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    let role: Role = payload.role;
    try {
      const [rows] = await db.query(
        "SELECT role FROM users WHERE id = ? LIMIT 1",
        [payload.sub]
      );
      const arr = rows as Array<{ role: Role }>;
      if (arr[0]?.role) role = arr[0].role;
    } catch {}
    (req as any).user = { id: payload.sub, role };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as { id: string; role: Role } | undefined;
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (!roles.includes(user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    return next();
  };
}
