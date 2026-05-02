import React, { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { useAuth } from "../state/AuthContext";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import Textarea from "../components/Textarea";
import Container from "../components/Container";
import Alert from "../components/Alert";

export default function MentalPage() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [groupForm, setGroupForm] = useState({
    topic: "",
    description: "",
    is_moderated: true,
  });
  const [msgBody, setMsgBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const groupsRef = useRef<HTMLDivElement | null>(null);
  const [memberOf, setMemberOf] = useState<Set<string>>(new Set());

  const loadGroups = async () => {
    try {
      setError(null);
      const rows = await api.get<any[]>(`/mental/groups`);
      setGroups(rows as any[]);
    } catch (e: any) {
      setError(e?.message || "Failed to load groups");
    }
  };
  const loadMemberships = async () => {
    try {
      const rows = await api.get<any[]>(`/mental/groups/memberships`);
      const set = new Set<string>((rows as any[]).map((r: any) => r.group_id));
      setMemberOf(set);
    } catch (e: any) {
      setError(e?.message || "Failed to load memberships");
    }
  };
  useEffect(() => {
    loadGroups();
    loadMemberships();
  }, []);

  const createGroup = async () => {
    try {
      setError(null);
      await api.post(`/mental/groups`, groupForm);
      setGroupForm({ topic: "", description: "", is_moderated: true });
      await loadGroups();
    } catch (e: any) {
      setError(e?.message || "Failed to create group");
    }
  };

  const join = async (id: string) => {
    try {
      setError(null);
      await api.post(`/mental/groups/${id}/join`);
      setMemberOf((prev) => {
        const s = new Set(prev);
        s.add(id);
        return s;
      });
    } catch (e: any) {
      setError(e?.message || "Failed to join group");
    }
  };

  const open = async (id: string) => {
    setSelected(id);
    try {
      setError(null);
      const rows = await api.get<any[]>(`/mental/groups/${id}/messages`);
      setMessages(rows as any[]);
    } catch (e: any) {
      setError(e?.message || "Failed to load messages");
    }
  };

  const send = async () => {
    if (!selected) return;
    try {
      setError(null);
      await api.post(`/mental/groups/${selected}/messages`, { body: msgBody });
      setMsgBody("");
      await open(selected);
    } catch (e: any) {
      setError(e?.message || "Failed to send message");
    }
  };

  return (
    <Container>
      {error && (
        <Alert variant="error" style={{ marginBottom: 12 }}>
          {error}
        </Alert>
      )}
      <div style={{ display: "flex", gap: 16 }}>
      <div style={{ width: 360 }}>
        <Card header="Support Groups">
          {["admin", "ngo"].includes(user?.role || "") && (
            <div style={{ display: "grid", gap: 12, marginBottom: 12 }}>
              <Input
                placeholder="Topic"
                value={groupForm.topic}
                onChange={(e) =>
                  setGroupForm({ ...groupForm, topic: e.target.value })
                }
              />
              <Input
                placeholder="Description"
                value={groupForm.description}
                onChange={(e) =>
                  setGroupForm({ ...groupForm, description: e.target.value })
                }
              />
              <label>
                <input
                  type="checkbox"
                  checked={groupForm.is_moderated}
                  onChange={(e) =>
                    setGroupForm({
                      ...groupForm,
                      is_moderated: e.target.checked,
                    })
                  }
                />{" "}
                Moderated
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Button onClick={createGroup}>Create</Button>
                <span style={{ fontSize: 12, color: "#6b7280" }}>
                  Who can perform: admin, ngo
                </span>
              </div>
            </div>
          )}
          <div ref={groupsRef} />
          <div style={{ display: "grid", gap: 12 }}>
            {groups.length === 0 ? (
              <div style={{ color: "#6b7280" }}>No groups yet.</div>
            ) : null}
            {groups.map((g) => (
              <Card key={g.id}>
                <div style={{ display: "grid", gap: 6 }}>
                  <div style={{ fontWeight: 700 }}>{g.topic}</div>
                  {g.description ? (
                    <div style={{ color: "#4b5563", fontSize: 14 }}>{g.description}</div>
                  ) : null}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    {!memberOf.has(g.id) ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Button variant="secondary" onClick={() => join(g.id)}>
                          Join
                        </Button>
                        <span style={{ fontSize: 12, color: "#6b7280" }}>
                          Who can perform: any user
                        </span>
                      </div>
                    ) : (
                      <span style={{ fontSize: 12, background: "#ecfeff", color: "#155e75", borderRadius: 999, padding: "2px 8px" }}>
                        Joined
                      </span>
                    )}
                    <Button variant="ghost" onClick={() => open(g.id)}>
                      Open
                    </Button>
                    {g.is_moderated ? (
                      <span style={{ fontSize: 12, background: "#eef2ff", color: "#3730a3", borderRadius: 999, padding: "2px 8px", marginLeft: "auto" }}>
                        Moderated
                      </span>
                    ) : null}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </Card>
      </div>
      <div style={{ flex: 1 }}>
        <Card header="Anonymous Therapy Chat">
          <div style={{ display: "grid", gap: 12, marginBottom: 12 }}>
            <Textarea
              placeholder={selected ? "Write a supportive message..." : "Select a group to start messaging"}
              value={msgBody}
              onChange={(e) => setMsgBody((e.target as HTMLTextAreaElement).value)}
            />
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Button disabled={!selected || !msgBody.trim()} onClick={send}>Send</Button>
              <span style={{ fontSize: 12, color: "#6b7280" }}>
                Who can perform: members, admin
              </span>
            </div>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            {messages.map((m: any) => (
              <div key={m.id} style={{ display: "flex", justifyContent: "flex-start" }}>
                <div style={{ maxWidth: "80%", background: "#f3f4f6", color: "#111827", padding: "8px 12px", borderRadius: 12, borderTopRightRadius: 4 }}>
                  <div>{m.body}</div>
                  <div style={{ fontSize: 11, opacity: 0.7, marginTop: 6, textAlign: "right" }}>
                    {m.created_at ? new Date(m.created_at).toLocaleString() : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      </div>
    </Container>
  );
}
