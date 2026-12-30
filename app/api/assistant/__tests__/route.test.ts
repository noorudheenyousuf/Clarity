// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "../route";

vi.mock("@/lib/db/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "u" } } }) },
  }),
}));

const send = () =>
  POST(
    new Request("http://test/api/assistant", {
      method: "POST",
      body: JSON.stringify({
        today: "2026-12-30",
        context: "",
        history: [],
        message: "hi",
      }),
    })
  );

const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

describe("assistant route", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("moves to the next model when one is busy", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(answer(503, { error: { message: "busy" } }))
      .mockResolvedValueOnce(
        answer(200, {
          candidates: [{ content: { parts: [{ text: '{"reply":"ok"}' }] } }],
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    const res = await send();
    expect((await res.json()).reply).toBe("ok");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("says why when every model fails", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => answer(404, { error: { message: "not found" } }))
    );
    const res = await send();
    expect((await res.json()).error).toContain("gemini-flash-lite-latest: 404");
  });
});
