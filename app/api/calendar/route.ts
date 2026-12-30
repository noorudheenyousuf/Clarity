import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/db/supabase/server";
import { isCalendarFeedUrl, upcomingEvents } from "@/lib/domain/calendar";

const none = (error?: string) =>
  NextResponse.json({ connected: false, events: [], error });

/** Upcoming events from the signed-in user's saved calendar address. */
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!supabase || !user) return none();

  const { data } = await supabase
    .from("calendar_feeds")
    .select("url")
    .eq("user_id", user.id)
    .maybeSingle();
  const url = data?.url as string | undefined;
  if (!url || !isCalendarFeedUrl(url)) return none();

  try {
    const res = await fetch(url, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const ics = await res.text();
    if (ics.length > 5_000_000) throw new Error("too large");

    const day = 24 * 60 * 60 * 1000;
    const events = upcomingEvents(
      ics,
      new Date(Date.now() - day),
      new Date(Date.now() + 60 * day)
    );
    return NextResponse.json({ connected: true, events });
  } catch (err) {
    console.error("Calendar feed failed", err instanceof Error ? err.name : "");
    return none("The calendar address could not be read.");
  }
}
