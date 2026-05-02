import React from "react";
import { Link } from "react-router-dom";

export default function Navbar() {
  const links = [
    ["/", "Home"],
    ["/profile", "Profile"],
    ["/appointments", "Appointments"],
    ["/messages", "Messages"],
    ["/sponsorships", "Sponsorships"],
    ["/inventory", "Inventory"],
    ["/education", "Education"],
    ["/mental", "Mental"],
    ["/ngos", "NGOs"],
  ] as const;
  return (
    <nav
      style={{
        display: "flex",
        gap: 12,
        padding: 12,
        borderBottom: "1px solid #eee",
        position: "sticky",
        top: 0,
        background: "#fff",
        zIndex: 10,
      }}
    >
      {links.map(([to, label]) => (
        <Link
          key={to}
          to={to}
          style={{ textDecoration: "none", color: "#111827" }}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
