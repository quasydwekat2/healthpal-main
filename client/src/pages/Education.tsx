import React, { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../state/AuthContext";
import Card from "../components/Card";
import Input from "../components/Input";
import Select from "../components/Select";
import Button from "../components/Button";
import Textarea from "../components/Textarea";
import Container from "../components/Container";
import Alert from "../components/Alert";

export default function EducationPage() {
  const { user } = useAuth();
  const [guides, setGuides] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [guideForm, setGuideForm] = useState({
    title: "",
    content: "",
    language: "ar",
  });
  const [alertForm, setAlertForm] = useState({
    title: "",
    body: "",
    severity: "info",
  });
  const [error, setError] = useState<string | null>(null);
  const [langFilter, setLangFilter] = useState<string>("");

  const load = async () => {
    try {
      setError(null);
      const guidePath = langFilter
        ? `/education/guides?language=${encodeURIComponent(langFilter)}`
        : `/education/guides`;
      const gs = await api.get<any[]>(guidePath);
      setGuides(gs as any[]);
      const as = await api.get<any[]>(`/education/alerts`);
      setAlerts(as as any[]);
    } catch (e: any) {
      setError(e?.message || "Failed to load education data");
    }
  };

  const removeGuide = async (id: string) => {
    if (!confirm("Delete this guide?")) return;
    await api.delete(`/education/guides/${id}`);
    await load();
  };
  const removeAlert = async (id: string) => {
    if (!confirm("Delete this alert?")) return;
    await api.delete(`/education/alerts/${id}`);
    await load();
  };
  useEffect(() => {
    load();
  }, [langFilter]);

  const createGuide = async () => {
    try {
      setError(null);
      await api.post(`/education/guides`, guideForm);
      setGuideForm({ title: "", content: "", language: "ar" });
      await load();
    } catch (e: any) {
      setError(e?.message || "Failed to create guide");
    }
  };
  const createAlert = async () => {
    try {
      setError(null);
      await api.post(`/education/alerts`, alertForm);
      setAlertForm({ title: "", body: "", severity: "info" });
      await load();
    } catch (e: any) {
      setError(e?.message || "Failed to create alert");
    }
  };

  return (
    <Container>
      {error && (
        <Alert variant="error" style={{ marginBottom: 12 }}>
          {error}
        </Alert>
      )}
      <Card header="Guides" style={{ marginBottom: 16 }}>
        <div style={{ display: "grid", gap: 12, marginBottom: 12 }}>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Filter by Language</div>
            <Select value={langFilter} onChange={(e) => setLangFilter(e.target.value)}>
              <option value="">All</option>
              <option value="ar">Arabic</option>
              <option value="en">English</option>
            </Select>
          </div>
        </div>
        
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 12,
          }}
        >
          {guides.map((g: any) => (
            <Card key={g.id}>
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ fontWeight: 700 }}>{g.title}</div>
                  <span style={{ fontSize: 12, background: "#eef2ff", color: "#3730a3", borderRadius: 999, padding: "2px 8px" }}>
                    {g.language}
                  </span>
                </div>
                {g.content ? (
                  <div style={{ color: "#4b5563", fontSize: 14 }}>
                    {String(g.content).slice(0, 160)}{String(g.content).length > 160 ? "…" : ""}
                  </div>
                ) : null}
                <div style={{ fontSize: 12, color: "#6b7280" }}>
                  {g.created_at ? new Date(g.created_at).toLocaleString() : ""}
                </div>
                {(user?.role === "admin" || g.created_by === user?.id) ? (
                  <div>
                    <Button variant="ghost" onClick={() => removeGuide(g.id)}>Delete</Button>
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      </Card>
      {["admin", "ngo"].includes(user?.role || "") && (
        <Card header="Create Guide" style={{ marginBottom: 16 }}>
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gap: 6 }}>
              <div>Title</div>
              <Input
                placeholder="Title"
                value={guideForm.title}
                onChange={(e) =>
                  setGuideForm({ ...guideForm, title: e.target.value })
                }
              />
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              <div>Language</div>
              <Select
                value={guideForm.language}
                onChange={(e) =>
                  setGuideForm({ ...guideForm, language: e.target.value })
                }
              >
                <option value="ar">Arabic</option>
                <option value="en">English</option>
              </Select>
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              <div>Content</div>
              <Textarea
                placeholder="Content"
                value={guideForm.content}
                onChange={(e) =>
                  setGuideForm({ ...guideForm, content: (e.target as HTMLTextAreaElement).value })
                }
              />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Button onClick={createGuide}>Create Guide</Button>
              <span style={{ fontSize: 12, color: "#6b7280" }}>Who can perform: admin, ngo</span>
            </div>
          </div>
        </Card>
      )}
      <Card header="Public Alerts">
        {user?.role === "admin" && (
          <div style={{ display: "grid", gap: 12, marginBottom: 12 }}>
            <div style={{ display: "grid", gap: 6 }}>
              <div>Title</div>
              <Input
                placeholder="Title"
                value={alertForm.title}
                onChange={(e) =>
                  setAlertForm({ ...alertForm, title: e.target.value })
                }
              />
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              <div>Severity</div>
              <Select
                value={alertForm.severity}
                onChange={(e) =>
                  setAlertForm({ ...alertForm, severity: e.target.value })
                }
              >
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
              </Select>
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              <div>Body</div>
              <Input
                placeholder="Body"
                value={alertForm.body}
                onChange={(e) =>
                  setAlertForm({ ...alertForm, body: e.target.value })
                }
              />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Button onClick={createAlert}>Create Alert</Button>
              <span style={{ fontSize: 12, color: "#6b7280" }}>Who can perform: admin</span>
            </div>
          </div>
        )}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: 12,
          }}
        >
          {alerts.map((a: any) => (
            <Card key={a.id}>
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ fontWeight: 700 }}>{a.title}</div>
                  <span
                    style={{
                      fontSize: 12,
                      background:
                        a.severity === "critical"
                          ? "#fee2e2"
                          : a.severity === "warning"
                          ? "#fef3c7"
                          : "#e0f2fe",
                      color:
                        a.severity === "critical"
                          ? "#991b1b"
                          : a.severity === "warning"
                          ? "#92400e"
                          : "#075985",
                      borderRadius: 999,
                      padding: "2px 8px",
                      textTransform: "capitalize",
                    }}
                  >
                    {a.severity}
                  </span>
                </div>
                {a.body ? (
                  <div style={{ color: "#374151" }}>{a.body}</div>
                ) : null}
                <div style={{ fontSize: 12, color: "#6b7280" }}>
                  {a.created_at ? new Date(a.created_at).toLocaleString() : ""}
                </div>
                {user?.role === "admin" ? (
                  <div>
                    <Button variant="ghost" onClick={() => removeAlert(a.id)}>Delete</Button>
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      </Card>
    </Container>
  );
}
