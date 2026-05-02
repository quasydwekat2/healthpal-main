import { Router } from "express";
import { db } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";
import { body, param, validationResult } from "express-validator";

const router = Router();

router.get("/me", requireAuth, async (req, res) => {
  const user = req.user!;
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.email, u.role, u.requested_role, u.requested_role_at, p.full_name, p.phone, p.language, p.specialization, p.bio
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.id = ? LIMIT 1`,
      [user.id]
    );
    const arr = rows as any[];
    return res.json(arr[0] ?? null);
  } catch (err) {
    console.error("me error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.get("/doctors", requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.email, p.full_name, p.specialization
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.role = 'doctor'
       ORDER BY COALESCE(p.full_name, u.email) ASC`
    );
    return res.json(rows);
  } catch (err) {
    console.error("list doctors error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.email, p.full_name
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       ORDER BY COALESCE(p.full_name, u.email) ASC`
    );
    return res.json(rows);
  } catch (err) {
    console.error("list users error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.patch(
  "/me",
  requireAuth,
  body("full_name").optional().isString().trim().isLength({ min: 2, max: 255 }),
  body("phone").optional().isString().trim().isLength({ max: 50 }),
  body("language").optional().isString().trim().isLength({ min: 2, max: 10 }),
  body("specialization").optional().isString().trim().isLength({ max: 255 }),
  body("bio").optional().isString().trim().isLength({ max: 2000 }),
  async (req, res) => {
    const user = req.user!;
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const { full_name, phone, language, specialization, bio } = req.body ?? {};
    try {
      await db.query(
        `UPDATE profiles SET full_name = COALESCE(?, full_name), phone = COALESCE(?, phone), language = COALESCE(?, language), specialization = COALESCE(?, specialization), bio = COALESCE(?, bio) WHERE user_id = ?`,
        [
          full_name ?? null,
          phone ?? null,
          language ?? null,
          specialization ?? null,
          bio ?? null,
          user.id,
        ]
      );
      return res.json({ ok: true });
    } catch (err) {
      console.error("update profile error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.get("/:id", requireAuth, param("id").isUUID(), async (req, res) => {
  const { id } = req.params;
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ errors: errors.array() });
  const requester = req.user!;
  try {
    if (requester.id !== id && requester.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    const [rows] = await db.query(
      `SELECT u.id, u.email, u.role, p.full_name, p.specialization FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.id = ? LIMIT 1`,
      [id]
    );
    const arr = rows as any[];
    if (!arr[0]) return res.status(404).json({ error: "Not found" });
    return res.json(arr[0]);
  } catch (err) {
    console.error("get user error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

export default router;

router.get(
  "/role-requests",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `SELECT id, email, requested_role, requested_role_at FROM users WHERE requested_role IS NOT NULL ORDER BY requested_role_at DESC`
      );
      return res.json(rows);
    } catch (err) {
      console.error("list role-requests error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.post(
  "/role-requests/:id/approve",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    const { id } = req.params;
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query(
        `SELECT requested_role FROM users WHERE id = ? FOR UPDATE`,
        [id]
      );
      const arr = rows as Array<{ requested_role: string | null }>;
      if (!arr[0]) {
        await conn.rollback();
        return res.status(404).json({ error: "User not found" });
      }
      const requested = arr[0].requested_role;
      if (!requested) {
        await conn.rollback();
        return res.status(400).json({ error: "No pending role request" });
      }
      await conn.query(
        `UPDATE users SET role = ?, requested_role = NULL, requested_role_at = NULL WHERE id = ?`,
        [requested, id]
      );
      await conn.commit();
      return res.json({ ok: true, role: requested });
    } catch (err) {
      await conn.rollback();
      console.error("approve role-request error", err);
      return res.status(500).json({ error: "Internal error" });
    } finally {
      conn.release();
    }
  }
);

router.post(
  "/role-requests/:id/reject",
  requireAuth,
  requireRole("admin"),
  async (req, res) => {
    const { id } = req.params;
    try {
      const [result] = await db.query(
        `UPDATE users SET requested_role = NULL, requested_role_at = NULL WHERE id = ?`,
        [id]
      );
      const info: any = result;
      if (info.affectedRows === 0)
        return res.status(404).json({ error: "User not found" });
      return res.json({ ok: true });
    } catch (err) {
      console.error("reject role-request error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);
