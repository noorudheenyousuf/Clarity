import { addDaysToDateString } from "./dates";

export interface EventWhen {
  date?: string;
  dateTime?: string;
  timeZone?: string;
}

export interface TimesInput {
  /** YYYY-MM-DD */
  date?: string;
  /** HH:MM; without one a new event lasts all day. */
  time?: string;
  minutes?: number;
  timeZone: string;
}

/** A wall-clock time moved by minutes, ignoring time zones. */
const shift = (local: string, minutes: number) =>
  new Date(Date.parse(`${local}Z`) + minutes * 60_000)
    .toISOString()
    .slice(0, 19);

const between = (start: string, end: string) =>
  (Date.parse(`${end}Z`) - Date.parse(`${start}Z`)) / 60_000;

/**
 * Start and end for Google Calendar. `current` is the event being changed, with
 * its times given in the same time zone; what is not asked for is kept.
 * Returns null when there is nothing to set.
 */
export function eventTimes(
  input: TimesInput,
  current?: { start: EventWhen; end: EventWhen }
): { start: EventWhen; end: EventWhen } | null {
  const { timeZone } = input;
  if (current && !input.date && !input.time && !input.minutes) return null;

  const oldStart = current?.start.dateTime?.slice(0, 19);
  const oldEnd = current?.end.dateTime?.slice(0, 19);
  const date =
    input.date ?? oldStart?.slice(0, 10) ?? current?.start.date ?? null;
  if (!date) return null;
  const time = input.time ? `${input.time}:00` : oldStart?.slice(11);

  if (!time) {
    const days = current?.start.date
      ? between(`${current.start.date}T00:00:00`, `${current.end.date}T00:00:00`) /
        1440
      : 1;
    // `dateTime: null` clears the other form when an event is changed.
    return {
      start: { date, dateTime: null as unknown as undefined },
      end: {
        date: addDaysToDateString(date, days),
        dateTime: null as unknown as undefined,
      },
    };
  }

  const minutes =
    input.minutes ??
    (oldStart && oldEnd ? between(oldStart, oldEnd) : undefined) ??
    60;
  const start = `${date}T${time}`;
  return {
    start: { dateTime: start, timeZone, date: null as unknown as undefined },
    end: {
      dateTime: shift(start, minutes),
      timeZone,
      date: null as unknown as undefined,
    },
  };
}
