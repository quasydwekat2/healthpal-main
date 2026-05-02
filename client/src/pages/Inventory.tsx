import React, { useEffect, useState } from "react";
import { api } from "../api";
import Card from "../components/Card";
import Input from "../components/Input";
import Select from "../components/Select";
import Button from "../components/Button";
import Container from "../components/Container";
import { useAuth } from "../state/AuthContext";

export default function InventoryPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [requestItems, setRequestItems] = useState<any[]>([]);
  const [itemForm, setItemForm] = useState({
    kind: "medicine",
    name: "",
    details: "",
  });
  const [requests, setRequests] = useState<any[]>([]);
  const [reqForm, setReqForm] = useState({
    item_name: "",
    quantity: 1,
    urgency: "medium",
  });

  const load = async () => {
    const rows = await api.get<any[]>(`/inventory/items`);
    setItems(rows as any[]);
    const meds = await api.get<any[]>(`/inventory/items?kind=medicine`);
    setRequestItems(meds as any[]);
    const reqs = await api.get<any[]>(`/inventory/med/requests`);
    setRequests(reqs as any[]);
  };
  useEffect(() => {
    load();
  }, []);

  const addItem = async () => {
    await api.post(`/inventory/items`, itemForm);
    setItemForm({ kind: "medicine", name: "", details: "" });
    await load();
  };

  const addRequest = async () => {
    await api.post(`/inventory/med/requests`, reqForm);
    setReqForm({ item_name: "", quantity: 1, urgency: "medium" });
    await load();
  };

  const removeItem = async (id: string) => {
    if (!confirm("Delete this item?")) return;
    await api.delete(`/inventory/items/${id}`);
    await load();
  };

  return (
    <Container>
      <Card header="Inventory Items" style={{ marginBottom: 16 }}>
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Item Type</div>
            <Select
              value={itemForm.kind}
              onChange={(e) => setItemForm({ ...itemForm, kind: e.target.value })}
            >
              <option value="medicine">Medicine</option>
              <option value="equipment">Equipment</option>
            </Select>
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Name</div>
            <Input
              placeholder="Name"
              value={itemForm.name}
              onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
            />
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Details</div>
            <Input
              placeholder="Details"
              value={itemForm.details}
              onChange={(e) =>
                setItemForm({ ...itemForm, details: e.target.value })
              }
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Button onClick={addItem}>Add</Button>
            <span style={{ fontSize: 12, color: "#6b7280" }}>
              Who can perform: admin, ngo, donor
            </span>
          </div>
        </div>
        <div
          style={{
            marginTop: 12,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: 12,
          }}
        >
          {items.map((i) => (
            <Card key={i.id}>
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ fontWeight: 700 }}>{i.name}</div>
                  <span
                    style={{
                      fontSize: 12,
                      background: "#eef2ff",
                      color: "#3730a3",
                      borderRadius: 999,
                      padding: "2px 8px",
                      textTransform: "capitalize",
                    }}
                  >
                    {i.kind}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      background: i.available ? "#ecfdf5" : "#fee2e2",
                      color: i.available ? "#065f46" : "#991b1b",
                      borderRadius: 999,
                      padding: "2px 8px",
                      marginLeft: "auto",
                    }}
                  >
                    {i.available ? "Available" : "Unavailable"}
                  </span>
                </div>
                {i.details ? (
                  <div style={{ color: "#4b5563", fontSize: 14 }}>{i.details}</div>
                ) : null}
                {(user?.role === "admin" || i.owner_id === user?.id) ? (
                  <div>
                    <Button variant="ghost" onClick={() => removeItem(i.id)}>Delete</Button>
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      </Card>
      <Card header="Medication Requests">
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Item Name</div>
            <Select
              value={reqForm.item_name}
              onChange={(e) =>
                setReqForm({ ...reqForm, item_name: e.target.value })
              }
            >
              <option value="">Select a medicine</option>
              {requestItems.map((it) => (
                <option key={it.id} value={it.name}>
                  {it.name}
                  {!it.available ? " (unavailable)" : ""}
                </option>
              ))}
            </Select>
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Quantity</div>
            <Input
              type="number"
              placeholder="Quantity"
              value={reqForm.quantity}
              onChange={(e) =>
                setReqForm({ ...reqForm, quantity: Number(e.target.value) })
              }
            />
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <div>Urgency (with ETA)</div>
            <Select
              value={reqForm.urgency}
              onChange={(e) =>
                setReqForm({ ...reqForm, urgency: e.target.value })
              }
            >
              <option value="low">Low (3–7 days)</option>
              <option value="medium">Medium (48–72h)</option>
              <option value="high">High (within 24h)</option>
            </Select>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Button onClick={addRequest}>Request</Button>
            <span style={{ fontSize: 12, color: "#6b7280" }}>
              Who can perform: patient, doctor
            </span>
          </div>
        </div>
        <ul style={{ marginTop: 12 }}>
          {requests.map((r) => (
            <li key={r.id}>
              {r.item_name} — {r.quantity} — {r.urgency} — {r.status}
            </li>
          ))}
        </ul>
      </Card>
    </Container>
  );
}
