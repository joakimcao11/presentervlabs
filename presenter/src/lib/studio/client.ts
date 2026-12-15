"use client";
import { studioBrowserClient } from "./supabase";

let singleton: ReturnType<typeof studioBrowserClient> | null = null;
export const studioPublicConfigured = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export function studioClient() {
  singleton ??= studioBrowserClient();
  return singleton;
}

export async function studioFetch(path: string, init: RequestInit = {}) {
  const { data } = await studioClient().auth.getSession();
  if (!data.session?.access_token) throw new Error("Logga in för att fortsätta.");
  const response = await fetch(`/api/studio${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}`, ...init.headers },
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const error = new Error(result.error || `Serverfel ${response.status}`);
    Object.assign(error, { status: response.status });
    throw error;
  }
  return response;
}
