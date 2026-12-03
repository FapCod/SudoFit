import { io } from "next/cache";
import { NextResponse } from "next/server";

export async function GET() {
  await io();
  return NextResponse.json({
    ok: true,
    servicio: "sudofit-backend",
    estado: "saludable",
    timestamp: new Date().toISOString(),
  });
}
