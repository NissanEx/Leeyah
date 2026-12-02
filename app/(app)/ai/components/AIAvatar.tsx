"use client";

import React from "react";

type Props = {
  size?: "sm" | "md" | "lg";
  animated?: boolean;
};

const SIZES = {
  sm: "h-7 w-7",
  md: "h-8 w-8",
  lg: "h-10 w-10",
};

const AIAvatar = React.memo(function AIAvatar({
  size = "md",
}: Props) {
  const dim = SIZES[size];

  return (
    <div
      className={`${dim} relative shrink-0`}
      aria-hidden
    >
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full overflow-visible"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          {/* Halo keluar — fade natural tanpa boundary */}
          <radialGradient id="avatar-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000" stopOpacity="0.85" />
            <stop offset="30%" stopColor="#000" stopOpacity="0.5" />
            <stop offset="55%" stopColor="#666" stopOpacity="0.18" />
            <stop offset="80%" stopColor="#999" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#ccc" stopOpacity="0" />
          </radialGradient>

          {/* Beam gradient */}
          <linearGradient id="avatar-beam" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="25%" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="75%" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>

          {/* Disk gradient — hitam ke transparan */}
          <linearGradient id="avatar-disk" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#000" stopOpacity="0" />
            <stop offset="15%" stopColor="#000" stopOpacity="0.7" />
            <stop offset="50%" stopColor="#000" stopOpacity="1" />
            <stop offset="85%" stopColor="#000" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#000" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Outer halo — mengalir keluar tanpa boundary */}
        <circle cx="50" cy="50" r="50" fill="url(#avatar-halo)" />

        {/* Beam — sinar tipis sepanjang sumbu disk */}
        <rect
          x="2"
          y="47.5"
          width="96"
          height="5"
          fill="url(#avatar-beam)"
          transform="rotate(-22 50 50)"
        />

        {/* Disk belakang (di atas BH secara visual) */}
        <ellipse
          cx="50"
          cy="50"
          rx="42"
          ry="6"
          fill="url(#avatar-disk)"
          transform="rotate(-22 50 50)"
        />

        {/* Event horizon */}
        <circle cx="50" cy="50" r="16" fill="#000" />

        {/* Photon ring — cincin tipis terang */}
        <circle
          cx="50"
          cy="50"
          r="17"
          fill="none"
          stroke="#fff"
          strokeWidth="1.8"
          opacity="0.95"
        />

        {/* Inner rim — abu redup */}
        <circle
          cx="50"
          cy="50"
          r="15.5"
          fill="none"
          stroke="#888"
          strokeWidth="0.5"
          opacity="0.4"
        />
      </svg>
    </div>
  );
});

export default AIAvatar;