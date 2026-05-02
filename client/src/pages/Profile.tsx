import React, { useEffect, useState } from "react";
import { api } from "../api";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import Textarea from "../components/Textarea";
import Select from "../components/Select";
import Container from "../components/Container";

export default function Profile() {
  const [me, setMe] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [status, setStatus] = useState("");

  useEffect(() => {
    api.get("/users/me").then((data) => {
      setMe(data);
      setForm(data);
    });
  }, []);

  const save = async () => {
    setStatus("Saving...");
    await api.patch("/users/me", {
      full_name: form.full_name,
      phone: form.phone,
      language: form.language,
      specialization: form.specialization,
      bio: form.bio,
    });
    setStatus("Saved");
    setTimeout(() => setStatus(""), 1000);
  };

  if (!me) return <div>Loading...</div>;
  return (
    <Container>
      <Card header="Profile">
        {(() => {
          const initials = (form.full_name || me.email || "?")
            .split(" ")
            .map((s: string) => s[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
          const roleColor =
            me.role === "admin"
              ? { bg: "#fee2e2", fg: "#991b1b" }
              : me.role === "doctor"
              ? { bg: "#e0f2fe", fg: "#075985" }
              : me.role === "ngo"
              ? { bg: "#ecfdf5", fg: "#065f46" }
              : me.role === "donor"
              ? { bg: "#fef3c7", fg: "#92400e" }
              : { bg: "#eef2ff", fg: "#3730a3" }; // patient/default
          return (
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  background: "#eef2ff",
                  color: "#3730a3",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: 20,
                }}
              >
                {initials}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 18 }}>{form.full_name || me.email}</div>
                <div style={{ color: "#6b7280", fontSize: 14 }}>{me.email}</div>
              </div>
              <div style={{ display: "grid", gap: 4, justifyItems: "end" }}>
                <span
                  style={{
                    fontSize: 12,
                    background: roleColor.bg,
                    color: roleColor.fg,
                    borderRadius: 999,
                    padding: "2px 10px",
                    textTransform: "capitalize",
                  }}
                >
                  {me.role}
                </span>
              </div>
            </div>
          );
        })()}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 16,
          }}
        >
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gap: 6 }}>
              <label>Full name</label>
              <Input
                value={form.full_name || ""}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              <label>Phone</label>
              <Input
                value={form.phone || ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              <label>Language</label>
              <Select
                value={form.language || ""}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
              >
                <option value="">Select language</option>
                <option value="ar">Arabic</option>
                <option value="en">English</option>
              </Select>
            </div>
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gap: 6 }}>
              <label>Specialization</label>
              <Input
                value={form.specialization || ""}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              />
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              <label>Bio</label>
              <Textarea
                value={form.bio || ""}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 8 }}>
          <Button onClick={save} variant="primary">Save</Button>
          <span style={{ fontSize: 12, color: "#6b7280" }}>{status}</span>
        </div>
      </Card>
    </Container>
  );
}
