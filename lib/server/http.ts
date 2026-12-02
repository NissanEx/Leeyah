import "server-only";
import { NextResponse } from "next/server";

/** Error dengan status HTTP, setara HTTPException di FastAPI. */
export class HttpError extends Error {
  status: number;
  detail: string;
  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

/** Format error sama dengan FastAPI: { detail: "..." } */
export function fail(status: number, detail: string) {
  return NextResponse.json({ detail }, { status });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (body && typeof body === "object") {
      return body as Record<string, unknown>;
    }
  } catch {}
  throw new HttpError(422, "Body harus JSON yang valid");
}

export function requireEmail(v: unknown): string {
  const email = typeof v === "string" ? v.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(422, "Format email tidak valid");
  }
  return email;
}

export function requireString(v: unknown, label: string): string {
  if (typeof v !== "string" || v.length === 0) {
    throw new HttpError(422, `${label} wajib diisi`);
  }
  return v;
}

/** Bungkus handler: tangkap HttpError & error tak terduga. */
export function handle(fn: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    try {
      return await fn(req);
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.detail);
      console.error("[api] unhandled:", e);
      return fail(500, "Terjadi kesalahan di server");
    }
  };
}
