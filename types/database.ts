export type Priority = "low" | "medium" | "high";
export type GoalStatus =
  | "not_started"
  | "active"
  | "completed"
  | "paused"
  | "archived";
export type TaskStatus = "pending" | "completed";
export type HabitRecurrence =
  | "daily"
  | "weekdays"
  | "weekly"
  | "custom"
  | "flexible";
export type HabitTargetPeriod = "week" | "month" | "year";

export interface BaseRecord {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Profile extends BaseRecord {
  full_name: string | null;
  avatar_url: string | null;
  timezone: string;
  daily_task_capacity: number;
  google_calendar_connected: boolean;
}

export interface Category extends BaseRecord {
  name: string;
  color: string;
  is_default: boolean;
}

export interface Goal extends BaseRecord {
  title: string;
  description: string | null;
  category_id: string | null;
  start_date: string | null;
  target_date: string | null;
  priority: Priority;
  status: GoalStatus;
  notes: string | null;
}

export interface Milestone extends BaseRecord {
  goal_id: string;
  title: string;
  description: string | null;
  completed: boolean;
  completed_at: string | null;
  order: number;
}

export interface Task extends BaseRecord {
  title: string;
  description: string | null;
  scheduled_date: string | null;
  scheduled_time: string | null;
  duration_minutes: number | null;
  priority: Priority;
  category_id: string | null;
  status: TaskStatus;
  completed_at: string | null;
  goal_id: string | null;
  milestone_id: string | null;
  google_event_id: string | null;
  notes: string | null;
  archived_at: string | null;
}

export interface TaskReschedule extends BaseRecord {
  task_id: string;
  from_date: string | null;
  to_date: string | null;
  at: string;
}

export interface InboxItem extends BaseRecord {
  text: string;
  type: string;
  archived: boolean;
  converted_to: string | null;
}

export interface Habit extends BaseRecord {
  title: string;
  recurrence: HabitRecurrence;
  custom_days: number[] | null;
  target_count?: number | null;
  target_period?: HabitTargetPeriod | null;
  start_date: string;
  archived: boolean;
}

export interface HabitCompletion extends BaseRecord {
  habit_id: string;
  date: string;
}
