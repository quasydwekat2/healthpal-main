import React, { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../state/AuthContext";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";
import Container from "../components/Container";

export default function NGOsPage() {
  const { user } = useAuth();
  const [partners, setPartners] = useState<any[]>([]);
  const [missions, setMissions] = useState<any[]>([]);
  const [partnerForm, setPartnerForm] = useState({
    name: "",
    contact: "",
    website: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [missionForm, setMissionForm] = useState({
    title: "",
    description: "",
    location: "",
    starts_at: "",
    ends_at: "",
  });

  const load = async () => {
    const ps = await api.get<any[]>(`/ngos/partners`);
    setPartners(ps as any[]);
    const ms = await api.get<any[]>(`/ngos/missions`);
    setMissions(ms as any[]);
  };
  useEffect(() => {
    load();
  }, []);

  const addPartner = async () => {
    try {
      setError(null);
      await api.post(`/ngos/partners`, partnerForm);
      setPartnerForm({ name: "", contact: "", website: "" });
      await load();
    } catch (e: any) {
      setError(e?.message || "Failed to add partner");
    }
  };

  const verify = async (id: string, verified: boolean) => {
    try {
      setError(null);
      await api.patch(`/ngos/partners/${id}/verify`, { verified });
      await load();
    } catch (e: any) {
      setError(e?.message || "Failed to update verification");
    }
  };

  const addMission = async () => {
    try {
      setError(null);
      const payload: any = {
        title: missionForm.title,
        description: missionForm.description || undefined,
        location: missionForm.location || undefined,
      };
      if (missionForm.starts_at)
        payload.starts_at = new Date(missionForm.starts_at).toISOString();
      if (missionForm.ends_at)
        payload.ends_at = new Date(missionForm.ends_at).toISOString();

      await api.post(`/ngos/missions`, payload);
      setMissionForm({
        title: "",
        description: "",
        location: "",
        starts_at: "",
        ends_at: "",
      });
      await load();
    } catch (e: any) {
      setError(e?.message || "Failed to add mission");
    }
  };

  return (
    <Container>
      {error && (
        <Alert variant="error" style={{ marginBottom: 12 }}>
          {error}
        </Alert>
      )}
      {user?.role === "admin" && (
        <Card header="Add Partner" style={{ marginBottom: 16 }}>
          <div style={{ display: "grid", gap: 12 }}>
            <Input
              placeholder="Name"
              value={partnerForm.name}
              onChange={(e) =>
                setPartnerForm({ ...partnerForm, name: e.target.value })
              }
            />
            <Input
              placeholder="Contact"
              value={partnerForm.contact}
              onChange={(e) =>
                setPartnerForm({ ...partnerForm, contact: e.target.value })
              }
            />
            <Input
              placeholder="Website"
              value={partnerForm.website}
              onChange={(e) =>
                setPartnerForm({ ...partnerForm, website: e.target.value })
              }
            />
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Button onClick={addPartner}>Add Partner</Button>
              <span style={{ fontSize: 12, color: "#6b7280" }}>
                Who can perform: admin
              </span>
            </div>
          </div>
        </Card>
      )}
      <Card header="Partners" style={{ marginBottom: 16 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
            gap: 12,
          }}
        >
          {partners.map((p) => (
            <Card key={p.id}>
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                {user?.role === "admin" && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <Button
                      variant="secondary"
                      onClick={() => verify(p.id, true)}
                    >
                      Verify
                    </Button>
                    <Button variant="ghost" onClick={() => verify(p.id, false)}>
                      Unverify
                    </Button>
                    <span style={{ fontSize: 12, color: "#6b7280" }}>
                      Who can perform: admin
                    </span>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      </Card>
      <Card header="Missions">
        {["ngo", "admin"].includes(user?.role || "") && (
          <div style={{ display: "grid", gap: 12, marginBottom: 12 }}>
            <Input
              placeholder="Title"
              value={missionForm.title}
              onChange={(e) =>
                setMissionForm({ ...missionForm, title: e.target.value })
              }
            />
            <Input
              placeholder="Description"
              value={missionForm.description}
              onChange={(e) =>
                setMissionForm({ ...missionForm, description: e.target.value })
              }
            />
            <Input
              placeholder="Location"
              value={missionForm.location}
              onChange={(e) =>
                setMissionForm({ ...missionForm, location: e.target.value })
              }
            />
            <div style={{ display: "grid", gap: 4 }}>
              <label>Starts At</label>
              <Input
                type="datetime-local"
                value={missionForm.starts_at}
                onChange={(e) =>
                  setMissionForm({ ...missionForm, starts_at: e.target.value })
                }
              />
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <label>Ends At</label>
              <Input
                type="datetime-local"
                value={missionForm.ends_at}
                onChange={(e) =>
                  setMissionForm({ ...missionForm, ends_at: e.target.value })
                }
              />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Button onClick={addMission}>Add Mission</Button>
              <span style={{ fontSize: 12, color: "#6b7280" }}>
                Who can perform: ngo, admin
              </span>
            </div>
          </div>
        )}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: 12,
          }}
        >
          {missions.map((m) => (
            <Card key={m.id}>
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ fontWeight: 700 }}>{m.title}</div>
                <div style={{ color: "#6b7280", fontSize: 13 }}>
                  {m.ngo_name || "NGO"}
                </div>
                <div style={{ color: "#374151" }}>{m.location || "TBA"}</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12 }}>
                  <span
                    style={{
                      background: "#eef2ff",
                      color: "#3730a3",
                      borderRadius: 999,
                      padding: "2px 8px",
                    }}
                  >
                    Starts: {m.starts_at ? new Date(m.starts_at).toLocaleString() : "—"}
                  </span>
                  <span
                    style={{
                      background: "#ecfeff",
                      color: "#155e75",
                      borderRadius: 999,
                      padding: "2px 8px",
                    }}
                  >
                    Ends: {m.ends_at ? new Date(m.ends_at).toLocaleString() : "—"}
                  </span>
                </div>
                {m.description ? (
                  <div style={{ color: "#4b5563", fontSize: 14 }}>{m.description}</div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      </Card>
    </Container>
  );
}
