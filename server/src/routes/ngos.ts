import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

router.get("/partners", async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, contact, website, verified, created_at FROM ngo_partners ORDER BY created_at DESC`
    );
    return res.json(rows);
  } catch (err) {
    console.error("list partners error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.post(
  "/partners",
  requireAuth,
  requireRole("admin"),
  body("name").isString().trim().isLength({ min: 3, max: 255 }),
  body("contact").optional().isString().trim().isLength({ max: 255 }),
  body("website").optional().isURL().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { name, contact, website } = req.body as {
      name: string;
      contact?: string;
      website?: string;
    };
    try {
      const id = uuidv4();
      await db.query(
        `INSERT INTO ngo_partners (id, name, contact, website, verified) VALUES (?, ?, ?, ?, 0)`,
        [id, name, contact ?? null, website ?? null]
      );
      return res.status(201).json({ id });
    } catch (err) {
      console.error("create partner error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.patch(
  "/partners/:id/verify",
  requireAuth,
  requireRole("admin"),
  param("id").isUUID(),
  body("verified").isBoolean().toBoolean(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const { id } = req.params;
    const { verified } = req.body as { verified: boolean };
    try {
      await db.query(`UPDATE ngo_partners SET verified = ? WHERE id = ?`, [
        verified ? 1 : 0,
        id,
      ]);
      return res.json({ ok: true });
    } catch (err) {
      console.error("verify partner error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.get("/missions", async (_req, res) => {
  try {
    const [rows] =
      await db.query(`SELECT m.id, m.ngo_id, n.name as ngo_name, m.title, m.description, m.location, m.starts_at, m.ends_at, m.created_at
      FROM missions m JOIN ngo_partners n ON n.id = m.ngo_id
      ORDER BY (m.starts_at IS NULL), m.starts_at DESC, m.created_at DESC`);
    return res.json(rows);
  } catch (err) {
    console.error("list missions error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.post(
  "/missions",
  requireAuth,
  requireRole("ngo", "admin"),
  body("title").isString().trim().isLength({ min: 3, max: 255 }),
  body("description").optional().isString().trim().isLength({ max: 2000 }),
  body("location").optional().isString().trim().isLength({ max: 255 }),
  body("starts_at").optional().isISO8601(),
  body("ends_at").optional().isISO8601(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    const user = req.user!;
    const { title, description, location, starts_at, ends_at } =
      req.body as {
        title: string;
        description?: string;
        location?: string;
        starts_at?: string;
        ends_at?: string;
      };
    const startDate = starts_at ? new Date(starts_at) : null;
    const endDate = ends_at ? new Date(ends_at) : null;
    if (startDate && endDate) {
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return res.status(400).json({ error: "Invalid date values" });
      }
      if (endDate.getTime() <= startDate.getTime()) {
        return res
          .status(400)
          .json({ error: "ends_at must be after starts_at" });
      }
    }
    try {
      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();
        const missionId = uuidv4();
        const partnerId = uuidv4();

        const [userRows] = await conn.query(
          `SELECT email FROM users WHERE id = ? LIMIT 1`,
          [user.id]
        );
        const email = (userRows as any[])[0]?.email || null;
        const partnerName = email ? `Mission by ${email}` : `Mission by ${user.id}`;

        await conn.query(
          `INSERT INTO ngo_partners (id, name, contact, website, verified) VALUES (?, ?, ?, ?, 0)`,
          [partnerId, partnerName, null, null]
        );

        const toMysql = (iso?: string) => {
          if (!iso) return null;
          const d = new Date(iso);
          if (isNaN(d.getTime())) return null;
          return d.toISOString().slice(0, 19).replace("T", " ");
        };

        const startsMysql = toMysql(starts_at);
        const endsMysql = toMysql(ends_at);

        await conn.query(
          `INSERT INTO missions (id, ngo_id, title, description, location, starts_at, ends_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            missionId,
            partnerId,
            title,
            description ?? null,
            location ?? null,
            startsMysql,
            endsMysql,
          ]
        );

        await conn.commit();
        return res.status(201).json({ id: missionId });
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    } catch (err) {
      console.error("create mission error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

export default router;
