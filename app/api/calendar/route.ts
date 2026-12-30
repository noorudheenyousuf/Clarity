import { NextResponse } from "next/server";
import { z } from "zod";
import { calendarConnection } from "@/lib/db/calendar-connection";
import { isCalendarFeedUrl, upcomingEvents } from "@/lib/domain/calendar";
import {
  createEvent,
  deleteEvent,
  listEvents,
  updateEvent,
} from "@/lib/integrations/google-calendar";
import {
  accessToken,
  googleConfig,
  revokeToken,
  unseal,
} from "@/lib/integrations/google-oauth";

const DAY = 24 * 60 * 60 * 1000;

const reply = (body: object, status = 200) =>
  NextResponse.json(
    {
      connected: false,
      writable: false,
      canConnect: Boolean(googleConfig()),
      events: [],
      ...body,
    },
    { status }
  );

/** A Google access token, or null when editing is not set up for this user. */
async function token(sealed: string | null) {
  const config = googleConfig();
  if (!config || !sealed) return null;
  return accessToken(config, unseal(sealed, config.secret));
}

/** Upcoming events, from the Google connection or the read-only address. */
export async function GET() {
  const saved = await calendarConnection();
  if (!saved) return reply({ canConnect: false });

  const from = new Date(Date.now() - DAY);
  const to = new Date(Date.now() + 60 * DAY);
  try {
    const access = await token(saved.sealedToken);
    if (access) {
      const events = await listEvents(access, from, to);
      return reply({ connected: true, writable: true, events });
    }
    if (!saved.url || !isCalendarFeedUrl(saved.url)) return reply({});

    const res = await fetch(saved.url, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const ics = await res.text();
    if (ics.length > 5_000_000) throw new Error("too large");
    return reply({ connected: true, events: upcomingEvents(ics, from, to) });
  } catch (err) {
    console.error("Calendar read failed", err instanceof Error ? err.message : "");
    return reply({
      error: "The calendar could not be read. Please connect it again.",
    });
  }
}

const times = {
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  minutes: z.number().int().min(5).max(1440).optional(),
  timeZone: z.string().min(1).max(60),
};
const title = z.string().trim().min(1).max(200);
const id = z.string().min(1).max(1024);
const change = z.discriminatedUnion("op", [
  z.object({ op: z.literal("create"), title, ...times }),
  z.object({ op: z.literal("update"), id, title: title.optional(), ...times }),
  z.object({ op: z.literal("delete"), id }),
]);

/** One change to the user's main calendar, already agreed to on screen. */
export async function POST(request: Request) {
  const saved = await calendarConnection();
  const parsed = change.safeParse(await request.json().catch(() => null));
  if (!saved) return reply({ error: "Please sign in again." }, 401);
  if (!parsed.success) return reply({ error: "Invalid event." }, 400);

  try {
    const access = await token(saved.sealedToken);
    if (!access) return reply({ error: "Connect Google Calendar first." }, 401);
    const body = parsed.data;
    if (body.op === "create") await createEvent(access, body.title, body);
    else if (body.op === "update") {
      await updateEvent(access, body.id, body.title, body);
    } else await deleteEvent(access, body.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const error = err instanceof Error ? err.message : "Calendar change failed.";
    return reply({ error }, 502);
  }
}

/** Disconnects: withdraws Google's permission and forgets the address. */
export async function DELETE() {
  const saved = await calendarConnection();
  if (!saved) return reply({ error: "Please sign in again." }, 401);
  const config = googleConfig();
  if (config && saved.sealedToken) {
    // The row is removed even if Google cannot be reached.
    await revokeToken(unseal(saved.sealedToken, config.secret)).catch(() => {});
  }
  const { error } = await saved.supabase
    .from("calendar_feeds")
    .delete()
    .eq("user_id", saved.user.id);
  if (error) return reply({ error: "Could not disconnect." }, 500);
  return NextResponse.json({ ok: true });
}
