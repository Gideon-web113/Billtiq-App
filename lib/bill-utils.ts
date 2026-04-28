import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { Bill } from "@/drizzle/schema";
import { REMINDER_LABELS } from "@/shared/types";

export type BillCategory = "rent" | "utilities" | "subscription" | "other";
export type RecurrenceType = "one-time" | "weekly" | "monthly" | "yearly";
export type ReminderType = "7days" | "3days" | "1day" | "onDueDate";

export function getDaysUntilDue(dueDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate + "T00:00:00");
  const diff = due.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function getBillStatus(bill: { isPaid: boolean; dueDate: string }): "paid" | "overdue" | "due-today" | "upcoming" | "due-soon" {
  if (bill.isPaid) return "paid";
  const days = getDaysUntilDue(bill.dueDate);
  if (days < 0) return "overdue";
  if (days === 0) return "due-today";
  if (days <= 3) return "due-soon";
  return "upcoming";
}

export function getCategoryIcon(category: BillCategory): string {
  switch (category) {
    case "rent": return "house";
    case "utilities": return "bolt.fill";
    case "subscription": return "tv.fill";
    default: return "ellipsis.circle.fill";
  }
}

export function getCategoryColor(category: BillCategory): string {
  switch (category) {
    case "rent": return "#1A73E8";
    case "utilities": return "#F59E0B";
    case "subscription": return "#7C3AED";
    default: return "#6B7A99";
  }
}

export function formatAmount(amount: string | number, currency = "USD"): string {
  const symbols: Record<string, string> = {
    USD: "$", EUR: "€", GBP: "£", CAD: "CA$", AUD: "A$", JPY: "¥", INR: "₹",
  };
  const symbol = symbols[currency] ?? "$";
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return `${symbol}${num.toFixed(2)}`;
}

export function formatDueDate(dueDate: string): string {
  const date = new Date(dueDate + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function getDaysLabel(days: number): string {
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `${days} days left`;
}

// ─── Notifications ────────────────────────────────────────────────────────────

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function scheduleBillNotifications(
  bill: { id: number; name: string; dueDate: string; reminderSettings?: string[] | null }
): Promise<string[]> {
  if (Platform.OS === "web") return [];

  const notificationIds: string[] = [];
  const reminders = (bill.reminderSettings ?? []) as ReminderType[];
  const dueDate = new Date(bill.dueDate + "T09:00:00");

  for (const reminder of reminders) {
    let triggerDate: Date | null = null;
    let bodyText = "";

    switch (reminder) {
      case "7days":
        triggerDate = new Date(dueDate);
        triggerDate.setDate(triggerDate.getDate() - 7);
        bodyText = `Your ${bill.name} bill is due in 7 days`;
        break;
      case "3days":
        triggerDate = new Date(dueDate);
        triggerDate.setDate(triggerDate.getDate() - 3);
        bodyText = `Your ${bill.name} bill is due in 3 days`;
        break;
      case "1day":
        triggerDate = new Date(dueDate);
        triggerDate.setDate(triggerDate.getDate() - 1);
        bodyText = `${bill.name} is due tomorrow!`;
        break;
      case "onDueDate":
        triggerDate = new Date(dueDate);
        bodyText = `${bill.name} is due today!`;
        break;
    }

    if (triggerDate && triggerDate > new Date()) {
      try {
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: "BillGuard Reminder",
            body: bodyText,
            data: { billId: bill.id },
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
            channelId: "billguard",
          },
        });
        notificationIds.push(id);
      } catch (e) {
        console.warn("Failed to schedule notification:", e);
      }
    }
  }

  return notificationIds;
}

export async function cancelBillNotifications(notificationIds: string[] | null | undefined): Promise<void> {
  if (!notificationIds || Platform.OS === "web") return;
  for (const id of notificationIds) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (e) {
      console.warn("Failed to cancel notification:", id, e);
    }
  }
}
