import React, { useEffect, useState } from "react";
import { api } from "../api";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import Select from "../components/Select";
import { useAuth } from "../state/AuthContext";

export default function MessagesPage() {
  const { user } = useAuth();
  const [convs, setConvs] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [form, setForm] = useState({
    receiver_id: "",
    body: "",
    conversation_id: "",
  });

  const loadConvs = async () => {
    const rows = await api.get<any[]>("/messages/conversations");
    setConvs(rows as any[]);
  };
  const loadMessages = async (cid: string) => {
    const rows = await api.get<any[]>(`/messages/${cid}`);
    setMessages(rows as any[]);
    return rows as any[];
  };
  useEffect(() => {
    loadConvs();
    api.get<any[]>("/users").then((rows) => setUsers(rows as any[]));
  }, []);

  const open = async (cid: string) => {
    setSelected(cid);
    const rows = await loadMessages(cid);
    let peer = "";
    if (rows && rows.length > 0) {
      const m = rows[rows.length - 1];
      peer = m.sender_id === user?.id ? m.receiver_id : m.sender_id;
    }
    setForm((f) => ({ ...f, conversation_id: cid, receiver_id: peer }));
  };
  const send = async () => {
    const payload: any = { receiver_id: form.receiver_id, body: form.body };
    if (form.conversation_id) payload.conversation_id = form.conversation_id;
    const r = await api.post<{ id: string; conversation_id: string }>(
      `/messages/send`,
      payload
    );
    setForm((f) => ({ ...f, conversation_id: r.conversation_id, body: "" }));
    setSelected(r.conversation_id);
    await loadMessages(r.conversation_id);
    await loadConvs();
  };

  const removeMessage = async (id: string) => {
    if (!confirm("Delete this message?")) return;
    await api.delete(`/messages/${id}`);
    if (selected) await loadMessages(selected);
    await loadConvs();
  };

  return (
    <div style={{ display: "flex", gap: 16 }}>
      <div style={{ width: 300 }}>
        <Card header="Conversations">
          {convs.length === 0 ? (
            <div style={{ color: "#6b7280" }}>No conversations yet.</div>
          ) : null}
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
            {convs.map((c: any) => {
              const peer = users.find((u) => u.id === c.peer_id);
              const name = peer?.full_name || peer?.email || c.peer_id;
              return (
                <li key={c.conversation_id}>
                  <Button
                    variant="ghost"
                    onClick={() => open(c.conversation_id)}
                    style={{
                      width: "100%",
                      justifyContent: "space-between",
                      background: selected === c.conversation_id ? "#f3f4f6" : undefined,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{name}</span>
                    <span style={{ color: "#6b7280", fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 160 }}>
                      {c.last_body}
                    </span>
                    <span style={{ color: "#9ca3af", fontSize: 11 }}>
                      {c.last_at ? new Date(c.last_at).toLocaleDateString() : ""}
                    </span>
                  </Button>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
      <div style={{ flex: 1 }}>
        <Card header="Messages">
          <div style={{ display: "grid", gap: 12, marginBottom: 12 }}>
            <Select
              value={form.receiver_id}
              onChange={(e) =>
                setForm({ ...form, receiver_id: e.target.value })
              }
            >
              <option value="">Select Receiver</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name || u.email}
                </option>
              ))}
            </Select>
            <Input
              placeholder="Message"
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
            <Button onClick={send}>Send</Button>
          </div>
          <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 8 }}>Who can perform: any user</div>
          <div style={{ display: "grid", gap: 10 }}>
            {messages.map((m: any) => {
              const mine = m.sender_id === user?.id;
              const label = mine
                ? "You"
                : (users.find((u) => u.id === m.sender_id)?.full_name ||
                   users.find((u) => u.id === m.sender_id)?.email ||
                   m.sender_id);
              return (
                <div
                  key={m.id}
                  style={{ display: "flex", flexDirection: "column", alignItems: mine ? "flex-end" : "flex-start", gap: 4 }}
                >
                  <div
                    style={{
                      maxWidth: "75%",
                      background: mine ? "#3b82f6" : "#f3f4f6",
                      color: mine ? "#fff" : "#111827",
                      padding: "8px 12px",
                      borderRadius: 12,
                      borderTopLeftRadius: mine ? 12 : 4,
                      borderTopRightRadius: mine ? 4 : 12,
                    }}
                  >
                    <div style={{ fontSize: 12, opacity: 0.9, marginBottom: 4 }}>{label}</div>
                    <div>{m.body}</div>
                    <div style={{ fontSize: 11, opacity: 0.8, marginTop: 6, textAlign: "right" }}>
                      {m.created_at ? new Date(m.created_at).toLocaleString() : ""}
                    </div>
                  </div>
                  {(mine || user?.role === "admin") && (
                    <Button variant="danger" onClick={() => removeMessage(m.id)} style={{ padding: "4px 8px", fontSize: 12 }}>
                      Delete
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
