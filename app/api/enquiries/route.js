import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { clientIp, hit } from "@/lib/rateLimit";

// Per internet address: 5 sends in 10 minutes. Counted before anything is checked, so a flood of
// broken or oversized requests is stopped too. Field limits match the table, plus a cap on the message.
const PER_ADDRESS = { limit: 5, windowSeconds: 10 * 60 };
const MAX = { name: 255, email: 255, phone: 50, message: 5000 };

async function ensureTable() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS enquiries (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(50),
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  // Email became optional (patients are reached by phone); tables created before that still
  // have the NOT NULL — dropping it again is a no-op.
  await db.query("ALTER TABLE enquiries ALTER COLUMN email DROP NOT NULL");
}

export async function POST(request) {
  const limited = await hit("enquiry-ip", clientIp(request.headers), PER_ADDRESS);
  if (!limited.allowed) {
    return NextResponse.json(
      { error: "Too many messages. Please try again later or call us.", code: "too_many" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } }
    );
  }

  const body = await request.json().catch(() => null);
  const tooLong = Object.entries(MAX).some(
    ([field, max]) => body?.[field] != null && (typeof body[field] !== "string" || body[field].length > max)
  );
  if (tooLong) {
    return NextResponse.json({ error: "A field is too long.", code: "too_long" }, { status: 400 });
  }

  if (!body?.name || !body?.phone || !body?.message) {
    return NextResponse.json(
      { error: "Name, phone, and message are required." },
      { status: 400 }
    );
  }

  await ensureTable();

  await db.query(
    "INSERT INTO enquiries (name, email, phone, message) VALUES ($1, $2, $3, $4)",
    [body.name, body.email || null, body.phone, body.message]
  );

  return NextResponse.json({ ok: true }, { status: 201 });
}
