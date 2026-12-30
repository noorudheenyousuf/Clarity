"use client";

import * as React from "react";

const PROMPT =
  "Give me today's brief in at most four short lines: what matters today (including anything overdue or in my calendar) and one suggestion. Propose no actions. Write it in Malayalam.";

/** A short summary of the day, asked for once a day and kept on this device. */
export function useDailyBrief(
  account: string | null,
  today: string,
  fetchBrief: (prompt: string) => Promise<string>
) {
  const [brief, setBrief] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const request = React.useRef(fetchBrief);
  request.current = fetchBrief;
  const asked = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!account) return;
    const key = `clarity_brief_v1:${account}`;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      if (saved?.date === today) {
        setBrief(saved.text);
        return;
      }
    } catch {
      // A broken entry is simply replaced.
    }
    if (asked.current === `${key}:${today}`) return;
    asked.current = `${key}:${today}`;
    setLoading(true);
    request
      .current(PROMPT)
      .then((text) => {
        setBrief(text);
        localStorage.setItem(key, JSON.stringify({ date: today, text }));
      })
      // The greeting stands on its own when there is no brief.
      .catch(() => setBrief(null))
      .finally(() => setLoading(false));
  }, [account, today]);

  return { brief, loading };
}
