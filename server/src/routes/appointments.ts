import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/db";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

router.post(
  "/",
  requireAuth,
  requireRole("patient"),
  body("doctor_id").isUUID(),
  body("scheduled_at").isISO8601(),
  body("mode").isIn(["video", "audio", "text"]).optional(),
  body("notes").optional().isString().trim().isLength({ max: 2000 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const patientId = req.user!.id;
    const { doctor_id, scheduled_at, mode = "text", notes } = req.body;
    const d = new Date(scheduled_at);
    const mysqlScheduled = isNaN(d.getTime())
      ? null
      : d.toISOString().slice(0, 19).replace("T", " ");
    try {
      const id = uuidv4();
      await db.query(
        `INSERT INTO appointments (id, patient_id, doctor_id, mode, scheduled_at, status, notes)
         VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
        [id, patientId, doctor_id, mode, mysqlScheduled, notes ?? null]
      );
      return res.status(201).json({ id });
    } catch (err) {
      console.error("create appointment error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.patch(
  "/:id/notes",
  requireAuth,
  param("id").isUUID(),
  body("notes").isString().trim().isLength({ max: 2000 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { id } = req.params;
    const { notes } = req.body as { notes: string };
    const user = req.user!;

    try {
      const [rows] = await db.query(
        "SELECT doctor_id FROM appointments WHERE id = ? LIMIT 1",
        [id]
      );
      const arr = rows as Array<{ doctor_id: string }>;
      const appt = arr[0];
      if (!appt) return res.status(404).json({ error: "Not found" });

      if (user.role === "doctor" && appt.doctor_id === user.id) {
        await db.query("UPDATE appointments SET notes = ? WHERE id = ?", [
          notes || null,
          id,
        ]);
        return res.json({ ok: true });
      }

      if (user.role === "admin") {
        await db.query("UPDATE appointments SET notes = ? WHERE id = ?", [
          notes || null,
          id,
        ]);
        return res.json({ ok: true });
      }

      return res.status(403).json({ error: "Forbidden" });
    } catch (err) {
      console.error("update notes error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.get("/", requireAuth, async (req, res) => {
  const user = req.user!;
  try {
    if (user.role === "admin") {
      const [rows] = await db.query(
        "SELECT * FROM appointments ORDER BY scheduled_at DESC"
      );
      return res.json(rows);
    }
    if (user.role === "doctor") {
      const [rows] = await db.query(
        "SELECT * FROM appointments WHERE doctor_id = ? ORDER BY scheduled_at DESC",
        [user.id]
      );
      return res.json(rows);
    }
    const [rows] = await db.query(
      "SELECT * FROM appointments WHERE patient_id = ? ORDER BY scheduled_at DESC",
      [user.id]
    );
    return res.json(rows);
  } catch (err) {
    console.error("list appointments error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.patch(
  "/:id/status",
  requireAuth,
  param("id").isUUID(),
  body("status").isIn(["pending", "confirmed", "completed", "cancelled", "postponed"]),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const { id } = req.params;
    const { status } = req.body as {
      status: "pending" | "confirmed" | "completed" | "cancelled" | "postponed";
    };
    const user = req.user!;

    try {
      const [rows] = await db.query(
        "SELECT patient_id, doctor_id FROM appointments WHERE id = ? LIMIT 1",
        [id]
      );
      const arr = rows as Array<{ patient_id: string; doctor_id: string }>;
      const appt = arr[0];
      if (!appt) return res.status(404).json({ error: "Not found" });

      if (user.role === "doctor" && appt.doctor_id === user.id) {
        if (status === "confirmed" || status === "completed" || status === "postponed") {
          await db.query("UPDATE appointments SET status = ? WHERE id = ?", [
            status,
            id,
          ]);
          return res.json({ ok: true });
        }
        return res.status(400).json({ error: "Invalid transition" });
      }

      if (user.role === "patient" && appt.patient_id === user.id) {
        if (status === "cancelled") {
          await db.query("DELETE FROM appointments WHERE id = ?", [id]);
          return res.json({ ok: true });
        }
        return res.status(400).json({ error: "Invalid transition" });
      }

      if (user.role === "admin") {
        if (status === "cancelled") {
          await db.query("DELETE FROM appointments WHERE id = ?", [id]);
          return res.json({ ok: true });
        }
        await db.query("UPDATE appointments SET status = ? WHERE id = ?", [
          status,
          id,
        ]);
        return res.json({ ok: true });
      }

      return res.status(403).json({ error: "Forbidden" });
    } catch (err) {
      console.error("update status error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

export default router;
