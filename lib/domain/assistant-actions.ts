/** Changes the assistant may propose; each one is run only after a yes. */
export const ACTION_TYPES = [
  "add_task",
  "update_task",
  "complete_task",
  "delete_task",
  "swap_task",
  "add_goal",
  "add_topic",
  "complete_topic",
  "move_goal_top",
  "add_idea",
  "idea_to_task",
  "remember",
  "forget",
  "add_event",
  "update_event",
  "delete_event",
] as const;

export type ActionType = (typeof ACTION_TYPES)[number];

/** An action as the model writes it, pointing at items by short reference. */
export interface RawAction {
  type: ActionType;
  ref?: string;
  /** swap_task: the task or topic to bring into today. */
  with?: string;
  title?: string;
  /** YYYY-MM-DD, or "none" to clear the date. */
  date?: string;
  topics?: string[];
  /** Calendar events: HH:MM and length. */
  time?: string;
  minutes?: number;
}

export interface Action {
  type: ActionType;
  /** Database id of the item acted on; memory text for "forget". */
  id?: string;
  title?: string;
  /** null clears the date; undefined leaves it alone. */
  date?: string | null;
  topics?: string[];
  /** swap_task: what comes into today. */
  withId?: string;
  withKind?: "task" | "topic";
  time?: string;
  minutes?: number;
  /** The line shown to the user before they agree. */
  label: string;
}

export interface Item {
  id: string;
  title: string;
  /** YYYY-MM-DD; only tasks have one. */
  date?: string | null;
}

export interface AssistantData {
  tasks: (Item & { date: string | null; goal?: string })[];
  goals: (Item & { topics: Item[] })[];
  ideas: Item[];
  memories: string[];
  done: string[];
  /** Upcoming calendar events; with an id they can be changed. */
  events?: { id?: string; title: string; when: string }[];
  canEditEvents?: boolean;
}

export const MAX_MEMORIES = 15;
export const MAX_MEMORY_LENGTH = 100;

/** The data as text for the model, plus what each short reference stands for. */
export function buildContext(data: AssistantData) {
  const refs = new Map<string, Item>();
  const ref = (prefix: string, index: number, item: Item) => {
    const key = `${prefix}${index + 1}`;
    refs.set(key, item);
    return key;
  };
  let topic = 0;

  const lines = [
    "ABOUT THE USER (their likes and habits):",
    ...data.memories.map(
      (text, i) => `${ref("p", i, { id: text, title: text })}: ${text}`
    ),
    `CALENDAR, NEXT 60 DAYS (${data.canEditEvents ? "can be changed" : "read only"}):`,
    ...(data.events ?? []).slice(0, 60).map((e, i) => {
      const key =
        data.canEditEvents && e.id
          ? `${ref("e", i, { id: e.id, title: e.title })}:`
          : "-";
      return `${key} ${e.when} · ${e.title}`;
    }),
    "PENDING TASKS:",
    ...data.tasks
      .slice(0, 60)
      .map(
        (t, i) =>
          `${ref("t", i, t)}: ${t.title}${t.date ? ` (${t.date})` : ""}${
            t.goal ? ` [goal: ${t.goal}]` : ""
          }`
      ),
    "GOALS AND THEIR UNFINISHED TOPICS:",
    ...data.goals
      .slice(0, 20)
      .flatMap((g, i) => [
        `${ref("g", i, g)}: ${g.title}`,
        ...g.topics
          .slice(0, 15)
          .map((m) => `  ${ref("m", topic++, m)}: ${m.title}`),
      ]),
    "IDEAS:",
    ...data.ideas
      .slice(0, 20)
      .map((idea, i) => `${ref("i", i, idea)}: ${idea.title}`),
    `DONE IN THE LAST 7 DAYS (${data.done.length}):`,
    ...data.done.slice(0, 30).map((title) => `- ${title}`),
  ];

  return { text: lines.join("\n").slice(0, 12_000), refs };
}

/** Which kind of reference each action needs. */
const NEEDS: Partial<Record<ActionType, string>> = {
  update_task: "t",
  swap_task: "t",
  complete_task: "t",
  delete_task: "t",
  add_topic: "g",
  complete_topic: "m",
  move_goal_top: "g",
  idea_to_task: "i",
  forget: "p",
  update_event: "e",
  delete_event: "e",
};

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

// Deleting and renaming need the user's own word for it.
const DELETE_WORDS = /delet|remove|ഡില|കളഞ്ഞ|കളയ|മായ്/i;
const RENAME_WORDS = /name|spelling|പേര|തിരുത്ത/i;

/** What can take a task's place: the model's pick, else another day's task or a topic. */
function replacement(
  out: Item,
  pick: string | undefined,
  refs: ReadonlyMap<string, Item>,
  today: string
): [string, Item] | undefined {
  const usable = ([key, item]: [string, Item]) =>
    (key.startsWith("t") || key.startsWith("m")) &&
    item.id !== out.id &&
    item.title !== out.title &&
    !(item.date && item.date <= today);
  const all = [...refs].filter(usable);
  return (
    all.find(([key]) => key === pick) ??
    all.find(([key]) => key.startsWith("t")) ??
    all[0]
  );
}

/** Turns model output into actions on real items, dropping anything unclear. */
export function resolveActions(
  raw: RawAction[],
  refs: ReadonlyMap<string, Item>,
  formatDate: (date: string) => string,
  {
    today,
    message,
    canEditEvents = false,
  }: { today: string; message: string; canEditEvents?: boolean }
): Action[] {
  return raw.slice(0, 8).flatMap((a): Action[] => {
    const prefix = NEEDS[a.type];
    const item =
      prefix && a.ref?.startsWith(prefix) ? refs.get(a.ref) : undefined;
    if (prefix && !item) return [];
    if (a.type.startsWith("delete_") && !DELETE_WORDS.test(message)) return [];
    if (a.type.endsWith("_event") && !canEditEvents) return [];

    let title = a.title?.trim().slice(0, 200) || undefined;
    if (a.type.startsWith("update_") && !RENAME_WORDS.test(message)) {
      title = undefined;
    }
    const date =
      a.date === "none" ? null : a.date && isDate(a.date) ? a.date : undefined;
    const when = date ? ` · ${formatDate(date)}` : "";
    const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(a.time ?? "")
      ? a.time
      : undefined;
    const minutes =
      a.minutes && a.minutes >= 5 && a.minutes <= 1440
        ? Math.round(a.minutes)
        : undefined;
    const clock = `${time ? ` ${time}` : ""}${minutes ? ` (${minutes} min)` : ""}`;
    const action = (label: string, rest: Partial<Action> = {}): Action[] => [
      { type: a.type, id: item?.id, label, ...rest },
    ];

    switch (a.type) {
      case "add_task":
        return title
          ? action(`New task: ${title}${when}`, { title, date: date ?? null })
          : [];
      case "update_task": {
        if ((!title || title === item!.title) && date === undefined) return [];
        const changes = [
          title && title !== item!.title ? `rename to "${title}"` : "",
          date === null ? "clear date" : date ? formatDate(date) : "",
        ].filter(Boolean);
        return action(`${item!.title} → ${changes.join(", ")}`, {
          title,
          date,
        });
      }
      case "swap_task": {
        const found = replacement(item!, a.with, refs, today);
        if (!found) return [];
        const [key, next] = found;
        return action(`Today: ${next.title} · Tomorrow: ${item!.title}`, {
          withId: next.id,
          withKind: key.startsWith("m") ? "topic" : "task",
        });
      }
      case "complete_task":
      case "complete_topic":
        return action(`Mark done: ${item!.title}`);
      case "delete_task":
        return action(`Delete: ${item!.title}`);
      case "add_goal": {
        const topics = (a.topics ?? [])
          .map((t) => t.trim().slice(0, 200))
          .filter(Boolean)
          .slice(0, 10);
        return title
          ? action(
              `New goal: ${title}${topics.length ? ` (${topics.join(", ")})` : ""}`,
              { title, topics }
            )
          : [];
      }
      case "add_topic":
        return title
          ? action(`New topic in ${item!.title}: ${title}`, { title })
          : [];
      case "move_goal_top":
        return action(`Move goal to the top: ${item!.title}`);
      case "add_idea":
        return title ? action(`New idea: ${title}`, { title }) : [];
      case "idea_to_task":
        return action(`Idea to task: ${item!.title}${when}`, {
          title: title ?? item!.title.slice(0, 200),
          date: date ?? null,
        });
      case "remember": {
        const text = title?.slice(0, MAX_MEMORY_LENGTH);
        return text ? action(`Remember: ${text}`, { title: text }) : [];
      }
      case "forget":
        return action(`Forget: ${item!.title}`);
      case "add_event":
        return title && date
          ? action(`Calendar: ${title}${when}${clock || " (all day)"}`, {
              title,
              date,
              time,
              minutes,
            })
          : [];
      case "update_event": {
        const renamed = title && title !== item!.title ? title : undefined;
        if (!renamed && !date && !time && !minutes) return [];
        const changes = [
          renamed ? `rename to "${renamed}"` : "",
          `${date ? formatDate(date) : ""}${clock}`.trim(),
        ].filter(Boolean);
        return action(`Calendar: ${item!.title} → ${changes.join(", ")}`, {
          title: renamed,
          date: date ?? undefined,
          time,
          minutes,
        });
      }
      case "delete_event":
        return action(`Delete from calendar: ${item!.title}`);
      default:
        return [];
    }
  });
}
