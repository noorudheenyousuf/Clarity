"use client";

import * as React from "react";

/** Connects Google Calendar so the assistant can read and change events. */
export function CalendarLink() {
  const [state, setState] = React.useState<{
    connected: boolean;
    writable: boolean;
    canConnect: boolean;
    error?: string;
  } | null>(null);

  const load = React.useCallback(() => {
    fetch("/api/calendar")
      .then((res) => res.json())
      .then(setState)
      .catch(() => setState(null));
  }, []);
  React.useEffect(load, [load]);

  async function disconnect() {
    if (!window.confirm("Disconnect the calendar?")) return;
    const res = await fetch("/api/calendar", { method: "DELETE" });
    if (res.ok) load();
    else window.alert("Could not disconnect. Please try again.");
  }

  if (!state) return null;

  return (
    <>
      <p className="mt-5 mb-2 text-[13px] font-medium text-muted-foreground">
        Google Calendar
      </p>
      {(state.connected || state.error) && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-2xl bg-subtle py-1 pr-1 pl-3.5 text-sm">
          <span className="font-semibold">
            {state.error
              ? "Not working"
              : state.writable
                ? "Connected ✓"
                : "Read only"}
          </span>
          <button
            type="button"
            onClick={() => void disconnect()}
            className="min-h-10 px-3 text-sm font-semibold text-danger"
          >
            Disconnect
          </button>
        </div>
      )}
      {!state.writable &&
        (state.canConnect ? (
          // A full page load: Google's screen is outside the app.
          <a
            href="/api/calendar/connect"
            className="flex min-h-12 items-center justify-center rounded-2xl bg-accent text-sm font-semibold text-white"
          >
            Connect Google Calendar
          </a>
        ) : (
          <p className="text-xs text-muted-foreground">
            Not set up on the server yet.
          </p>
        ))}
      {state.error && (
        <p role="alert" className="mt-1 text-sm text-danger">
          {state.error}
        </p>
      )}
    </>
  );
}
