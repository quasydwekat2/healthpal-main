import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { v4 as uuidv4 } from "uuid";
import { db } from "../config/db";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.post(
  "/send",
  requireAuth,
  body("receiver_id").isUUID(),
  body("body").isString().trim().isLength({ min: 1, max: 2000 }),
  body("conversation_id").optional().isUUID(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });

    const senderId = req.user!.id;
    const {
      receiver_id,
      body: text,
      conversation_id,
    } = req.body as {
      receiver_id: string;
      body: string;
      conversation_id?: string;
    };
    let convId = conversation_id || uuidv4();
    if (conversation_id) {
      try {
        const [rows] = await db.query(
          `SELECT sender_id, receiver_id FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 1`,
          [conversation_id]
        );
        const arr = rows as Array<{ sender_id: string; receiver_id: string }>;
        const last = arr[0];
        if (last) {
          let existingPeer: string | null = null;
          if (last.sender_id === senderId) existingPeer = last.receiver_id;
          else if (last.receiver_id === senderId) existingPeer = last.sender_id;
          if (!existingPeer || existingPeer !== receiver_id) {
            convId = uuidv4();
          }
        }
      } catch (e) {
        // fallback to new conversation on any lookup error
        convId = uuidv4();
      }
    }
    try {
      const id = uuidv4();
      await db.query(
        `INSERT INTO messages (id, conversation_id, sender_id, receiver_id, body) VALUES (?, ?, ?, ?, ?)`,
        [id, convId, senderId, receiver_id, text]
      );
      return res.status(201).json({ id, conversation_id: convId });
    } catch (err) {
      console.error("send message error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

router.get("/conversations", requireAuth, async (req, res) => {
  const userId = req.user!.id;
  try {
    const [rows] = await db.query(
      `SELECT m.conversation_id,
              CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END AS peer_id,
              m.body AS last_body,
              m.created_at AS last_at
       FROM messages m
       INNER JOIN (
         SELECT conversation_id, MAX(created_at) AS max_created
         FROM messages
         WHERE sender_id = ? OR receiver_id = ?
         GROUP BY conversation_id
       ) t ON t.conversation_id = m.conversation_id AND t.max_created = m.created_at
       WHERE m.sender_id = ? OR m.receiver_id = ?
       ORDER BY last_at DESC`,
      [userId, userId, userId, userId, userId]
    );
    return res.json(rows);
  } catch (err) {
    console.error("list conversations error", err);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.get(
  "/:conversation_id",
  requireAuth,
  param("conversation_id").isUUID(),
  async (req, res) => {
    const userId = req.user!.id;
    const { conversation_id } = req.params;
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const [checkRows] = await db.query(
        `SELECT 1 FROM messages WHERE conversation_id = ? AND (sender_id = ? OR receiver_id = ?) LIMIT 1`,
        [conversation_id, userId, userId]
      );
      const arr = checkRows as any[];
      if (!arr[0]) return res.status(403).json({ error: "Forbidden" });

      const [rows] = await db.query(
        `SELECT id, sender_id, receiver_id, body, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC`,
        [conversation_id]
      );
      return res.json(rows);
    } catch (err) {
      console.error("get messages error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);

export default router;
router.delete(
  "/:id",
  requireAuth,
  param("id").isUUID(),
  async (req, res) => {
    const { id } = req.params;
    const userId = req.user!.id;
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ errors: errors.array() });
    try {
      const [rows] = await db.query(
        `SELECT sender_id FROM messages WHERE id = ? LIMIT 1`,
        [id]
      );
      const msg = (rows as any[])[0];
      if (!msg) return res.status(404).json({ error: "Not found" });
      if (msg.sender_id !== userId && req.user!.role !== "admin")
        return res.status(403).json({ error: "Forbidden" });
      await db.query(`DELETE FROM messages WHERE id = ?`, [id]);
      return res.json({ ok: true });
    } catch (err) {
      console.error("delete message error", err);
      return res.status(500).json({ error: "Internal error" });
    }
  }
);
