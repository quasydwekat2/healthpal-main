import React, { useEffect, useState } from "react";
import { api } from "../api";
import Card from "../components/Card";
import Input from "../components/Input";
import Select from "../components/Select";
import Button from "../components/Button";
import Textarea from "../components/Textarea";
import { useAuth } from "../state/AuthContext";
import Container from "../components/Container";

export default function AppointmentsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [form, setForm] = useState({
    doctor_id: "",
    scheduled_at: "",
    mode: "text",
    notes: "",
  });
  const [noteEdits, setNoteEdits] = useState<Record<string, string>>({});
  const [statusEdits, setStatusEdits] = useState<Record<string, string>>({});

  const load = async () => {
    const rows = await api.get<any[]>("/appointments");
    setItems(rows as any[]);
  };
  useEffect(() => {
    load();
    api.get<any[]>("/users/doctors").then((rows) => setDoctors(rows as any[]));
  }, []);

  const create = async () => {
    const iso = form.scheduled_at
      ? new Date(form.scheduled_at).toISOString()
      : "";
    await api.post("/appointments", { ...form, scheduled_at: iso });
    setForm({ doctor_id: "", scheduled_at: "", mode: "text", notes: "" });
    await load();
  };

  const saveStatus = async (id: string, status: string) => {
    await api.patch(`/appointments/${id}/status`, { status });
    await load();
  };

  const saveNotes = async (id: string) => {
    const notes = noteEdits[id] ?? "";
    await api.patch(`/appointments/${id}/notes`, { notes });
    await load();
  };

  return (
    <Container>
      <Card header="Create Appointment" style={{ marginBottom: 16 }}>
        <div style={{ display: "grid", gap: 12 }}>
          <Select
            value={form.doctor_id}
            onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
          >
            <option value="">Select Doctor</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name || d.email}
              </option>
            ))}
          </Select>
          <Input
            type="datetime-local"
            value={form.scheduled_at}
            onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
          />
          <Select
            value={form.mode}
            onChange={(e) => setForm({ ...form, mode: e.target.value })}
          >
            <option value="text">Text</option>
            <option value="audio">Audio</option>
            <option value="video">Video</option>
          </Select>
          <Textarea
            placeholder="Notes"
            value={form.notes}
            onChange={(e) =>
              setForm({ ...form, notes: (e.target as HTMLTextAreaElement).value })
            }
          />
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Button onClick={create}>Create</Button>
            <span style={{ fontSize: 12, color: "#6b7280" }}>Who can perform: patient</span>
          </div>
        </div>
      </Card>
      <Card header="My Appointments">
        {items.length === 0 ? (
          <div style={{ color: "#6b7280" }}>No appointments yet.</div>
        ) : null}
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 12 }}>
          {items.map((i) => (
            <li
              key={i.id}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 8,
                padding: 12,
                display: "grid",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ fontWeight: 600 }}>
                  {new Date(i.scheduled_at).toLocaleString()}
                </div>
                <span
                  style={{
                    fontSize: 12,
                    padding: "2px 8px",
                    borderRadius: 999,
                    color: "#fff",
                    background:
                      i.status === "confirmed"
                        ? "#10b981"
                        : i.status === "completed"
                        ? "#3b82f6"
                        : i.status === "postponed"
                        ? "#f59e0b"
                        : i.status === "cancelled"
                        ? "#ef4444"
                        : "#6b7280",
                    textTransform: "capitalize",
                  }}
                >
                  {i.status}
                </span>
              </div>
              <div style={{ color: "#374151" }}>
                Doctor: {(() => {
                  const d = doctors.find((d: any) => d.id === i.doctor_id);
                  return d?.full_name || d?.email || i.doctor_id;
                })()}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#4b5563" }}>
                <span>Mode: {i.mode}</span>
                {i.notes ? <span>| Notes: {i.notes}</span> : null}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {user?.role === "doctor" || user?.role === "admin" ? (
                  <>
                    <Select
                      value={(() => {
                        const opts = user?.role === "admin"
                          ? ["pending", "confirmed", "completed", "cancelled", "postponed"]
                          : ["confirmed", "completed", "postponed"];
                        const cur = statusEdits[i.id] ?? i.status;
                        return opts.includes(cur) ? cur : opts[0];
                      })()}
                      onChange={(e) =>
                        setStatusEdits({ ...statusEdits, [i.id]: e.target.value })
                      }
                    >
                      {user?.role === "admin" ? (
                        <>
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                          <option value="postponed">Postponed</option>
                        </>
                      ) : (
                        <>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="postponed">Postponed</option>
                        </>
                      )}
                    </Select>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Button
                        onClick={() => {
                          const opts = user?.role === "admin"
                            ? ["pending", "confirmed", "completed", "cancelled", "postponed"]
                            : ["confirmed", "completed", "postponed"];
                          const cur = statusEdits[i.id] ?? i.status;
                          const selected = opts.includes(cur) ? cur : opts[0];
                          saveStatus(i.id, selected);
                        }}
                      >
                        Save Status
                      </Button>
                      <span style={{ fontSize: 12, color: "#6b7280" }}>Who can perform: doctor, admin</span>
                    </div>
                    <div style={{ flexBasis: "100%", height: 0 }} />
                    <Textarea
                      placeholder="Notes"
                      value={noteEdits[i.id] ?? i.notes ?? ""}
                      onChange={(e) =>
                        setNoteEdits({ ...noteEdits, [i.id]: (e.target as HTMLTextAreaElement).value })
                      }
                    />
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Button onClick={() => saveNotes(i.id)}>Save Notes</Button>
                      <span style={{ fontSize: 12, color: "#6b7280" }}>Who can perform: doctor, admin</span>
                    </div>
                  </>
                ) : null}
                {user?.role === "patient" && i.status !== "cancelled" && i.status !== "completed" ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Button
                      variant="secondary"
                      onClick={() => saveStatus(i.id, "cancelled")}
                    >
                      Cancel
                    </Button>
                    <span style={{ fontSize: 12, color: "#6b7280" }}>Who can perform: patient</span>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </Container>
  );
}
