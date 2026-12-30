import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

/** Read and change events, nothing else in the Google account. */
export const CALENDAR_SCOPE =
  "https://www.googleapis.com/auth/calendar.events";

const TOKEN_URL = "https://oauth2.googleapis.com/token";

/** Server-only settings; null until they are added. */
export function googleConfig() {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  return id && secret ? { id, secret } : null;
}
type Config = NonNullable<ReturnType<typeof googleConfig>>;

export function consentUrl(config: Config, redirectUri: string, state: string) {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: config.id,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: CALENDAR_SCOPE,
    // Both are needed to be given a refresh token.
    access_type: "offline",
    prompt: "consent",
    state,
  }).toString();
  return url.toString();
}

async function token(config: Config, fields: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      client_id: config.id,
      client_secret: config.secret,
      ...fields,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status})`);
  return (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    scope?: string;
  };
}

export const exchangeCode = (
  config: Config,
  code: string,
  redirectUri: string
) =>
  token(config, {
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  });

export async function accessToken(config: Config, refreshToken: string) {
  const data = await token(config, {
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
  if (!data.access_token) throw new Error("Google sign-in failed");
  return data.access_token;
}

export async function revokeToken(refreshToken: string) {
  await fetch("https://oauth2.googleapis.com/revoke", {
    method: "POST",
    body: new URLSearchParams({ token: refreshToken }),
    signal: AbortSignal.timeout(8000),
  });
}

// The refresh token is stored encrypted, so it is useless to anyone who reads
// the row without the server's secret.
const key = (secret: string) =>
  createHash("sha256").update(`calendar-token:${secret}`).digest();

export function seal(text: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(secret), iv);
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

export function unseal(sealed: string, secret: string) {
  const data = Buffer.from(sealed, "base64");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    key(secret),
    data.subarray(0, 12)
  );
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([
    cipher.update(data.subarray(28)),
    cipher.final(),
  ]).toString("utf8");
}
