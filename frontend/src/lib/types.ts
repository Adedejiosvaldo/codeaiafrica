export type Status = "pending" | "accepted" | "waitlisted" | "rejected";

export interface PublicConfig {
  cohort_name: string;
  applications_open: boolean;
  applications_close: string;
  places: number;
  labs_required: number;
  demo_day: string;
  start_date: string;
  contact_email: string;
  /** The commitment fee, or null when joining is free */
  fee: { student: number; working: number; days: number; use: string } | null;
}

export interface Week {
  week: number;
  title: string;
  kind: "lab" | "link" | "code";
  where: string;
  summary: string;
  prompt?: string;
  notebook?: string;
  minutes: number;
  objectives: string[];
  phase: "How LLMs work" | "Agents" | "Make it yours";
}

export interface LearnerWeek extends Week {
  done: boolean;
  interactive: boolean;
  /** Written steps for the weeks without a lab (10 to 12) */
  guide: { title: string; body: string }[];
  recap_score: number | null;
  recording_url: string;
  session_summary: string;
  reflection: { text: string; feedback: string; feedback_by: string; feedback_at: string | null } | null;
  value: string | null;
  submitted_at: string | null;
}

export interface QuizPhaseState {
  open: boolean;
  done: boolean;
  score: number | null;
  confidence: number[] | null;
}

export interface LearnerDashboard {
  name: string;
  first_name: string;
  email: string;
  cohort_name: string;
  labs_required: number;
  labs_done: number;
  demo_day: string;
  weeks: LearnerWeek[];
  quiz: { pre: QuizPhaseState; post: QuizPhaseState };
  start_date: string;
  current_week: number;
  next_session: string | null;
  next_session_week: number | null;
  activity: string[];
  session_link: string;
  session_time: string;
  attended: number[];
  capstone: { brief: string; title: string; description: string; public: boolean } | null;
  certificate: { eligible: boolean; open: boolean; explanation_required: boolean; explained: boolean; explanation_link: string };
  agent: {
    theme: string; theme_label: string; name: string; can_change_theme: boolean;
    themes: { id: string; label: string; blurb: string; agent_name: string }[];
    abilities: { week: number; text: string; unlocked: boolean }[];
  };
  group: { number: number; names: string[]; size: number; finished_this_week: number } | null;
  streak: { weeks: number; passes_left: number; this_week: boolean };
  community_link: string;
  problem: string;
  ask_follow_up: boolean;
  announcements: { id: number; title: string; body: string; author: string; created_at: string }[];
}

export interface Quiz {
  phase: "pre" | "post";
  questions: { id: number; text: string; options: string[] }[];
  confidence: string[];
  done: boolean;
  score: number | null;
}

export interface AppRow {
  id: number;
  created_at: string;
  name: string;
  email: string;
  city: string;
  country: string;
  occupation: string;
  device: string;
  live_sessions: string;
  lab_hours: string;
  coded_before: string;
  q9_score: number | null;
  status: Status;
  eligible: boolean;
  auto_score: number;
  total_score: number;
  problem: string;
}

export interface AppDetail extends AppRow {
  whatsapp: string;
  is_adult: boolean;
  commits: boolean;
  reviewer_note: string;
  reviewed_at: string | null;
  breakdown: { live_sessions: number; lab_hours: number; device: number; problem: number | null };
  learner_token: string | null;
}

export interface Stats {
  cohort_name: string;
  applications_open: boolean;
  cap: number;
  applications: {
    total: number;
    eligible: number;
    unscored: number;
    by_status: Record<Status, number>;
    by_device: Record<string, number>;
    by_occupation: Record<string, number>;
    never_coded: number;
    per_day: { date: string; count: number }[];
  };
  waitlist: number;
  learners: { total: number; labs_required: number; submissions_per_week: { week: number; count: number }[] };
  quiz: {
    pre: { count: number; average: number | null; confidence: (number | null)[] };
    post: { count: number; average: number | null; confidence: (number | null)[] };
    confidence_labels: string[];
    out_of: number;
  };
}

export interface SelectionPlan {
  cap: number;
  waitlist_size: number;
  rows: (AppRow & { decision: Status; reason: string; changes: boolean })[];
  counts: Record<Status, number>;
  changes: number;
}

export interface LearnerRow {
  id: number;
  application_id: number;
  name: string;
  email: string;
  whatsapp: string;
  token: string;
  weeks_done: number[];
  labs_done: number;
  labs_required: number;
  capstone: string | null;
  attended: number;
  pre_score: number | null;
  post_score: number | null;
  last_activity: string | null;
  group_no: number | null;
  agent_name: string;
}

export interface SettingsData {
  cohort_name: string;
  applications_open: boolean;
  applications_close: string;
  cap: number;
  waitlist_size: number;
  labs_required: number;
  post_quiz_open: boolean;
  demo_day: string;
  start_date: string;
  contact_email: string;
  session_link: string;
  session_time: string;
  certificates_open: boolean;
  explanation_required: boolean;
  block_paste: boolean;
  nudges_on: boolean;
  community_link: string;
  fee_on: boolean;
  fee_student: number;
  fee_working: number;
  fee_days: number;
  fee_use: string;
  bank_name: string;
  account_number: string;
  account_name: string;
}

export type FeeStatus = "none" | "due" | "declined" | "sent" | "asked" | "paid" | "waived";
export interface Place {
  first_name: string; cohort_name: string; start_date: string; confirmed: boolean; status: FeeStatus; amount: number;
  due_on: string; overdue: boolean; use: string; contact_email: string;
  bank: { name: string; number: string; holder: string };
}
export interface Payment {
  id: number; application_id: number; name: string; email: string; token: string; whatsapp: string; occupation: string;
  amount: number; status: FeeStatus; due_on: string; payer: string; reason: string; updated_at: string | null; overdue: boolean; told: boolean;
}

export type AdminMe = { email: string; name: string; role: "admin" | "ta" };
