import React, { useEffect, useState } from "react";
import { api } from "../api";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import { useAuth } from "../state/AuthContext";

export default function SponsorshipsPage() {
  const { user } = useAuth();
  const [cases, setCases] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    goal_amount: 0,
  });
  const [donationAmounts, setDonationAmounts] = useState<Record<string, number>>({});

  const load = async () => {
    const rows = await api.get<any[]>(`/sponsorships/cases`);
    setCases(rows as any[]);
  };
  useEffect(() => {
    load();
  }, []);

  const createCase = async () => {
    await api.post(`/sponsorships/cases`, createForm);
    setCreateForm({ title: "", description: "", goal_amount: 0 });
    await load();
  };

  const donate = async (id: string) => {
    await api.post(`/sponsorships/cases/${id}/donations`, {
      amount: donationAmounts[id] ?? 10,
    });
    await load();
  };

  const removeCase = async (id: string) => {
    if (!confirm("Delete this case?")) return;
    await api.delete(`/sponsorships/cases/${id}`);
    await load();
  };

  return (
    <div>
      {(["ngo", "admin"].includes(user?.role || "")) && (
      <Card header="Create Sponsorship Case" style={{ marginBottom: 16 }}>
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Title</div>
            <Input
              placeholder="Title"
              value={createForm.title}
              onChange={(e) =>
                setCreateForm({ ...createForm, title: e.target.value })
              }
            />
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Goal Amount</div>
            <Input
              placeholder="Goal Amount"
              type="number"
              step="0.01"
              min="0.01"
              value={createForm.goal_amount}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  goal_amount: Number(e.target.value),
                })
              }
            />
            <div style={{ fontSize: 12, color: "#6b7280" }}>
              Enter the total target amount in USD (e.g., 5000.00). This is the
              fundraising goal for the case.
            </div>
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Description</div>
            <Input
              placeholder="Description"
              value={createForm.description}
              onChange={(e) =>
                setCreateForm({ ...createForm, description: e.target.value })
              }
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Button onClick={createCase}>Create Case</Button>
            <span style={{ fontSize: 12, color: "#6b7280" }}>
              Who can perform: ngo, admin
            </span>
          </div>
        </div>
      </Card>
      )}
      <Card header="Cases">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: 12,
          }}
        >
          {cases.map((c: any) => {
            const raised = Number(c.raised_amount) || 0;
            const goal = Number(c.goal_amount) || 0;
            const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
            const statusColor =
              c.status === "funded"
                ? { bg: "#ecfdf5", fg: "#065f46" }
                : c.status === "closed"
                ? { bg: "#fee2e2", fg: "#991b1b" }
                : { bg: "#eef2ff", fg: "#3730a3" };
            return (
              <Card key={c.id}>
                <div style={{ display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ fontWeight: 700 }}>{c.title}</div>
                    <span
                      style={{
                        fontSize: 12,
                        background: statusColor.bg,
                        color: statusColor.fg,
                        borderRadius: 999,
                        padding: "2px 8px",
                        textTransform: "capitalize",
                      }}
                    >
                      {c.status}
                    </span>
                  </div>
                  {c.description ? (
                    <div style={{ color: "#4b5563", fontSize: 14 }}>
                      {String(c.description)}
                    </div>
                  ) : null}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#6b7280" }}>
                      <span>Raised ${raised.toFixed(2)}</span>
                      <span>Goal ${goal.toFixed(2)}</span>
                    </div>
                    <div style={{ height: 8, background: "#e5e7eb", borderRadius: 999, overflow: "hidden", marginTop: 4 }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: "#10b981" }} />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    {(user?.role === "admin" || c.patient_id === user?.id) && (
                      <Button variant="danger" onClick={() => removeCase(c.id)} style={{ padding: "4px 8px" }}>
                        Delete
                      </Button>
                    )}
                    <Input
                      type="number"
                      value={donationAmounts[c.id] ?? 10}
                      onChange={(e) =>
                        setDonationAmounts({ ...donationAmounts, [c.id]: Number(e.target.value) })
                      }
                      style={{ width: 120 }}
                    />
                    <Button onClick={() => donate(c.id)}>Donate</Button>
                    <span style={{ fontSize: 12, color: "#6b7280" }}>Who can perform: any authenticated user</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
