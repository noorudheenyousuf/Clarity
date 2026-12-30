import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { consentUrl, googleConfig } from "@/lib/integrations/google-oauth";

/** Sends the user to Google to allow calendar access. */
export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const config = googleConfig();
  if (!config) return NextResponse.redirect(`${origin}/?calendar=unavailable`);

  const state = randomUUID();
  const response = NextResponse.redirect(
    consentUrl(config, `${origin}/api/calendar/callback`, state)
  );
  response.cookies.set("calendar_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/api/calendar",
    maxAge: 600,
  });
  return response;
}
