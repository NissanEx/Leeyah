"use client";

type Props = {
  size?: number;
  className?: string;
};

export default function ThreadIcon({ size = 14, className = "" }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="5" cy="6" r="3" />
      <circle cx="19" cy="18" r="3" />
      <path d="M5 9 Q 5 15, 12 15 T 19 15" />
      <path d="M 5 9 Q 5 20, 15 20" />
    </svg>
  );
}
