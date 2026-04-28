import { View, Text, Pressable, StyleSheet } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import {
  getBillStatus,
  getCategoryIcon,
  getCategoryColor,
  formatAmount,
  formatDueDate,
  getDaysUntilDue,
  getDaysLabel,
  type BillCategory,
} from "@/lib/bill-utils";
import type { Bill } from "@/drizzle/schema";

interface BillCardProps {
  bill: Bill;
  onPress: () => void;
  currency?: string;
}

export function BillCard({ bill, onPress, currency = "USD" }: BillCardProps) {
  const colors = useColors();
  const status = getBillStatus(bill);
  const days = getDaysUntilDue(bill.dueDate);
  const category = bill.category as BillCategory;
  const categoryColor = getCategoryColor(category);
  const categoryIcon = getCategoryIcon(category);

  const statusConfig = {
    paid: { color: colors.success, bg: colors.success + "18", label: "Paid" },
    overdue: { color: colors.error, bg: colors.error + "18", label: "Overdue" },
    "due-today": { color: colors.warning, bg: colors.warning + "18", label: "Due Today" },
    "due-soon": { color: colors.warning, bg: colors.warning + "18", label: "Due Soon" },
    upcoming: { color: colors.muted, bg: colors.muted + "12", label: "Upcoming" },
  };

  const sc = statusConfig[status];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.85 },
      ]}
      onPress={onPress}
    >
      {/* Left: Category Icon */}
      <View style={[styles.iconContainer, { backgroundColor: categoryColor + "18" }]}>
        <IconSymbol name={categoryIcon as any} size={22} color={categoryColor} />
      </View>

      {/* Middle: Bill Info */}
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
          {bill.name}
        </Text>
        <View style={styles.metaRow}>
          <IconSymbol name="calendar" size={12} color={colors.muted} />
          <Text style={[styles.dueDate, { color: colors.muted }]}>
            {formatDueDate(bill.dueDate)}
          </Text>
          {bill.isRecurring && (
            <>
              <Text style={[styles.dot, { color: colors.muted }]}>·</Text>
              <IconSymbol name="repeat" size={12} color={colors.muted} />
              <Text style={[styles.recurrence, { color: colors.muted }]}>
                {bill.recurrenceType}
              </Text>
            </>
          )}
        </View>
      </View>

      {/* Right: Amount + Status */}
      <View style={styles.right}>
        <Text style={[styles.amount, { color: colors.foreground }]}>
          {formatAmount(bill.amount, currency)}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
          <Text style={[styles.statusText, { color: sc.color }]}>{sc.label}</Text>
        </View>
        {!bill.isPaid && (
          <Text style={[styles.daysLabel, { color: status === "overdue" ? colors.error : status === "due-today" || status === "due-soon" ? colors.warning : colors.muted }]}>
            {getDaysLabel(days)}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    gap: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dueDate: {
    fontSize: 12,
    lineHeight: 16,
  },
  dot: {
    fontSize: 12,
  },
  recurrence: {
    fontSize: 12,
    lineHeight: 16,
  },
  right: {
    alignItems: "flex-end",
    gap: 4,
  },
  amount: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  daysLabel: {
    fontSize: 11,
    fontWeight: "500",
  },
});
