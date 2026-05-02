import React from "react";
import { useAuth } from "../state/AuthContext";
import Card from "../components/Card";
import Alert from "../components/Alert";
import Button from "../components/Button";

export default function Dashboard() {
  const { user, logout } = useAuth();
  return (
    <div>
      <Card header="Dashboard">
        <p>
          Welcome, {user?.email} ({user?.role})
        </p>
        {user?.role === "patient" && user?.requested_role ? (
          <Alert variant="warning" style={{ margin: "12px 0" }}>
            Pending approval for role: <strong>{user.requested_role}</strong>.
            You currently have patient access until an admin approves.
          </Alert>
        ) : null}
        <Button onClick={logout} variant="secondary">
          Logout
        </Button>
      </Card>
    </div>
  );
}
