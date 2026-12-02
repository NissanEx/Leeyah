import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/* ============================================================
   LAZY SUPABASE ADMIN CLIENT
   Dibuat saat request pertama, bukan saat build.
   Menghindari error "supabaseKey is required" di build time.
   ============================================================ */
let _supabaseAdmin: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient {
  if (_supabaseAdmin) return _supabaseAdmin;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase env: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY"
    );
  }

  _supabaseAdmin = createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  return _supabaseAdmin;
}

export async function POST(req: NextRequest) {
  try {
    /* Buat client di dalam handler — env var sudah tersedia */
    const supabaseAdmin = getSupabaseAdmin();

    const body = await req.json();
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      payment_type,
    } = body;

    /* 1. Verifikasi signature */
    const expectedSignature = crypto
      .createHash("sha512")
      .update(
        `${order_id}${status_code}${gross_amount}${process.env.MIDTRANS_SERVER_KEY}`
      )
      .digest("hex");

    if (signature_key !== expectedSignature) {
      console.warn("[Webhook] ❌ Invalid signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    /* 2. Tentukan status */
    const isPaid =
      transaction_status === "settlement" ||
      transaction_status === "capture";

    const isPending = transaction_status === "pending";

    const isFailed =
      transaction_status === "deny" ||
      transaction_status === "cancel" ||
      transaction_status === "expire";

    const dbStatus = isPaid
      ? "active"
      : isPending
      ? "pending"
      : isFailed
      ? "cancelled"
      : "pending";

    /* 3. Hitung expiry (30 hari) */
    const expiresAt = isPaid
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : null;

    /* 4. Update DB */
    const { error } = await supabaseAdmin
      .from("subscriptions")
      .update({
        status: dbStatus,
        payment_method: payment_type,
        paid_at: isPaid ? new Date().toISOString() : null,
        expires_at: expiresAt,
        raw_response: body,
        updated_at: new Date().toISOString(),
      })
      .eq("order_id", order_id);

    if (error) {
      console.error("[Webhook] update error:", error);
      return NextResponse.json({ error: "DB error" }, { status: 500 });
    }

    console.log(`[Webhook] ✅ ${order_id} → ${dbStatus}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Webhook] error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}