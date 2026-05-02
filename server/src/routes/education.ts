import { Router } from "express";
import { body, query, param, validationResult } from "express-validator";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

router.get(
  "/guides",
  query("language").optional().isString().trim().isLength({ min: 2, max: 10 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const { language } = req.query as { language?: string };
    try {
      const [rows] = await db.query(
        `SELECT id, title, language, content, created_at, created_by FROM education_guides ${
          language ? "WHERE language = ?" : ""
        } ORDER BY created_at DESC`,
        language ? [language] : []
      );
      return res.json(rows);
    } catch (err) {
      console.error("list guides error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.post(
  "/guides",
  requireAuth,
  requireRole("admin", "ngo"),
  body("title").isString().trim().notEmpty(),
  body("content").isString().trim().notEmpty(),
  body("language").optional().isString().trim().isLength({ min: 2, max: 10 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const created_by = req.user!.id;
    const {
      title,
      content,
      language = "ar",
    } = req.body as { title: string; content: string; language?: string };
    try {
      const id = uuidv4();
      await db.query(
        `INSERT INTO education_guides (id, title, language, content, created_by) VALUES (?, ?, ?, ?, ?)`,
        [id, title, language, content, created_by]
      );
      return res.status(201).json({ id });
    } catch (err) {
      console.error("create guide error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.get("/alerts", async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, title, body, severity, created_at FROM alerts ORDER BY created_at DESC`
    );
    return res.json(rows);
  } catch (err) {
    console.error("list alerts error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.post(
  "/alerts",
  requireAuth,
  requireRole("admin"),
  body("title").isString().trim().isLength({ min: 3, max: 255 }),
  body("body").isString().trim().isLength({ min: 5 }),
  body("severity").optional().isIn(["info", "warning", "critical"]),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const {
      title,
      body: text,
      severity = "info",
    } = req.body as {
      title: string;
      body: string;
      severity?: "info" | "warning" | "critical";
    };
    try {
      const id = uuidv4();
      await db.query(
        `INSERT INTO alerts (id, title, body, severity) VALUES (?, ?, ?, ?)`,
        [id, title, text, severity]
      );
      return res.status(201).json({ id });
    } catch (err) {
      console.error("create alert error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

export default router;
router.delete(
  "/guides/:id",
  requireAuth,
  param("id").isUUID(),
  async (req, res) => {
    const { id } = req.params;
    const user = req.user!;
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const [rows] = await db.query(
        `SELECT created_by FROM education_guides WHERE id = ? LIMIT 1`,
        [id]
      );
      const g = (rows as any[])[0];
      if (!g) return res.status(404).json({ error: "Not found" });
      if (g.created_by !== user.id && user.role !== "admin")
        return res.status(403).json({ error: "Forbidden" });
      await db.query(`DELETE FROM education_guides WHERE id = ?`, [id]);
      return res.json({ ok: true });
    } catch (err) {
      console.error("delete guide error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.delete(
  "/alerts/:id",
  requireAuth,
  requireRole("admin"),
  param("id").isUUID(),
  async (req, res) => {
    const { id } = req.params;
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      await db.query(`DELETE FROM alerts WHERE id = ?`, [id]);
      return res.json({ ok: true });
    } catch (err) {
      console.error("delete alert error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);
