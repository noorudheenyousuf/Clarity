"use client";

import * as React from "react";
import { format } from "date-fns";
import type { CalendarEvent } from "@/lib/domain/calendar";
import type { Action } from "@/lib/domain/assistant-actions";

/** When an event is, for the model, in this device's time zone. */
export const eventWhen = (e: CalendarEvent) =>
  format(
    new Date(e.allDay ? `${e.start}T00:00:00` : e.start),
    e.allDay ? "yyyy-MM-dd EEE" : "yyyy-MM-dd EEE h:mm a"
  );

/** Carries out one agreed calendar change. */
export async function changeEvent(a: Action) {
  const op = a.type.replace("_event", "").replace("add", "create");
  const res = await fetch("/api/calendar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      op,
      id: a.id,
      title: a.title,
      date: a.date ?? undefined,
      time: a.time,
      minutes: a.minutes,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(data?.error ?? "The calendar was not changed.");
  }
}

export function useCalendarEvents(userEmail: string | null) {
  const [state, setState] = React.useState({
    events: [] as CalendarEvent[],
    writable: false,
    ready: false,
  });
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    if (!userEmail) {
      setState({ events: [], writable: false, ready: true });
      return;
    }
    let cancelled = false;
    fetch("/api/calendar")
      .then((res) => res.json())
      .catch(() => null)
      .then((data: { events?: CalendarEvent[]; writable?: boolean } | null) => {
        if (cancelled) return;
        setState({
          events: data?.events ?? [],
          writable: Boolean(data?.writable),
          ready: true,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [userEmail, version]);

  return { ...state, reload: () => setVersion((v) => v + 1) };
}
