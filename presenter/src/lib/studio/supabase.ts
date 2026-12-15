import { createClient, type User } from "@supabase/supabase-js";

function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Supabase är inte konfigurerat för Studio 2.0.");
  return { url, anon };
}

export function studioBrowserClient() {
  const { url, anon } = config();
  return createClient(url, anon, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
}

export function studioAdminClient() {
  const { url } = config();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY saknas.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function studioUser(request: Request): Promise<User | null> {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const { url, anon } = config();
  const client = createClient(url, anon, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(header.slice(7));
  return error ? null : data.user;
}

export const studioEnabled = () => process.env.STUDIO_FEATURE_CLOUD === "true";
export const studioLiveEnabled = () => studioEnabled() && process.env.STUDIO_FEATURE_LIVE === "true";
