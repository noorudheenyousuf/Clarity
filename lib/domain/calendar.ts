import ICAL from "ical.js";

export interface CalendarEvent {
  /** Present only when the event can be changed. */
  id?: string;
  title: string;
  /** ISO time, or YYYY-MM-DD for an all-day event. */
  start: string;
  allDay: boolean;
}

/** Only Google's private iCal address is accepted (the server fetches it). */
export const isCalendarFeedUrl = (url: string) =>
  /^https:\/\/calendar\.google\.com\/calendar\/ical\/[^\s?#]+\/basic\.ics$/.test(
    url
  );

/** Events from an iCal file that fall inside the range, repeats included. */
export function upcomingEvents(
  ics: string,
  from: Date,
  to: Date,
  limit = 60
): CalendarEvent[] {
  const root = new ICAL.Component(ICAL.parse(ics));
  for (const zone of root.getAllSubcomponents("vtimezone")) {
    ICAL.TimezoneService.register(zone);
  }

  const all = root
    .getAllSubcomponents("vevent")
    .map((c) => new ICAL.Event(c));
  // Single changed occurrences of a repeating event belong to their series.
  const series = new Map(
    all.filter((e) => !e.isRecurrenceException()).map((e) => [e.uid, e])
  );
  for (const e of all) {
    if (e.isRecurrenceException()) series.get(e.uid)?.relateException(e);
  }

  const out: CalendarEvent[] = [];
  const add = (item: ICAL.Event, start: ICAL.Time) => {
    if (item.component.getFirstPropertyValue("status") === "CANCELLED") return;
    const at = start.toJSDate();
    if (at < from || at > to) return;
    out.push({
      title: (item.summary || "(no title)").slice(0, 200),
      start: start.isDate ? start.toString() : at.toISOString(),
      allDay: start.isDate,
    });
  };

  for (const event of series.values()) {
    if (!event.isRecurring()) {
      add(event, event.startDate);
      continue;
    }
    const iterator = event.iterator();
    // A bound, so that an old daily event cannot loop for ever.
    for (let i = 0; i < 5000; i++) {
      const next = iterator.next();
      if (!next || next.toJSDate() > to) break;
      if (next.toJSDate() < from) continue;
      const found = event.getOccurrenceDetails(next);
      add(found.item, found.startDate);
    }
  }

  return out.sort((a, b) => a.start.localeCompare(b.start)).slice(0, limit);
}
