import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import {
  getBillStatus,
  getCategoryColor,
  getCategoryIcon,
  formatAmount,
  formatDueDate,
  getDaysUntilDue,
  getDaysLabel,
  cancelBillNotifications,
  scheduleBillNotifications,
  type BillCategory,
} from "@/lib/bill-utils";
import { CATEGORY_LABELS, RECURRENCE_LABELS, REMINDER_LABELS, type ReminderType } from "@/shared/types";

export default function BillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const router = useRouter();
  const { user } = useAuth();
  const billId = parseInt(id ?? "0", 10);

  const { data: bill, isLoading, refetch } = trpc.bills.get.useQuery(
    { id: billId },
    { enabled: !!user && !!billId }
  );
  const { data: settings } = trpc.settings.get.useQuery(undefined, { enabled: !!user });
  const updateBill = trpc.bills.update.useMutation();
  const deleteBill = trpc.bills.delete.useMutation();
  const utils = trpc.useUtils();

  const currency = settings?.currency ?? "USD";

  const handleTogglePaid = async () => {
    if (!bill) return;
    try {
      await updateBill.mutateAsync({ id: bill.id, isPaid: !bill.isPaid });
      await utils.bills.list.invalidate();
      await utils.bills.get.invalidate({ id: bill.id });
      refetch();
    } catch (e) {
      Alert.alert("Error", "Failed to update bill status.");
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Bill",
      `Are you sure you want to delete "${bill?.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              if (bill?.notificationIds) {
                await cancelBillNotifications(bill.notificationIds as string[]);
              }
              await deleteBill.mutateAsync({ id: billId });
              await utils.bills.list.invalidate();
              await utils.bills.count.invalidate();
              router.back();
            } catch (e) {
              Alert.alert("Error", "Failed to delete bill.");
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <ScreenContainer>
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      </ScreenContainer>
    );
  }

  if (!bill) {
    return (
      <ScreenContainer>
        <View style={styles.loadingContainer}>
          <Text style={[styles.errorText, { color: colors.muted }]}>Bill not found</Text>
        </View>
      </ScreenContainer>
    );
  }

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
    upcoming: { color: colors.primary, bg: colors.primary + "15", label: "Upcoming" },
  };
  const sc = statusConfig[status];

  const reminders = (bill.reminderSettings ?? []) as ReminderType[];

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
            onPress={() => router.back()}
          >
            <IconSymbol name="chevron.left" size={24} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Bill Details</Text>
          <Pressable
            style={({ pressed }) => [styles.editButton, pressed && { opacity: 0.6 }]}
            onPress={() => router.push(("/bill/edit/" + bill.id) as any)}
          >
            <IconSymbol name="pencil" size={20} color={colors.primary} />
          </Pressable>
        </View>

        {/* Hero Card */}
        <View style={[styles.heroCard, { backgroundColor: categoryColor + "12", borderColor: categoryColor + "25" }]}>
          <View style={[styles.heroIcon, { backgroundColor: categoryColor + "20" }]}>
            <IconSymbol name={categoryIcon as any} size={36} color={categoryColor} />
          </View>
          <Text style={[styles.billName, { color: colors.foreground }]}>{bill.name}</Text>
          <Text style={[styles.billAmount, { color: colors.foreground }]}>
            {formatAmount(bill.amount, currency)}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
            <Text style={[styles.statusText, { color: sc.color }]}>{sc.label}</Text>
          </View>
          {!bill.isPaid && (
            <Text style={[styles.daysLabel, { color: sc.color }]}>{getDaysLabel(days)}</Text>
          )}
        </View>

        {/* Details */}
        <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <DetailRow
            icon="calendar"
            label="Due Date"
            value={formatDueDate(bill.dueDate)}
            colors={colors}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <DetailRow
            icon="ellipsis.circle.fill"
            label="Category"
            value={CATEGORY_LABELS[category]}
            colors={colors}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <DetailRow
            icon="repeat"
            label="Recurring"
            value={bill.isRecurring ? RECURRENCE_LABELS[bill.recurrenceType as keyof typeof RECURRENCE_LABELS] : "No"}
            colors={colors}
          />
          {reminders.length > 0 && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <DetailRow
                icon="bell.fill"
                label="Reminders"
                value={reminders.map((r) => REMINDER_LABELS[r]).join(", ")}
                colors={colors}
              />
            </>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actionsSection}>
          <Pressable
            style={({ pressed }) => [
              styles.primaryAction,
              {
                backgroundColor: bill.isPaid ? colors.surface : colors.success,
                borderColor: bill.isPaid ? colors.border : colors.success,
                borderWidth: bill.isPaid ? 1 : 0,
              },
              pressed && { opacity: 0.85 },
              updateBill.isPending && { opacity: 0.6 },
            ]}
            onPress={handleTogglePaid}
            disabled={updateBill.isPending}
          >
            {updateBill.isPending ? (
              <ActivityIndicator color={bill.isPaid ? colors.muted : "#FFFFFF"} size="small" />
            ) : (
              <>
                <IconSymbol
                  name={bill.isPaid ? "xmark.circle.fill" : "checkmark.circle.fill"}
                  size={20}
                  color={bill.isPaid ? colors.muted : "#FFFFFF"}
                />
                <Text style={[
                  styles.primaryActionText,
                  { color: bill.isPaid ? colors.muted : "#FFFFFF" },
                ]}>
                  {bill.isPaid ? "Mark as Unpaid" : "Mark as Paid"}
                </Text>
              </>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.deleteAction,
              { borderColor: colors.error + "40", backgroundColor: colors.error + "10" },
              pressed && { opacity: 0.85 },
            ]}
            onPress={handleDelete}
            disabled={deleteBill.isPending}
          >
            {deleteBill.isPending ? (
              <ActivityIndicator color={colors.error} size="small" />
            ) : (
              <>
                <IconSymbol name="trash.fill" size={18} color={colors.error} />
                <Text style={[styles.deleteActionText, { color: colors.error }]}>Delete Bill</Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

function DetailRow({
  icon,
  label,
  value,
  colors,
}: {
  icon: string;
  label: string;
  value: string;
  colors: any;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={[styles.detailIcon, { backgroundColor: colors.primary + "15" }]}>
        <IconSymbol name={icon as any} size={16} color={colors.primary} />
      </View>
      <View style={styles.detailContent}>
        <Text style={[styles.detailLabel, { color: colors.muted }]}>{label}</Text>
        <Text style={[styles.detailValue, { color: colors.foreground }]}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    fontSize: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  editButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    gap: 8,
    marginBottom: 20,
  },
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  billName: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  billAmount: {
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: -1,
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 4,
  },
  statusText: {
    fontSize: 14,
    fontWeight: "700",
  },
  daysLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  detailsCard: {
    marginHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  detailContent: {
    flex: 1,
    gap: 2,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: "500",
  },
  detailValue: {
    fontSize: 15,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    marginLeft: 64,
  },
  actionsSection: {
    paddingHorizontal: 20,
    gap: 12,
  },
  primaryAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
  },
  primaryActionText: {
    fontSize: 16,
    fontWeight: "700",
  },
  deleteAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  deleteActionText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
