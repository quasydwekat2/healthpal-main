import { Router } from "express";
import { body, param, query, validationResult } from "express-validator";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

router.get(
  "/items",
  query("kind").optional().isIn(["medicine", "equipment"]),
  query("available").optional().isBoolean().toBoolean(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const { kind, available } = req.query as {
      kind?: "medicine" | "equipment";
      available?: string;
    };
    try {
      const where: string[] = [];
      const params: any[] = [];
      if (kind) {
        where.push("kind = ?");
        params.push(kind);
      }
      if (available !== undefined) {
        where.push("available = ?");
        params.push(available === "true");
      }
      const sql = `SELECT * FROM inventory_items ${
        where.length ? "WHERE " + where.join(" AND ") : ""
      } ORDER BY created_at DESC`;
      const [rows] = await db.query(sql, params);
      return res.json(rows);
    } catch (err) {
      console.error("list items error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.delete(
  "/items/:id",
  requireAuth,
  param("id").isUUID(),
  async (req, res) => {
    const { id } = req.params;
    const user = req.user!;
    try {
      const [rows] = await db.query(
        `SELECT owner_id FROM inventory_items WHERE id = ? LIMIT 1`,
        [id]
      );
      const item = (rows as any[])[0];
      if (!item) return res.status(404).json({ error: "Not found" });
      if (item.owner_id !== user.id && user.role !== "admin") {
        return res.status(403).json({ error: "Forbidden" });
      }
      await db.query(`DELETE FROM inventory_items WHERE id = ?`, [id]);
      return res.json({ ok: true });
    } catch (err) {
      console.error("delete item error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.post(
  "/items",
  requireAuth,
  requireRole("donor", "ngo", "admin"),
  body("kind").isIn(["medicine", "equipment"]),
  body("name").isString().trim().isLength({ min: 2, max: 255 }),
  body("details").optional().isString().trim().isLength({ max: 2000 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const owner_id = req.user!.id;
    const { kind, name, details } = req.body as {
      kind: "medicine" | "equipment";
      name: string;
      details?: string;
    };
    try {
      const id = uuidv4();
      await db.query(
        `INSERT INTO inventory_items (id, owner_id, kind, name, details, available) VALUES (?, ?, ?, ?, ?, 1)`,
        [id, owner_id, kind, name, details ?? null]
      );
      return res.status(201).json({ id });
    } catch (err) {
      console.error("create item error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.patch(
  "/items/:id",
  requireAuth,
  param("id").isUUID(),
  body("available").optional().isBoolean().toBoolean(),
  body("details").optional().isString().trim().isLength({ max: 2000 }),
  body("name").optional().isString().trim().isLength({ max: 255 }),
  async (req, res) => {
    const { id } = req.params;
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const { available, details, name } = req.body ?? {};
    const user = req.user!;
    try {
      const [rows] = await db.query(
        `SELECT owner_id FROM inventory_items WHERE id = ? LIMIT 1`,
        [id]
      );
      const item = (rows as any[])[0];
      if (!item) return res.status(404).json({ error: "Not found" });
      if (item.owner_id !== user.id && user.role !== "admin") {
        return res.status(403).json({ error: "Forbidden" });
      }
      await db.query(
        `UPDATE inventory_items SET available = COALESCE(?, available), details = COALESCE(?, details), name = COALESCE(?, name) WHERE id = ?`,
        [available ?? null, details ?? null, name ?? null, id]
      );
      return res.json({ ok: true });
    } catch (err) {
      console.error("update item error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.get("/med/requests", requireAuth, async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT * FROM med_requests ORDER BY created_at DESC`
    );
    return res.json(rows);
  } catch (err) {
    console.error("list med requests error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.post(
  "/med/requests",
  requireAuth,
  requireRole("patient", "doctor"),
  body("item_name").isString().isLength({ min: 2 }),
  body("quantity").isInt({ gt: 0 }).toInt(),
  body("urgency").optional().isIn(["low", "medium", "high"]),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const requester_id = req.user!.id;
    const {
      item_name,
      quantity,
      urgency = "medium",
    } = req.body as {
      item_name: string;
      quantity: number;
      urgency?: "low" | "medium" | "high";
    };
    try {
      const id = uuidv4();
      await db.query(
        `INSERT INTO med_requests (id, requester_id, item_name, quantity, urgency, status) VALUES (?, ?, ?, ?, ?, 'open')`,
        [id, requester_id, item_name, quantity, urgency]
      );
      return res.status(201).json({ id });
    } catch (err) {
      console.error("create med request error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.patch(
  "/med/requests/:id/status",
  requireAuth,
  requireRole("admin", "ngo", "doctor"),
  body("status").isIn(["open", "matched", "fulfilled", "cancelled"]),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const { id } = req.params;
    const { status } = req.body as {
      status: "open" | "matched" | "fulfilled" | "cancelled";
    };
    try {
      await db.query(`UPDATE med_requests SET status = ? WHERE id = ?`, [
        status,
        id,
      ]);
      return res.json({ ok: true });
    } catch (err) {
      console.error("update med request status error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

export default router;
