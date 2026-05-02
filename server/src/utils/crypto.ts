import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

type Role = "patient" | "doctor" | "donor" | "ngo" | "admin";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

export async function hashPassword(password: string) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signToken(sub: string, role: Role) {
  return jwt.sign({ sub, role }, JWT_SECRET, { expiresIn: "7d" });
}
