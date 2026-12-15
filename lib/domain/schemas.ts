import { z } from "zod";

export const prioritySchema = z.enum(["low", "medium", "high"]);

export const goalStatusSchema = z.enum([
  "not_started",
  "active",
  "completed",
  "paused",
  "archived",
]);

export const taskStatusSchema = z.enum(["pending", "completed"]);

export const habitRecurrenceSchema = z.enum([
  "daily",
  "weekdays",
  "weekly",
  "custom",
  "flexible",
]);

export const habitTargetPeriodSchema = z.enum(["week", "month", "year"]);

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters long."),
});

export const signupSchema = loginSchema.extend({
  fullName: z
    .string()
    .trim()
    .min(1, "Please enter your name.")
    .max(100, "Name is too long."),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().max(100).nullable().optional(),
  timezone: z.string().trim().min(1),
  daily_task_capacity: z.number().int().min(1).max(50),
});

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1, "Task title is required.").max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  scheduled_date: z.string().nullable().optional(),
  scheduled_time: z.string().nullable().optional(),
  duration_minutes: z.number().int().positive().max(1440).nullable().optional(),
  priority: prioritySchema.default("medium"),
  category_id: z.string().uuid().nullable().optional(),
  goal_id: z.string().uuid().nullable().optional(),
  milestone_id: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
});

export const goalCreateSchema = z.object({
  title: z.string().trim().min(1, "Goal title is required.").max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
  start_date: z.string().nullable().optional(),
  target_date: z.string().nullable().optional(),
  priority: prioritySchema.default("medium"),
  status: goalStatusSchema.default("active"),
  notes: z.string().trim().max(5000).nullable().optional(),
});

export const inboxItemCreateSchema = z.object({
  text: z.string().trim().min(1, "Please enter a thought or task.").max(2000),
  type: z.string().trim().min(1).default("note"),
});

export const milestoneCreateSchema = z.object({
  goal_id: z.string().uuid(),
  title: z.string().trim().min(1, "Milestone title is required.").max(200),
  description: z.string().trim().max(2000).nullable().optional(),
});

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1, "Category name is required.").max(60),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Please pick a valid hex color."),
});

export const habitCreateSchema = z.object({
  title: z.string().trim().min(1, "Habit title is required.").max(150),
  recurrence: habitRecurrenceSchema.default("daily"),
  custom_days: z.array(z.number().int().min(0).max(6)).nullable().optional(),
  target_count: z.number().int().min(1).max(366).nullable().optional(),
  target_period: habitTargetPeriodSchema.nullable().optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type TaskCreateInput = z.infer<typeof taskCreateSchema>;
export type GoalCreateInput = z.infer<typeof goalCreateSchema>;
export type InboxItemCreateInput = z.infer<typeof inboxItemCreateSchema>;
export type MilestoneCreateInput = z.infer<typeof milestoneCreateSchema>;
export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type HabitCreateInput = z.infer<typeof habitCreateSchema>;
