import React from "react";

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  header?: React.ReactNode;
  footer?: React.ReactNode;
};

export default function Card({
  header,
  footer,
  style,
  children,
  ...props
}: CardProps) {
  const base: React.CSSProperties = {
    background: "#fff",
    border: "1px solid #e5e7eb",
    borderRadius: 8,
    boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
    padding: 16,
  };
  return (
    <div {...props} style={{ ...base, ...style }}>
      {header && (
        <div style={{ marginBottom: 12, fontWeight: 700 }}>{header}</div>
      )}
      {children}
      {footer && <div style={{ marginTop: 12 }}>{footer}</div>}
    </div>
  );
}
