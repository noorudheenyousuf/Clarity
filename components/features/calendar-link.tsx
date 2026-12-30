"use client";

import * as React from "react";
import { createSupabaseBrowserClient } from "@/lib/db/supabase/client";
import { isCalendarFeedUrl } from "@/lib/domain/calendar";
import { PlainTextInput } from "@/components/ui/plain-text-input";

/** Connects Google Calendar (read only) through its private iCal address. */
export function CalendarLink() {
  const [connected, setConnected] = React.useState<boolean | null>(null);
  const [url, setUrl] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    void createSupabaseBrowserClient()
      ?.from("calendar_feeds")
      .select("user_id")
      .maybeSingle()
      .then(({ data }) => setConnected(Boolean(data)));
  }, []);

  async function save() {
    const value = url.trim();
    if (!isCalendarFeedUrl(value)) {
      setError("Paste the “Secret address in iCal format” (ends in basic.ics).");
      return;
    }
    setError(null);
    const res = await createSupabaseBrowserClient()
      ?.from("calendar_feeds")
      .upsert({ url: value, updated_at: new Date().toISOString() });
    if (!res || res.error) {
      setError("Could not save. Please try again.");
      return;
    }
    setUrl("");
    setConnected(true);
  }

  async function disconnect() {
    if (!window.confirm("Disconnect the calendar?")) return;
    const supabase = createSupabaseBrowserClient();
    const user = (await supabase?.auth.getUser())?.data.user;
    if (!supabase || !user) return;
    const res = await supabase
      .from("calendar_feeds")
      .delete()
      .eq("user_id", user.id);
    if (res.error) setError("Could not disconnect. Please try again.");
    else setConnected(false);
  }

  if (connected === null) return null;

  return (
    <>
      <p className="mt-5 mb-2 text-[13px] font-medium text-muted-foreground">
        Google Calendar (the assistant can read it)
      </p>
      {connected ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-subtle py-1 pr-1 pl-3.5 text-sm">
          <span className="font-semibold text-success">Connected ✓</span>
          <button
            type="button"
            onClick={() => void disconnect()}
            className="min-h-10 px-3 text-sm font-semibold text-danger"
          >
            Disconnect
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 rounded-2xl border border-border py-1 pr-1 pl-3.5">
            <PlainTextInput
              aria-label="Calendar secret address"
              placeholder="Paste the secret iCal address"
              value={url}
              onChange={setUrl}
              onEnter={() => void save()}
              className="flex-1 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => void save()}
              className="min-h-10 px-3 text-sm font-semibold text-primary"
            >
              Save
            </button>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            On a computer: Google Calendar → Settings → your calendar →
            Integrate calendar → Secret address in iCal format. Keep it private.
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}
