export type FlowType = 'income' | 'expense';

export type RecurrenceFrequency = 'monthly' | 'weekly' | 'yearly';

export const EXPENSE_CATEGORIES = [
  'Groceries',
  'Dining',
  'Mobility',
  'Sports',
  'Shopping',
  'Health',
  'Entertainment',
  'Rent',
  'Utilities',
  'Subscription',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  store: string;
  category: string;
  amount: number;
  createdAt: string;
}

export interface RecurringFlow {
  id: string;
  title: string;
  type: FlowType;
  category: string;
  frequency: RecurrenceFrequency;
  amount: number;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // Optional YYYY-MM-DD
  createdAt: string;
}

export type TrackerPriority = 'high' | 'medium' | 'low';
export type TrackerLane = 'todo' | 'in_progress' | 'blocked' | 'done';

export interface TrackerItem {
  id: string;
  title: string;
  notes?: string;
  location?: string; // Used primarily for events
  priority: TrackerPriority;
  lane: TrackerLane;
  date?: string; // YYYY-MM-DD (Due date for tasks, Event date for events)
  createdAt: string;
  completedAt?: string;
}

export interface AppData {
  expenses: Expense[];
  recurring: RecurringFlow[];
  tasks: TrackerItem[];
  events: TrackerItem[];
  stores: string[];
}
