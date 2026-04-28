import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Switch,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import { scheduleBillNotifications, requestNotificationPermissions } from "@/lib/bill-utils";
import { FREE_PLAN_BILL_LIMIT, CATEGORY_LABELS, RECURRENCE_LABELS, REMINDER_LABELS } from "@/shared/types";
import type { BillCategory, RecurrenceType, ReminderType } from "@/shared/types";

const CATEGORIES: BillCategory[] = ["rent", "utilities", "subscription", "other"];
const RECURRENCE_TYPES: RecurrenceType[] = ["one-time", "weekly", "monthly", "yearly"];
const REMINDER_TYPES: ReminderType[] = ["7days", "3days", "1day", "onDueDate"];

function formatDateInput(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return digits.slice(0, 4) + "-" + digits.slice(4);
  return digits.slice(0, 4) + "-" + digits.slice(4, 6) + "-" + digits.slice(6, 8);
}

export default function AddBillScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user } = useAuth();

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [category, setCategory] = useState<BillCategory>("other");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>("monthly");
  const [reminders, setReminders] = useState<ReminderType[]>(["3days", "1day", "onDueDate"]);
  const [saving, setSaving] = useState(false);

  const { data: billCount } = trpc.bills.count.useQuery(undefined, { enabled: !!user });
  const { data: settings } = trpc.settings.get.useQuery(undefined, { enabled: !!user });
  const createBill = trpc.bills.create.useMutation();
  const utils = trpc.useUtils();

  const isPremium = settings?.subscriptionPlan === "premium";
  const isAtLimit = !isPremium && (billCount ?? 0) >= FREE_PLAN_BILL_LIMIT;

  const toggleReminder = (r: ReminderType) => {
    setReminders((prev) =>
      prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Missing Info", "Please enter a bill name.");
      return;
    }
    if (!amount || isNaN(parseFloat(amount))) {
      Alert.alert("Missing Info", "Please enter a valid amount.");
      return;
    }
    if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      Alert.alert("Missing Info", "Please enter a valid due date (YYYY-MM-DD).");
      return;
    }

    if (isAtLimit) {
      router.push("/paywall" as any);
      return;
    }

    setSaving(true);
    try {
      const hasPermission = await requestNotificationPermissions();

      const result = await createBill.mutateAsync({
        name: name.trim(),
        amount: parseFloat(amount).toFixed(2),
        dueDate,
        category,
        isRecurring,
        recurrenceType: isRecurring ? recurrenceType : "one-time",
        isPaid: false,
        reminderSettings: reminders,
        notificationIds: [],
      });

      // Schedule notifications
      if (hasPermission && reminders.length > 0) {
        const notificationIds = await scheduleBillNotifications({
          id: result.id as number,
          name: name.trim(),
          dueDate,
          reminderSettings: reminders,
        });

        if (notificationIds.length > 0) {
          // Update bill with notification IDs
          // We'll do a best-effort update
        }
      }

      await utils.bills.list.invalidate();
      await utils.bills.count.invalidate();
      router.back();
    } catch (error: any) {
      if (error?.data?.code === "UNAUTHORIZED") {
        router.push("/(auth)/login" as any);
        return;
      }
      Alert.alert("Error", "Failed to save bill. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [styles.closeButton, pressed && { opacity: 0.6 }]}
            onPress={() => router.back()}
          >
            <IconSymbol name="xmark" size={20} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Add Bill</Text>
          <Pressable
            style={({ pressed }) => [
              styles.saveButton,
              { backgroundColor: colors.primary },
              pressed && { opacity: 0.85 },
              saving && { opacity: 0.6 },
            ]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.saveButtonText}>Save</Text>
            )}
          </Pressable>
        </View>

        {isAtLimit && (
          <View style={[styles.limitBanner, { backgroundColor: colors.accent + "15", borderColor: colors.accent + "40" }]}>
            <IconSymbol name="crown.fill" size={16} color={colors.accent} />
            <Text style={[styles.limitText, { color: colors.accent }]}>
              Free plan limit reached (5 bills). Upgrade to Premium for unlimited bills.
            </Text>
          </View>
        )}

        <ScrollView
          contentContainerStyle={styles.form}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Bill Name */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.muted }]}>Bill Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }]}
              placeholder="e.g. Netflix, Rent, Phone"
              placeholderTextColor={colors.muted}
              value={name}
              onChangeText={setName}
              returnKeyType="next"
            />
          </View>

          {/* Amount */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.muted }]}>Amount</Text>
            <View style={[styles.amountRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.currencySymbol, { color: colors.muted }]}>
                {settings?.currency === "EUR" ? "€" : settings?.currency === "GBP" ? "£" : "$"}
              </Text>
              <TextInput
                style={[styles.amountInput, { color: colors.foreground }]}
                placeholder="0.00"
                placeholderTextColor={colors.muted}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                returnKeyType="next"
              />
            </View>
          </View>

          {/* Due Date */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.muted }]}>Due Date</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.foreground }]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.muted}
              value={dueDate}
              onChangeText={(v) => setDueDate(formatDateInput(v))}
              keyboardType="number-pad"
              maxLength={10}
              returnKeyType="next"
            />
          </View>

          {/* Category */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.muted }]}>Category</Text>
            <View style={styles.optionsGrid}>
              {CATEGORIES.map((cat) => (
                <Pressable
                  key={cat}
                  style={({ pressed }) => [
                    styles.optionChip,
                    category === cat
                      ? { backgroundColor: colors.primary, borderColor: colors.primary }
                      : { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      { color: category === cat ? "#FFFFFF" : colors.foreground },
                    ]}
                  >
                    {CATEGORY_LABELS[cat]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Recurring */}
          <View style={[styles.toggleRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.toggleInfo}>
              <IconSymbol name="repeat" size={18} color={colors.primary} />
              <View>
                <Text style={[styles.toggleTitle, { color: colors.foreground }]}>Recurring Bill</Text>
                <Text style={[styles.toggleDesc, { color: colors.muted }]}>Repeats automatically</Text>
              </View>
            </View>
            <Switch
              value={isRecurring}
              onValueChange={setIsRecurring}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {isRecurring && (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.muted }]}>Recurrence</Text>
              <View style={styles.optionsGrid}>
                {RECURRENCE_TYPES.map((rt) => (
                  <Pressable
                    key={rt}
                    style={({ pressed }) => [
                      styles.optionChip,
                      recurrenceType === rt
                        ? { backgroundColor: colors.primary, borderColor: colors.primary }
                        : { backgroundColor: colors.surface, borderColor: colors.border },
                      pressed && { opacity: 0.8 },
                    ]}
                    onPress={() => setRecurrenceType(rt)}
                  >
                    <Text
                      style={[
                        styles.optionChipText,
                        { color: recurrenceType === rt ? "#FFFFFF" : colors.foreground },
                      ]}
                    >
                      {RECURRENCE_LABELS[rt]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Reminders */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.muted }]}>Reminders</Text>
            <View style={styles.remindersList}>
              {REMINDER_TYPES.map((r) => (
                <Pressable
                  key={r}
                  style={({ pressed }) => [
                    styles.reminderRow,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() => toggleReminder(r)}
                >
                  <View style={[
                    styles.checkbox,
                    reminders.includes(r)
                      ? { backgroundColor: colors.primary, borderColor: colors.primary }
                      : { borderColor: colors.border },
                  ]}>
                    {reminders.includes(r) && (
                      <IconSymbol name="checkmark" size={12} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={[styles.reminderLabel, { color: colors.foreground }]}>
                    {REMINDER_LABELS[r]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 64,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  limitBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  limitText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
  },
  form: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 20,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    lineHeight: 22,
  },
  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    gap: 8,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: "600",
  },
  amountInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 18,
    fontWeight: "600",
  },
  optionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  optionChipText: {
    fontSize: 14,
    fontWeight: "600",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  toggleInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  toggleDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  remindersList: {
    gap: 8,
  },
  reminderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  reminderLabel: {
    fontSize: 15,
    fontWeight: "500",
  },
});
