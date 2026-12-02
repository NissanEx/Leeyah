import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    try {
      jwt.verify(token, process.env.ONLYOFFICE_JWT_SECRET!);
    } catch {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    if (body.status === 2 || body.status === 6) {
      console.log("[onlyoffice/callback] ready to save:", body.url);
    }

    return NextResponse.json({ error: 0 });
  } catch (err: any) {
    console.error("[onlyoffice/callback] error:", err);
    return NextResponse.json({ error: 1 }, { status: 500 });
  }
}
