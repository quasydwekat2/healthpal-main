import React from "react";

type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export default function Input({ style, ...props }: InputProps) {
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
  };
  return <input {...props} style={{ ...base, ...style }} />;
}
