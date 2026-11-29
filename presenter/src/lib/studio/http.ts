import { NextResponse } from "next/server";
import { studioEnabled, studioUser } from "./supabase";

export async function requireStudioUser(request: Request) {
  if (!studioEnabled()) return { error: NextResponse.json({ error: "Studio 2.0 är inte aktiverat." }, { status: 503 }) };
  try {
    const user = await studioUser(request);
    if (!user || user.is_anonymous) return { error: NextResponse.json({ error: "Logga in för att fortsätta." }, { status: 401 }) };
    return { user };
  } catch {
    return { error: NextResponse.json({ error: "Studio 2.0 saknar Supabase-konfiguration." }, { status: 503 }) };
  }
}

export function problem(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
