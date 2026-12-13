export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  start: string;
  end: string;
  allDay: boolean;
  htmlLink?: string;
}

export interface PushTaskToCalendarInput {
  title: string;
  description?: string | null;
  scheduled_date: string;
  scheduled_time: string;
  duration_minutes?: number | null;
  timezone?: string;
  google_event_id?: string | null;
}

interface GoogleApiEventItem {
  id?: string;
  summary?: string;
  htmlLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

/**
 * Fetches Google Calendar events for the given ISO time range.
 */
export async function fetchGoogleCalendarEvents(
  accessToken: string,
  timeMin: string,
  timeMax: string
): Promise<GoogleCalendarEvent[]> {
  const url = new URL(
    "https://www.googleapis.com/calendar/v3/calendars/primary/events"
  );
  url.searchParams.set("timeMin", timeMin);
  url.searchParams.set("timeMax", timeMax);
  url.searchParams.set("singleEvents", "true");
  url.searchParams.set("orderBy", "startTime");

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Google Calendar API error (${res.status})`);
  }

  const data = (await res.json()) as { items?: GoogleApiEventItem[] };
  return (data.items ?? []).map((item) => {
    const allDay = Boolean(item.start?.date && !item.start?.dateTime);
    return {
      id: item.id ?? "",
      summary: item.summary ?? "(No title)",
      start: item.start?.dateTime ?? item.start?.date ?? "",
      end: item.end?.dateTime ?? item.end?.date ?? "",
      allDay,
      htmlLink: item.htmlLink,
    };
  });
}

/**
 * Creates or updates a Google Calendar event from a scheduled Clarity task.
 */
export async function pushTaskToGoogleCalendar(
  accessToken: string,
  input: PushTaskToCalendarInput
): Promise<string> {
  const timeZone = input.timezone || "UTC";
  const hhmm = input.scheduled_time.slice(0, 5);
  const duration = input.duration_minutes ?? 30;

  const [y, m, d] = input.scheduled_date.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);

  const startLocal = new Date(
    Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1, hh ?? 9, mm ?? 0, 0)
  );
  const endLocal = new Date(startLocal.getTime() + duration * 60_000);

  const formatLocalIso = (dt: Date) => dt.toISOString().slice(0, 19);

  const body = {
    summary: input.title,
    description: input.description ?? undefined,
    start: {
      dateTime: formatLocalIso(startLocal),
      timeZone,
    },
    end: {
      dateTime: formatLocalIso(endLocal),
      timeZone,
    },
  };

  const isUpdate = Boolean(input.google_event_id);
  const endpoint = isUpdate
    ? `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(
        input.google_event_id!
      )}`
    : "https://www.googleapis.com/calendar/v3/calendars/primary/events";

  const res = await fetch(endpoint, {
    method: isUpdate ? "PATCH" : "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`Failed to sync task to Google Calendar (${res.status})`);
  }

  const created = (await res.json()) as { id?: string };
  if (!created.id) {
    throw new Error("Google Calendar did not return an event ID.");
  }
  return created.id;
}
