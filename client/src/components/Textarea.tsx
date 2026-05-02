import React from "react";

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export default function Textarea({ style, rows = 4, ...props }: TextareaProps) {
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
  return <textarea {...props} rows={rows} style={{ ...base, ...style }} />;
}
