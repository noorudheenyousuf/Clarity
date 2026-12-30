"use client";

import * as React from "react";
import { format } from "date-fns";
import type { CalendarEvent } from "@/lib/domain/calendar";

/** An event as a line for the model, in this device's time zone. */
export const describeEvent = (e: CalendarEvent) =>
  `${format(
    new Date(e.allDay ? `${e.start}T00:00:00` : e.start),
    e.allDay ? "yyyy-MM-dd EEE" : "yyyy-MM-dd EEE h:mm a"
  )}: ${e.title}`;

export function useCalendarEvents(userEmail: string | null) {
  const [state, setState] = React.useState({
    events: [] as CalendarEvent[],
    ready: false,
  });

  React.useEffect(() => {
    if (!userEmail) {
      setState({ events: [], ready: true });
      return;
    }
    let cancelled = false;
    fetch("/api/calendar")
      .then((res) => res.json())
      .then((data: { events?: CalendarEvent[] }) => data.events ?? [])
      .catch(() => [])
      .then((events) => !cancelled && setState({ events, ready: true }));
    return () => {
      cancelled = true;
    };
  }, [userEmail]);

  return state;
}
