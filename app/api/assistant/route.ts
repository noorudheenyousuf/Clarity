import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/db/supabase/server";
import {
  assistantRequestSchema,
  parseReply,
  REPLY_SCHEMA,
  systemPrompt,
} from "@/lib/domain/assistant";

export const maxDuration = 60;

// Each is tried in turn while the one before is missing or overloaded.
const MODELS = [
  process.env.GEMINI_MODEL || "gemini-3.8-flash",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
];

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

export async function POST(request: Request) {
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

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: systemPrompt(parsed.data) }] },
    contents: [
      ...history.map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text }],
      })),
      {
        role: "user",
        parts: [
          ...(message ? [{ text: message }] : []),
          ...(audio
            ? [{ inlineData: { mimeType: "audio/wav", data: audio } }]
            : []),
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: REPLY_SCHEMA,
    },
  });

  let status = 0;
  let detail = "no response";
  for (const model of MODELS) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
      }
    ).catch(() => null);
    if (!res) continue;
    if (res.ok) {
      const json = await res.json();
      const text = (json.candidates?.[0]?.content?.parts ?? [])
        .filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text ?? "")
        .join("");
      const reply = parseReply(text);
      if (!reply.reply) return fail("No answer came back. Please try again.", 502);
      return NextResponse.json(reply);
    }
    status = res.status;
    detail = String(
      (await res.json().catch(() => null))?.error?.message ?? res.statusText
    ).slice(0, 200);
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
  return fail(`The assistant is not reachable (${reason})`, 502);
}
