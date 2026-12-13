/**
 * Returns Supabase public configuration when present, or null when not yet configured.
 */
export function getSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    !url ||
    !anonKey ||
    url.includes("your-project-id") ||
    anonKey.includes("your-anon-key")
  ) {
    return null;
  }

  return { url, anonKey };
}
