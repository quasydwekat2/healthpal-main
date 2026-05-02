import { Router } from "express";
import { body, validationResult } from "express-validator";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/db";
import { hashPassword, comparePassword, signToken } from "../utils/crypto";

const router = Router();

router.post(
  "/register",
  body("email").isEmail().normalizeEmail(),
  body("password").isLength({ min: 6 }),
  body("requested_role")
    .isIn(["patient", "doctor", "donor", "ngo", "admin"]).optional(),
  body("full_name").isString().trim().isLength({ min: 2, max: 255 }),
  body("phone").optional().isString().trim().isLength({ max: 50 }),
  body("language").optional().isString().trim().isLength({ min: 2, max: 10 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const {
      email,
      password,
      requested_role = "patient",
      full_name,
      phone,
      language = "ar",
    } = req.body;

    // Disallow self-registration as admin. Admin must be set in DB dashboard.
    if (false && requested_role === "admin") {
      return res
        .status(403)
        .json({ error: "Self-registration as admin is not allowed" });
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const [existing] = await conn.query(
        "SELECT id FROM users WHERE email = ?",
        [email]
      );
      if (Array.isArray(existing) && existing.length > 0) {
        await conn.rollback();
        return res.status(409).json({ error: "Email already registered" });
      }

      const userId = uuidv4();
      const password_hash = await hashPassword(password);

      const assignedRole = "patient";
      const requestedRole =
        requested_role !== "patient" ? requested_role : null;

      await conn.query(
        `INSERT INTO users (id, email, password_hash, role, requested_role, requested_role_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          email,
          password_hash,
          assignedRole,
          requestedRole,
          requestedRole ? new Date() : null,
        ]
      );

      await conn.query(
        `INSERT INTO profiles (user_id, full_name, phone, language) VALUES (?, ?, ?, ?)`,
        [userId, full_name, phone ?? null, language]
      );

      await conn.commit();

      const token = signToken(userId, assignedRole as any);
      return res.status(201).json({
        token,
        user: {
          id: userId,
          email,
          role: assignedRole,
          requested_role: requestedRole,
        },
        message: requestedRole
          ? "Role request submitted. An admin must approve it before it becomes active."
          : undefined,
      });
    } catch (err) {
      await conn.rollback();
      console.error("Register error", err);
      return res.status(500).json({ error: "Internal error" });
    } finally {
      conn.release();
    }
  }
);

router.post(
  "/login",
  body("email").isEmail().normalizeEmail(),
  body("password").isString(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body;
    try {
      const [rows] = await db.query(
        "SELECT id, password_hash, role, requested_role FROM users WHERE email = ? LIMIT 1",
        [email]
      );
      const arr = rows as Array<{
        id: string;
        password_hash: string;
        role: string;
      }>;
      const user = arr[0];
      if (!user) return res.status(401).json({ error: "Invalid credentials" });

      const ok = await comparePassword(password, user.password_hash);
      if (!ok) return res.status(401).json({ error: "Invalid credentials" });

      const token = signToken(user.id, user.role as any);
      return res.json({
        token,
        user: {
          id: user.id,
          email,
          role: user.role,
          requested_role: (user as any).requested_role ?? null,
        },
      });
    } catch (err) {
      console.error("Login error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

export default router;
