"use client";

import type { Connection } from "@/lib/connectivity";

type Props = {
  node: Connection;
  size?: number;
  variant?: "circle" | "rounded";
  accentColor?: string;
};

export default function UserAvatar({
  node,
  size = 40,
  variant = "circle",
  accentColor = "#000000",
}: Props) {
  // Pastikan bentuk benar-benar bersih tanpa border atau bayangan
  const shapeClass = variant === "circle" ? "rounded-full" : "rounded-lg";

  if (node.avatarUrl) {
    return (
      <img
        src={node.avatarUrl}
        alt={node.name}
        style={{ width: size, height: size }}
        className={`shrink-0 object-cover ${shapeClass}`}
        draggable={false}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${accentColor}, ${accentColor}cc)`,
      }}
      className={`flex shrink-0 items-center justify-center font-bold text-white ${shapeClass}`}
    >
      <span style={{ fontSize: Math.max(9, size * 0.36) }}>
        {node.initials}
      </span>
    </div>
  );
}