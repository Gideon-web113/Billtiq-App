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
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, useEffect } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import {
  cancelBillNotifications,
  scheduleBillNotifications,
  requestNotificationPermissions,
} from "@/lib/bill-utils";
import {
  CATEGORY_LABELS,
  RECURRENCE_LABELS,
  REMINDER_LABELS,
  type BillCategory,
  type RecurrenceType,
  type ReminderType,
} from "@/shared/types";

const CATEGORIES: BillCategory[] = ["rent", "utilities", "subscription", "other"];
const RECURRENCE_TYPES: RecurrenceType[] = ["one-time", "weekly", "monthly", "yearly"];
const REMINDER_TYPES: ReminderType[] = ["7days", "3days", "1day", "onDueDate"];

export default function EditBillScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const router = useRouter();
  const { user } = useAuth();
  const billId = parseInt(id ?? "0", 10);

  const { data: bill, isLoading } = trpc.bills.get.useQuery(
    { id: billId },
    { enabled: !!user && !!billId }
  );

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [category, setCategory] = useState<BillCategory>("other");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>("monthly");
  const [reminders, setReminders] = useState<ReminderType[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (bill) {
      setName(bill.name);
      setAmount(String(bill.amount));
      setDueDate(bill.dueDate);
      setCategory(bill.category as BillCategory);
      setIsRecurring(bill.isRecurring);
      setRecurrenceType((bill.recurrenceType as RecurrenceType) ?? "monthly");
      setReminders((bill.reminderSettings as ReminderType[]) ?? []);
    }
  }, [bill]);

  const updateBill = trpc.bills.update.useMutation();
  const utils = trpc.useUtils();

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

    setSaving(true);
    try {
      // Cancel old notifications
      if (bill?.notificationIds) {
        await cancelBillNotifications(bill.notificationIds as string[]);
      }

      // Schedule new notifications
      const hasPermission = await requestNotificationPermissions();
      let notificationIds: string[] = [];
      if (hasPermission && reminders.length > 0) {
        notificationIds = await scheduleBillNotifications({
          id: billId,
          name: name.trim(),
          dueDate,
          reminderSettings: reminders,
        });
      }

      await updateBill.mutateAsync({
        id: billId,
        name: name.trim(),
        amount: parseFloat(amount).toFixed(2),
        dueDate,
        category,
        isRecurring,
        recurrenceType: isRecurring ? recurrenceType : "one-time",
        reminderSettings: reminders,
        notificationIds,
      });

      await utils.bills.list.invalidate();
      await utils.bills.get.invalidate({ id: billId });
      router.back();
    } catch (error) {
      Alert.alert("Error", "Failed to update bill. Please try again.");
    } finally {
      setSaving(false);
    }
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
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Edit Bill</Text>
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
              <Text style={[styles.currencySymbol, { color: colors.muted }]}>$</Text>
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
              onChangeText={setDueDate}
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
                  <Text style={[styles.optionChipText, { color: category === cat ? "#FFFFFF" : colors.foreground }]}>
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
                    <Text style={[styles.optionChipText, { color: recurrenceType === rt ? "#FFFFFF" : colors.foreground }]}>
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
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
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
