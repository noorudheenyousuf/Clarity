// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isCalendarFeedUrl, upcomingEvents } from "../calendar";

const ics = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VTIMEZONE
TZID:Asia/Kolkata
BEGIN:STANDARD
TZOFFSETFROM:+0530
TZOFFSETTO:+0530
DTSTART:19700101T000000
END:STANDARD
END:VTIMEZONE
BEGIN:VEVENT
UID:a
SUMMARY:ആദർശ ക്ലാസ്
DTSTART;TZID=Asia/Kolkata:20270104T080000
RRULE:FREQ=DAILY;COUNT=3
END:VEVENT
BEGIN:VEVENT
UID:a
SUMMARY:moved class
RECURRENCE-ID;TZID=Asia/Kolkata:20270105T080000
DTSTART;TZID=Asia/Kolkata:20270105T100000
END:VEVENT
BEGIN:VEVENT
UID:b
SUMMARY:holiday
DTSTART;VALUE=DATE:20270108
END:VEVENT
BEGIN:VEVENT
UID:c
SUMMARY:long ago
DTSTART:20200101T000000Z
END:VEVENT
END:VCALENDAR`.replace(/\n/g, "\r\n");

describe("calendar feed", () => {
  it("lists repeats, moved occurrences and all-day events in range", () => {
    const events = upcomingEvents(
      ics,
      new Date("2026-12-30T00:00:00Z"),
      new Date("2027-02-28T00:00:00Z")
    );
    expect(events.map((e) => [e.title, e.start])).toEqual([
      ["ആദർശ ക്ലാസ്", "2027-01-04T02:30:00.000Z"],
      ["moved class", "2027-01-05T04:30:00.000Z"],
      ["ആദർശ ക്ലാസ്", "2027-01-06T02:30:00.000Z"],
      ["holiday", "2027-01-08"],
    ]);
  });

  it("only accepts Google's iCal address", () => {
    expect(
      isCalendarFeedUrl(
        "https://calendar.google.com/calendar/ical/x%40gmail.com/private-1/basic.ics"
      )
    ).toBe(true);
    expect(isCalendarFeedUrl("http://169.254.169.254/basic.ics")).toBe(false);
  });
});
