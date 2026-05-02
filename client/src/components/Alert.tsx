import React from "react";

type Variant = "info" | "success" | "warning" | "error";

export default function Alert({
  children,
  variant = "info" as Variant,
  style,
}: {
  children: React.ReactNode;
  variant?: Variant;
  style?: React.CSSProperties;
}) {
  const map: Record<Variant, { bg: string; border: string; color: string }> = {
    info: { bg: "#eff6ff", border: "#bfdbfe", color: "#1e3a8a" },
    success: { bg: "#ecfdf5", border: "#a7f3d0", color: "#065f46" },
    warning: { bg: "#fffbeb", border: "#fde68a", color: "#92400e" },
    error: { bg: "#fef2f2", border: "#fecaca", color: "#7f1d1d" },
  };
  const palette = map[variant];
  return (
    <div
      style={{
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        color: palette.color,
        padding: 10,
        borderRadius: 6,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
