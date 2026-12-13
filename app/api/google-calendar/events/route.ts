import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase/server";
import {
  fetchGoogleCalendarEvents,
  pushTaskToGoogleCalendar,
} from "@/lib/integrations/google-calendar";

const pushBodySchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().nullable().optional(),
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scheduled_time: z.string().min(4),
  duration_minutes: z.number().int().positive().nullable().optional(),
  timezone: z.string().optional(),
  google_event_id: z.string().nullable().optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const timeMin = searchParams.get("timeMin");
  const timeMax = searchParams.get("timeMax");

  if (!timeMin || !timeMax) {
    return NextResponse.json(
      { error: "timeMin and timeMax query parameters are required." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ connected: false, events: [] });
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const token = session?.provider_token;
  if (!token) {
    return NextResponse.json({ connected: false, events: [] });
  }

  try {
    const events = await fetchGoogleCalendarEvents(token, timeMin, timeMax);
    return NextResponse.json({ connected: true, events });
  } catch (err) {
    return NextResponse.json(
      {
        connected: true,
        events: [],
        error:
          err instanceof Error
            ? err.message
            : "Could not load Google Calendar events.",
      },
      { status: 502 }
    );
  }
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 400 }
    );
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.provider_token;

  if (!token) {
    return NextResponse.json(
      { error: "Google Calendar is not connected. Please sign in with Google." },
      { status: 401 }
    );
  }

  const json = (await request.json().catch(() => null)) as unknown;
  const parsed = pushBodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid task payload." },
      { status: 400 }
    );
  }

  try {
    const googleEventId = await pushTaskToGoogleCalendar(token, parsed.data);
    return NextResponse.json({ google_event_id: googleEventId });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to push task to Google Calendar.",
      },
      { status: 502 }
    );
  }
}
