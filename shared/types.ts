/**
 * Unified type exports
 * Import shared types from this single entry point.
 */

export type * from "../drizzle/schema";
export * from "./_core/errors";

// BillGuard shared types
export type BillCategory = 'rent' | 'utilities' | 'subscription' | 'other';
export type RecurrenceType = 'one-time' | 'weekly' | 'monthly' | 'yearly';
export type ReminderType = '7days' | '3days' | '1day' | 'onDueDate';
export type SubscriptionPlan = 'free' | 'premium';
export type Currency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY' | 'INR';

export const FREE_PLAN_BILL_LIMIT = 5;

export const CATEGORY_LABELS: Record<BillCategory, string> = {
  rent: 'Rent',
  utilities: 'Utilities',
  subscription: 'Subscription',
  other: 'Other',
};

export const RECURRENCE_LABELS: Record<RecurrenceType, string> = {
  'one-time': 'One-time',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export const REMINDER_LABELS: Record<ReminderType, string> = {
  '7days': '7 days before',
  '3days': '3 days before',
  '1day': '1 day before',
  onDueDate: 'On due date',
};

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
  AUD: 'A$',
  JPY: '¥',
  INR: '₹',
};
