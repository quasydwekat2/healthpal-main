import React from "react";

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export default function Select({ style, children, ...props }: SelectProps) {
  const base: React.CSSProperties = {
    width: "100%",
    maxWidth: "100%",
    minWidth: 0,
    boxSizing: "border-box",
    display: "block",
    padding: "8px 10px",
    borderRadius: 6,
    border: "1px solid #d1d5db",
    outline: "none",
    background: "#fff",
  };
  return (
    <select {...props} style={{ ...base, ...style }}>
      {children}
    </select>
  );
}
