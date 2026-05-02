import React from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
};

export default function Button({
  variant = "primary",
  style,
  disabled,
  ...props
}: ButtonProps) {
  const base: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "8px 12px",
    borderRadius: 6,
    border: "1px solid transparent",
    fontWeight: 600,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.6 : 1,
    transition: "background 0.2s, color 0.2s, border-color 0.2s",
  };
  const variants: Record<string, React.CSSProperties> = {
    primary: { background: "#3b82f6", color: "#fff", borderColor: "#3b82f6" },
    secondary: {
      background: "#f3f4f6",
      color: "#111827",
      borderColor: "#e5e7eb",
    },
    danger: { background: "#ef4444", color: "#fff", borderColor: "#ef4444" },
    ghost: {
      background: "transparent",
      color: "#111827",
      borderColor: "#e5e7eb",
    },
  };
  return (
    <button
      {...props}
      disabled={disabled}
      style={{ ...base, ...variants[variant], ...style }}
    />
  );
}
