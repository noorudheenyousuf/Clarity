import { NextResponse, type NextRequest } from "next/server";
import { calendarConnection } from "@/lib/db/calendar-connection";
import {
  CALENDAR_SCOPE,
  exchangeCode,
  googleConfig,
  seal,
} from "@/lib/integrations/google-oauth";

/** Google returns here; the refresh token is kept, encrypted. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const done = (result: string) => {
    const response = NextResponse.redirect(
      `${origin}/assistant?calendar=${result}`
    );
    response.cookies.delete({ name: "calendar_state", path: "/api/calendar" });
    return response;
  };

  const config = googleConfig();
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  if (!config || !code) return done("cancelled");
  // Only an answer to a request this browser started is accepted.
  if (!state || state !== request.cookies.get("calendar_state")?.value) {
    return done("failed");
  }

  try {
    const saved = await calendarConnection();
    const data = await exchangeCode(
      config,
      code,
      `${origin}/api/calendar/callback`
    );
    if (!saved || !data.refresh_token) return done("failed");
    // The user can untick the permission on Google's screen.
    if (!data.scope?.split(" ").includes(CALENDAR_SCOPE)) return done("denied");

    const { error } = await saved.supabase.from("calendar_feeds").upsert({
      refresh_token: seal(data.refresh_token, config.secret),
      updated_at: new Date().toISOString(),
    });
    return done(error ? "failed" : "connected");
  } catch (err) {
    console.error("Calendar connect failed", err instanceof Error ? err.message : "");
    return done("failed");
  }
}
