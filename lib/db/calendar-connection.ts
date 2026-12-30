import { createSupabaseServerClient } from "@/lib/db/supabase/server";

/** The signed-in user and their calendar row, on the server. */
export async function calendarConnection() {
  const supabase = await createSupabaseServerClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) return null;
  const { data } = await supabase
    .from("calendar_feeds")
    .select("url, refresh_token")
    .eq("user_id", user.id)
    .maybeSingle();
  return {
    supabase,
    user,
    url: (data?.url ?? null) as string | null,
    sealedToken: (data?.refresh_token ?? null) as string | null,
  };
}
