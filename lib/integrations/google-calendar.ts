import type { CalendarEvent } from "@/lib/domain/calendar";
import { eventTimes, type EventWhen, type TimesInput } from "@/lib/domain/calendar-times";

const EVENTS =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";

interface GoogleEvent {
  id?: string;
  summary?: string;
  status?: string;
  start?: EventWhen;
  end?: EventWhen;
}

async function api<T>(
  token: string,
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${EVENTS}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Google Calendar error (${res.status})`);
  return (res.status === 204 ? null : await res.json()) as T;
}

/** Events between two times; repeating events come as single occurrences. */
export async function listEvents(
  token: string,
  from: Date,
  to: Date
): Promise<CalendarEvent[]> {
  const query = new URLSearchParams({
    timeMin: from.toISOString(),
    timeMax: to.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "60",
  });
  const data = await api<{ items?: GoogleEvent[] }>(token, `?${query}`);
  return (data.items ?? []).map((e) => ({
    id: e.id,
    title: (e.summary || "(no title)").slice(0, 200),
    start: e.start?.dateTime ?? e.start?.date ?? "",
    allDay: !e.start?.dateTime,
  }));
}

export async function createEvent(
  token: string,
  title: string,
  times: TimesInput
) {
  const when = eventTimes(times);
  if (!when) throw new Error("A new event needs a date.");
  await api(token, "", {
    method: "POST",
    body: JSON.stringify({ summary: title, ...when }),
  });
}

export async function updateEvent(
  token: string,
  id: string,
  title: string | undefined,
  times: TimesInput
) {
  const path = `/${encodeURIComponent(id)}`;
  const current = await api<Required<Pick<GoogleEvent, "start" | "end">>>(
    token,
    `${path}?timeZone=${encodeURIComponent(times.timeZone)}`
  );
  await api(token, path, {
    method: "PATCH",
    body: JSON.stringify({
      ...(title ? { summary: title } : {}),
      ...eventTimes(times, current),
    }),
  });
}

export async function deleteEvent(token: string, id: string) {
  await api(token, `/${encodeURIComponent(id)}`, { method: "DELETE" });
}
