import { io } from "next/cache";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { baseResponde } from "@/lib/salud";

// Para el healthcheck de Railway: pública, sin sesión y fuera del proxy.
// Solo dice si la app y la base responden; no devuelve ningún dato.
export async function GET() {
  await io();
  const ok = await baseResponde(db);
  return NextResponse.json(
    { estado: ok ? "ok" : "error" },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
