import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

router.get("/groups", async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, topic, description, is_moderated, created_at FROM support_groups ORDER BY created_at DESC`
    );
    return res.json(rows);
  } catch (err) {
    console.error("list groups error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.post(
  "/groups",
  requireAuth,
  requireRole("admin", "ngo"),
  body("topic").isString().trim().isLength({ min: 3, max: 255 }),
  body("description").optional().isString().trim().isLength({ max: 2000 }),
  body("is_moderated").optional().isBoolean().toBoolean(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const created_by = req.user!.id;
    const {
      topic,
      description,
      is_moderated = true,
    } = req.body as {
      topic: string;
      description?: string;
      is_moderated?: boolean;
    };
    try {
      const id = uuidv4();
      await db.query(
        `INSERT INTO support_groups (id, topic, description, is_moderated, created_by) VALUES (?, ?, ?, ?, ?)`,
        [id, topic, description ?? null, is_moderated ? 1 : 0, created_by]
      );
      return res.status(201).json({ id });
    } catch (err) {
      console.error("create group error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.get("/groups/memberships", requireAuth, async (req, res) => {
  const user_id = req.user!.id;
  try {
    const [rows] = await db.query(
      `SELECT group_id FROM group_members WHERE user_id = ?`,
      [user_id]
    );
    return res.json(rows);
  } catch (err) {
    console.error("list memberships error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.post(
  "/groups/:id/join",
  requireAuth,
  param("id").isUUID(),
  async (req, res) => {
    const user_id = req.user!.id;
    const { id } = req.params;
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      await db.query(
        `INSERT IGNORE INTO group_members (group_id, user_id) VALUES (?, ?)`,
        [id, user_id]
      );
      return res.json({ ok: true });
    } catch (err) {
      console.error("join group error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.get(
  "/groups/:id/messages",
  requireAuth,
  param("id").isUUID(),
  async (req, res) => {
    const { id } = req.params;
    const user = req.user!;
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const [mRows] = await db.query(
        `SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ? LIMIT 1`,
        [id, user.id]
      );
      if (!(mRows as any[])[0] && user.role !== "admin") {
        return res.status(403).json({ error: "Forbidden" });
      }
      const [rows] = await db.query(
        `SELECT id, body, created_at FROM anon_messages WHERE group_id = ? ORDER BY created_at ASC`,
        [id]
      );
      return res.json(rows);
    } catch (err) {
      console.error("list anon messages error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.post(
  "/groups/:id/messages",
  requireAuth,
  param("id").isUUID(),
  body("body").isString().trim().isLength({ min: 1, max: 2000 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { id } = req.params;
    const { body: text } = req.body as { body: string };
    try {
      const user = req.user!;
      const [mRows] = await db.query(
        `SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ? LIMIT 1`,
        [id, user.id]
      );
      if (!(mRows as any[])[0] && user.role !== "admin") {
        return res.status(403).json({ error: "Forbidden" });
      }
      const msgId = uuidv4();
      await db.query(
        `INSERT INTO anon_messages (id, group_id, body) VALUES (?, ?, ?)`,
        [msgId, id, text]
      );
      return res.status(201).json({ id: msgId });
    } catch (err) {
      console.error("create anon message error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

export default router;
