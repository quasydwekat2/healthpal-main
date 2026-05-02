import React from "react";

export default function Container({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div style={{ padding: 16, maxWidth: 700, margin: "0 auto", ...style }}>
      {children}
    </div>
  );
}
