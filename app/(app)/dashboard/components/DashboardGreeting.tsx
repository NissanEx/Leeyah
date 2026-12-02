"use client";

import { useUser } from "@/lib/hooks/useUser";

export default function DashboardGreeting() {
  const { firstName } = useUser();

  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
        Welcome back, {firstName || "User"}!
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Here&apos;s your current research overview
      </p>
    </div>
  );
}