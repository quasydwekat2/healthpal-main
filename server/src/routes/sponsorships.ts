import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

router.get("/cases", async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, patient_id, title, description, goal_amount, raised_amount, status, created_at FROM sponsorship_cases WHERE status != 'closed' ORDER BY created_at DESC`
    );
    return res.json(rows);
  } catch (err) {
    console.error("list cases error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.get("/cases/:id", param("id").isUUID(), async (req, res) => {
  const { id } = req.params;
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ errors: errors.array() });
  try {
    const [caseRows] = await db.query(
      `SELECT * FROM sponsorship_cases WHERE id = ?`,
      [id]
    );
    const [donRows] = await db.query(
      `SELECT id, donor_id, amount, note, created_at FROM donations WHERE case_id = ? ORDER BY created_at DESC`,
      [id]
    );
    const [docRows] = await db.query(
      `SELECT id, url, kind, created_at FROM transparency_docs WHERE case_id = ? ORDER BY created_at DESC`,
      [id]
    );
    return res.json({
      case: (caseRows as any[])[0] ?? null,
      donations: donRows,
      docs: docRows,
    });
  } catch (err) {
    console.error("get case error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.post(
  "/cases",
  requireAuth,
  requireRole("ngo", "admin"),
  body("title").isString().trim().isLength({ min: 3, max: 255 }),
  body("description").isString().trim(),
  body("goal_amount").isFloat({ gt: 0 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const { title, description, goal_amount } = req.body;
    const patient_id = req.user!.id;
    try {
      const id = uuidv4();
      await db.query(
        `INSERT INTO sponsorship_cases (id, patient_id, title, description, goal_amount, raised_amount, status) VALUES (?, ?, ?, ?, ?, 0, 'open')`,
        [id, patient_id, title, description, goal_amount]
      );
      return res.status(201).json({ id });
    } catch (err) {
      console.error("create case error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.delete(
  "/cases/:id",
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
        `SELECT patient_id FROM sponsorship_cases WHERE id = ? LIMIT 1`,
        [id]
      );
      const c = (rows as any[])[0];
      if (!c) return res.status(404).json({ error: "Not found" });
      if (c.patient_id !== user.id && user.role !== "admin")
        return res.status(403).json({ error: "Forbidden" });
      await db.query(`DELETE FROM sponsorship_cases WHERE id = ?`, [id]);
      return res.json({ ok: true });
    } catch (err) {
      console.error("delete case error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.delete(
  "/cases/:caseId/donations/:id",
  requireAuth,
  param("caseId").isUUID(),
  param("id").isUUID(),
  async (req, res) => {
    const { id } = req.params;
    const user = req.user!;
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const [rows] = await db.query(
        `SELECT donor_id FROM donations WHERE id = ? LIMIT 1`,
        [id]
      );
      const d = (rows as any[])[0];
      if (!d) return res.status(404).json({ error: "Not found" });
      if (d.donor_id !== user.id && user.role !== "admin")
        return res.status(403).json({ error: "Forbidden" });
      await db.query(`DELETE FROM donations WHERE id = ?`, [id]);
      return res.json({ ok: true });
    } catch (err) {
      console.error("delete donation error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);
router.post(
  "/cases/:id/donations",
  requireAuth,
  body("amount").isFloat({ gt: 0 }),
  body("note").optional().isString().trim().isLength({ max: 255 }),
  param("id").isUUID(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const donor_id = req.user?.id ?? null;
    const { id } = req.params;
    const { amount, note } = req.body as { amount: number; note?: string };
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const donationId = uuidv4();
      await conn.query(
        `INSERT INTO donations (id, case_id, donor_id, amount, note) VALUES (?, ?, ?, ?, ?)`,
        [donationId, id, donor_id, amount, note ?? null]
      );
      await conn.query(
        `UPDATE sponsorship_cases SET raised_amount = raised_amount + ? , status = IF(raised_amount + ? >= goal_amount, 'funded', status) WHERE id = ?`,
        [amount, amount, id]
      );
      await conn.commit();
      return res.status(201).json({ id: donationId });
    } catch (err) {
      await conn.rollback();
      console.error("donate error", err);
      return res.status(500).json({ error: "Internal error" });
    } finally {
      conn.release();
    }
  }
);

router.post(
  "/cases/:id/docs",
  requireAuth,
  requireRole("admin", "ngo"),
  param("id").isUUID(),
  body("url").isURL().trim(),
  body("kind").isIn(["invoice", "receipt", "report"]),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { id } = req.params;
    const { url, kind } = req.body as {
      url: string;
      kind: "invoice" | "receipt" | "report";
    };
    try {
      const docId = uuidv4();
      await db.query(
        `INSERT INTO transparency_docs (id, case_id, url, kind) VALUES (?, ?, ?, ?)`,
        [docId, id, url, kind]
      );
      return res.status(201).json({ id: docId });
    } catch (err) {
      console.error("add doc error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

export default router;
