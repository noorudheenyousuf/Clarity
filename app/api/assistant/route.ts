import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/db/supabase/server";
import {
  assistantRequestSchema,
  parseReply,
  REPLY_SCHEMA,
  systemPrompt,
  TRANSCRIBE_PROMPT,
} from "@/lib/domain/assistant";

export const maxDuration = 120;

// Tried in turn while the one before is missing, slow or overloaded. The Lite
// models answer quickly; the stronger one is for discussions.
const FAST = [
  process.env.GEMINI_MODEL || "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
  "gemini-flash-latest",
];
const DEEP = [
  process.env.GEMINI_DEEP_MODEL || "gemini-3.8-flash",
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
];

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  // Every failure must reach the app as a message it can show.
  try {
    return await answer(request);
  } catch (err) {
    console.error("Assistant failed", err);
    const reason = err instanceof Error ? err.message : String(err);
    return fail(`The assistant failed (${reason.slice(0, 200)})`, 500);
  }
}

async function answer(request: Request) {
  // Only signed-in users may spend the API key.
  const supabase = await createSupabaseServerClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user) return fail("Sign in to use the assistant.", 401);

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return fail("The assistant is not set up yet: GEMINI_API_KEY is missing.", 503);
  }

  const parsed = assistantRequestSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid message.", 400);
  }
  const { history, message, audio } = parsed.data;
  const deep = Boolean(parsed.data.deep && !audio);

  // A recording is only written out; the text is sent as a message afterwards.
  const body = JSON.stringify(
    audio
      ? {
          systemInstruction: { parts: [{ text: TRANSCRIBE_PROMPT }] },
          contents: [
            {
              role: "user",
              parts: [{ inlineData: { mimeType: "audio/wav", data: audio } }],
            },
          ],
        }
      : {
          systemInstruction: { parts: [{ text: systemPrompt(parsed.data) }] },
          contents: [
            ...history.map((m) => ({
              role: m.role === "user" ? "user" : "model",
              parts: [{ text: m.text }],
            })),
            { role: "user", parts: [{ text: message }] },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: REPLY_SCHEMA,
          },
        }
  );

  let status = 0;
  let detail = "no response";
  const failures: string[] = [];
  // Answer before the platform's own time limit cuts the request off.
  const deadline = Date.now() + (deep ? 100_000 : 50_000);
  for (const [index, model] of (deep ? DEEP : FAST).entries()) {
    const left = deadline - Date.now();
    if (left < 5_000) break;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(
          Math.min(left, deep && index === 0 ? 60_000 : 20_000)
        ),
      }
    ).catch((err: Error) => {
      status = 0;
      detail = err.name === "TimeoutError" ? "timed out" : err.message;
      failures.push(`${model}: ${detail}`);
      console.error("Gemini request failed", model, detail);
      return null;
    });
    if (!res) continue;
    if (res.ok) {
      const json = await res.json();
      const text = (json.candidates?.[0]?.content?.parts ?? [])
        .filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text ?? "")
        .join("");
      if (audio) return NextResponse.json({ text: text.trim() });
      const reply = parseReply(text);
      if (!reply.reply) return fail("No answer came back. Please try again.", 502);
      return NextResponse.json({ ...reply, model });
    }
    status = res.status;
    detail = String(
      (await res.json().catch(() => null))?.error?.message ?? res.statusText
    ).slice(0, 200);
    failures.push(`${model}: ${status}`);
    console.error("Gemini request failed", model, status, detail);
    // A missing, busy or used-up model: the next one may still answer.
    if (status !== 404 && status !== 429 && status < 500) break;
  }

  if (status === 429) {
    return fail("The free limit is used up for now. Try again later.", 429);
  }
  const reason = status ? `${status}: ${detail}` : detail;
  if (status === 400 || status === 403) {
    return fail(`Gemini rejected the request (${reason})`, 502);
  }
  return fail(`The assistant is not reachable (${failures.join("; ")})`, 502);
}
