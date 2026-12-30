"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  ArrowUp,
  Menu,
  Mic,
  Sparkle,
  Square,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import {
  ASSISTANT_NAME,
  type AssistantReply,
} from "@/lib/domain/assistant";
import {
  buildContext,
  resolveActions,
  type Action,
} from "@/lib/domain/assistant-actions";
import {
  completedDay,
  completedItems,
  isTopicEntry,
  openItems,
} from "@/lib/domain/completed";
import { addDaysToDateString } from "@/lib/domain/dates";
import { applyGoalOrder } from "@/lib/domain/goal-order";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { useRunActions } from "@/components/features/assistant/use-run-actions";
import { ChatDrawer } from "@/components/features/assistant/chat-drawer";
import {
  eventWhen,
  useCalendarEvents,
} from "@/components/features/assistant/use-calendar-events";
import { useChats } from "@/components/features/assistant/use-chats";
import { useDailyBrief } from "@/components/features/assistant/use-daily-brief";
import { useRecorder } from "@/components/features/assistant/use-recorder";
import { TaskRow } from "@/components/features/task-row";
import { FocusTaskSheet } from "@/components/features/tasks/focus-task-sheet";
import { PlainTextInput } from "@/components/ui/plain-text-input";
import type { Task } from "@/types";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  actions?: Action[];
  /** Set once the proposed changes were agreed to or turned down. */
  answered?: "done" | "dismissed";
  /** The smart model was asked but only the fast one answered. */
  quick?: boolean;
}

const SUGGESTIONS = [
  { label: "ഇന്ന് എന്ത് ചെയ്യണം?", message: "ഇന്ന് എന്ത് ചെയ്യണം?" },
  {
    label: "ആഴ്ചയിലെ വിലയിരുത്തൽ",
    message:
      "ഈ ആഴ്ചയിലെ വിലയിരുത്തൽ തരൂ: എന്ത് തീർത്തു, എന്ത് നീണ്ടുപോകുന്നു, അടുത്ത ആഴ്ച എന്തിൽ ശ്രദ്ധിക്കണം?",
  },
];

const shortDate = (value: string) =>
  format(new Date(`${value}T00:00:00`), "EEE, d MMM");

export function AssistantWorkspace() {
  const {
    loading,
    tasks,
    milestones,
    goals,
    goalOrder,
    inboxItems,
    profile,
    userName,
    userEmail,
    todayStr,
    memories,
  } = useClarity();
  const run = useRunActions();
  const calendar = useCalendarEvents(userEmail);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [drawer, setDrawer] = React.useState(false);
  const [smart, setSmart] = React.useState(true);
  const [draft, setDraft] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [writing, setWriting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null);
  const endRef = React.useRef<HTMLDivElement>(null);

  // Conversations stay on this device only.
  const { chats, currentId, messages, update, open: openChat, startNew, remove } =
    useChats<Message>(loading ? null : (userEmail ?? "local"));
  const closeDrawer = React.useCallback(() => setDrawer(false), []);

  // Says how the trip to Google's permission screen went.
  React.useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("calendar");
    if (!result) return;
    window.history.replaceState(null, "", window.location.pathname);
    if (result === "connected") setNotice("Google Calendar connected ✓");
    else setError("Google Calendar was not connected. Please try again.");
  }, []);

  React.useEffect(() => {
    setSmart(localStorage.getItem("clarity_assistant_mode") !== "fast");
  }, []);
  const changeMode = () => {
    localStorage.setItem("clarity_assistant_mode", smart ? "fast" : "smart");
    setSmart(!smart);
  };

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [currentId, messages.length, busy]);

  const open = openItems(tasks, milestones, applyGoalOrder(goals, goalOrder));
  const today = open.filter(
    (t) => t.scheduled_date !== null && t.scheduled_date <= todayStr
  );
  const name = profile?.full_name?.trim() || userName?.trim() || "";

  function context() {
    const goalName = (id: string | null) =>
      goals.find((g) => g.id === id)?.title;
    return buildContext({
      memories,
      events: calendar.events.map((e) => ({
        id: e.id,
        title: e.title,
        when: eventWhen(e),
      })),
      canEditEvents: calendar.writable,
      tasks: open
        .filter((t) => !isTopicEntry(t))
        .map((t) => ({
          id: t.id,
          title: t.title,
          date: t.scheduled_date,
          goal: goalName(t.goal_id),
        })),
      goals: applyGoalOrder(goals, goalOrder)
        .filter((g) => !g.deleted_at && g.status !== "archived")
        .map((g) => ({
          id: g.id,
          title: g.title,
          topics: milestones
            .filter(
              (m) => m.goal_id === g.id && !m.completed && !m.deleted_at
            )
            .sort((a, b) => a.order - b.order),
        })),
      ideas: inboxItems
        .filter((i) => !i.archived && !i.deleted_at)
        .map((i) => ({ id: i.id, title: i.text })),
      done: completedItems(tasks, milestones, goals)
        .map((t) => ({
          title: t.title,
          day: completedDay(t, profile?.timezone) ?? "",
        }))
        .filter((t) => t.day >= addDaysToDateString(todayStr, -6))
        .sort((a, b) => b.day.localeCompare(a.day))
        .map((t) => `${t.title} (${t.day})`),
    });
  }

  async function ask<T>(body: object): Promise<T> {
    const res = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ today: todayStr, ...body }),
    });
    const data = (await res.json().catch(() => null)) as
      | (T & { error?: string })
      | null;
    if (!res.ok || !data) {
      throw new Error(
        data?.error ?? `Something went wrong (HTTP ${res.status}).`
      );
    }
    return data;
  }

  /** Puts what was said into the message box, to be checked and sent. */
  async function writeOut(audio: string) {
    setWriting(true);
    setError(null);
    try {
      const { text } = await ask<{ text: string }>({
        audio,
        context: "",
        history: [],
      });
      if (!text) throw new Error("Nothing was heard. Please try again.");
      setDraft((prev) => (prev ? `${prev} ${text}` : text));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please retry.");
    } finally {
      setWriting(false);
    }
  }

  const { brief, loading: briefing } = useDailyBrief(
    // Wait for the calendar so that the brief can mention it.
    loading || !calendar.ready ? null : (userEmail ?? "local"),
    todayStr,
    async (message) => {
      const data = await ask<AssistantReply>({
        message,
        name,
        context: context().text,
        history: [],
      });
      return data.reply;
    }
  );

  async function send(message: string) {
    if (busy || loading) return;
    setBusy(true);
    setError(null);
    const history = messages
      .slice(-20)
      // Tell the model what became of its earlier proposals.
      .map(({ role, text, actions, answered }) => ({
        role,
        text: (actions?.length
          ? `${text}\n[proposed: ${actions.map((a) => a.label).join("; ")}. User ${
              answered === "done"
                ? "agreed, it is done"
                : answered === "dismissed"
                  ? "said no"
                  : "has not answered"
            }]`
          : text
        ).slice(0, 4000),
      }));
    const id = crypto.randomUUID();
    // The answer belongs to this chat even if another one is opened meanwhile.
    const chatId = currentId;
    update(chatId, (prev) => [...prev, { id, role: "user", text: message }]);
    setDraft("");
    try {
      const { text, refs } = context();
      const data = await ask<AssistantReply & { model?: string }>({
        message,
        deep: smart,
        name,
        context: text,
        history,
      });
      update(chatId, (prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.reply,
          actions: resolveActions(data.actions, refs, shortDate, {
            today: todayStr,
            message,
            canEditEvents: calendar.writable,
          }),
          quick: smart && data.model?.includes("lite"),
        },
      ]);
    } catch (err) {
      // Take the unanswered message back so it can be sent again.
      update(chatId, (prev) => prev.filter((m) => m.id !== id));
      setDraft(message);
      setError(err instanceof Error ? err.message : "Please retry.");
    } finally {
      setBusy(false);
    }
  }

  const { recording, toggle } = useRecorder(
    (audio) => void writeOut(audio),
    setError
  );

  const answer = (id: string, answered: Message["answered"]) =>
    update(currentId, (prev) =>
      prev.map((m) => (m.id === id ? { ...m, answered } : m))
    );

  async function agree(message: Message) {
    const actions = message.actions ?? [];
    if (
      actions.some((a) => a.type.startsWith("delete_")) &&
      !window.confirm("Delete for good? This cannot be undone.")
    ) {
      return;
    }
    answer(message.id, "done");
    setError(null);
    try {
      await run(actions);
    } catch (err) {
      answer(message.id, undefined);
      setError(err instanceof Error ? err.message : "Could not save that.");
    } finally {
      if (actions.some((a) => a.type.endsWith("_event"))) calendar.reload();
    }
  }

  function speak(text: string) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = /[\u0D00-\u0D7F]/.test(text) ? "ml-IN" : "en-IN";
    window.speechSynthesis.speak(utterance);
  }

  const submit = () => {
    if (draft.trim()) void send(draft.trim());
  };
  const round =
    "focus-card flex h-11 w-11 shrink-0 items-center justify-center";

  return (
    <div className="w-full min-w-0">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-background px-5 pt-[calc(1.1rem+env(safe-area-inset-top))] pb-3 md:px-0">
        <button
          type="button"
          aria-label="Chats"
          aria-haspopup="dialog"
          onClick={() => setDrawer(true)}
          className={round}
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase">
            {format(new Date(`${todayStr}T00:00:00`), "EEEE, d MMMM")}
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            {ASSISTANT_NAME}
          </h1>
        </div>
        <Link href="/" aria-label="Close assistant" className={round}>
          <X className="h-5 w-5" />
        </Link>
      </header>

      <div className="flex flex-col gap-3 px-5 pt-2 pb-48 md:px-0">
        <div className="focus-card p-4">
          <p className="text-base font-bold">
            ഹലോ{name ? `, ${name}` : ""}!
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {today.length > 0
              ? `ഇന്ന് ${today.length} കാര്യങ്ങൾ ബാക്കിയുണ്ട്.`
              : "ഇന്നത്തേക്ക് ഒന്നും ബാക്കിയില്ല."}
          </p>
          {(brief || briefing) && (
            <p
              dir="auto"
              className="mt-3 rounded-2xl bg-subtle px-4 py-3 text-sm whitespace-pre-wrap"
            >
              {brief ?? "ഇന്നത്തെ brief തയ്യാറാക്കുന്നു…"}
            </p>
          )}
          {today.length > 0 && (
            <div className="mt-3 space-y-2">
              {today.slice(0, 4).map((task) => (
                <TaskRow key={task.id} task={task} onOpen={setSelectedTask} />
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Your tasks, goals, ideas, calendar events, remembered notes and
            messages are sent to Google Gemini. On the
            free tier Google may use and review them, so leave out private
            details.
          </p>
        </div>

        {messages.map((m) =>
          m.role === "user" ? (
            <p
              key={m.id}
              dir="auto"
              className="max-w-[85%] self-end rounded-[20px] rounded-br-md bg-accent px-4 py-2.5 text-sm whitespace-pre-wrap text-white"
            >
              {m.text}
            </p>
          ) : (
            <div key={m.id} className="focus-card p-4 text-sm">
              <p dir="auto" className="whitespace-pre-wrap">
                {m.text}
              </p>
              {m.actions && m.actions.length > 0 && (
                <>
                  <ul className="mt-3 space-y-2">
                    {m.actions.map((a, i) => (
                      <li
                        key={i}
                        dir="auto"
                        className={cn(
                          "flex min-h-[48px] items-center rounded-2xl border px-4 py-2 font-semibold break-words",
                          a.type.startsWith("delete_")
                            ? "border-danger/40 text-danger"
                            : "border-border"
                        )}
                      >
                        {a.label}
                      </li>
                    ))}
                  </ul>
                  {m.answered ? (
                    <p className="mt-2 text-xs font-semibold text-muted-foreground">
                      {m.answered === "done" ? "Done ✓" : "Not changed"}
                    </p>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => void agree(m)}
                        className={cn(
                          "min-h-[44px] flex-1 rounded-full font-semibold text-white",
                          m.actions.some((a) => a.type.startsWith("delete_"))
                            ? "bg-danger"
                            : "bg-accent"
                        )}
                      >
                        ശരി
                      </button>
                      <button
                        type="button"
                        onClick={() => answer(m.id, "dismissed")}
                        className="min-h-[44px] flex-1 rounded-full bg-subtle font-semibold text-muted-foreground"
                      >
                        വേണ്ട
                      </button>
                    </div>
                  )}
                </>
              )}
              {m.quick && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Answered by the fast model.
                </p>
              )}
              <button
                type="button"
                aria-label="Read aloud"
                onClick={() => speak(m.text)}
                className="mt-2 -mb-2 flex h-9 w-9 items-center justify-center text-muted-foreground"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          )
        )}
        {busy && (
          <p role="status" className="text-sm text-muted-foreground">
            Thinking…
          </p>
        )}
        <div ref={endRef} className="scroll-mb-48" />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 bg-background px-4 pt-2 pb-[calc(12px+env(safe-area-inset-bottom,0px))] md:left-auto md:mx-auto md:max-w-xl">
        {notice && (
          <p role="status" className="text-center text-sm text-success">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="mb-2 px-1 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="mb-2 flex gap-2 overflow-x-auto">
          <button
            type="button"
            aria-pressed={smart}
            aria-label={smart ? "Smart model" : "Fast model"}
            onClick={changeMode}
            className="focus-card flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
          >
            {smart ? (
              <Sparkle className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Zap className="h-3.5 w-3.5 text-primary" />
            )}
            {smart ? "Smart" : "Fast"}
          </button>
          {SUGGESTIONS.map((s) => (
            <button
              key={s.label}
              type="button"
              disabled={busy}
              onClick={() => void send(s.message)}
              className="focus-card shrink-0 px-3.5 py-2 text-xs font-semibold text-primary"
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="focus-card flex items-end gap-2 py-2 pr-2 pl-4">
          <PlainTextInput
            aria-label="Message"
            placeholder={
              recording
                ? "Listening… tap ■ when done"
                : writing
                  ? "Writing what you said…"
                  : "Message…"
            }
            value={draft}
            onChange={setDraft}
            onEnter={submit}
            maxLength={4000}
            className="max-h-32 min-h-[44px] flex-1 overflow-y-auto py-3 text-sm break-words whitespace-pre-wrap focus-visible:!outline-none"
          />
          <button
            type="button"
            disabled={busy || writing}
            aria-label={
              draft.trim()
                ? "Send"
                : recording
                  ? "Stop recording"
                  : "Record voice message"
            }
            onClick={draft.trim() && !recording ? submit : toggle}
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-50",
              recording ? "bg-danger" : "bg-accent"
            )}
          >
            {recording ? (
              <Square className="h-4 w-4" />
            ) : draft.trim() ? (
              <ArrowUp className="h-5 w-5" strokeWidth={2.5} />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {drawer && (
        <ChatDrawer
          chats={chats}
          currentId={currentId}
          onClose={closeDrawer}
          onNew={() => {
            startNew();
            setError(null);
            setDrawer(false);
          }}
          onOpen={(id) => {
            openChat(id);
            setError(null);
            setDrawer(false);
          }}
          onDelete={remove}
        />
      )}

      <FocusTaskSheet
        open={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        task={selectedTask}
      />
    </div>
  );
}
