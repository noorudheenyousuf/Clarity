import { describe, expect, it } from "vitest";
import { eventTimes } from "../calendar-times";

const timeZone = "Asia/Kolkata";
const timed = {
  start: { dateTime: "2027-01-04T08:00:00+05:30" },
  end: { dateTime: "2027-01-04T09:30:00+05:30" },
};

describe("calendar event times", () => {
  it("makes a timed or an all-day event", () => {
    expect(
      eventTimes({ date: "2026-12-31", time: "23:30", timeZone })?.end.dateTime
    ).toBe("2027-01-01T00:30:00");
    expect(eventTimes({ date: "2026-12-31", timeZone })?.end.date).toBe(
      "2027-01-01"
    );
  });

  it("keeps the time or the day that is not being changed", () => {
    const moved = eventTimes({ date: "2027-01-06", timeZone }, timed)!;
    expect([moved.start.dateTime, moved.end.dateTime]).toEqual([
      "2027-01-06T08:00:00",
      "2027-01-06T09:30:00",
    ]);
    expect(eventTimes({ time: "10:00", timeZone }, timed)?.end.dateTime).toBe(
      "2027-01-04T11:30:00"
    );
  });

  it("leaves the times alone when only the name changes", () => {
    expect(eventTimes({ timeZone }, timed)).toBeNull();
  });
});
