import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { useEffect, useMemo } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { BillCard } from "@/components/bill-card";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import { getBillStatus, formatAmount, requestNotificationPermissions } from "@/lib/bill-utils";

export default function DashboardScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user } = useAuth();

  const { data: bills, isLoading, refetch, isRefetching } = trpc.bills.list.useQuery(undefined, {
    enabled: !!user,
  });

  const { data: settings } = trpc.settings.get.useQuery(undefined, { enabled: !!user });

  useEffect(() => {
    requestNotificationPermissions();
  }, []);

  const currency = settings?.currency ?? "USD";

  const upcomingBills = useMemo(() => {
    if (!bills) return [];
    return bills
      .filter((b) => !b.isPaid)
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 10);
  }, [bills]);

  const totalUnpaid = useMemo(() => {
    if (!bills) return 0;
    return bills
      .filter((b) => !b.isPaid)
      .reduce((sum, b) => sum + parseFloat(String(b.amount)), 0);
  }, [bills]);

  const overdueCount = useMemo(() => {
    if (!bills) return 0;
    return bills.filter((b) => getBillStatus(b) === "overdue").length;
  }, [bills]);

  const dueSoonCount = useMemo(() => {
    if (!bills) return 0;
    return bills.filter((b) => {
      const s = getBillStatus(b);
      return s === "due-today" || s === "due-soon";
    }).length;
  }, [bills]);

  const firstName = user?.name?.split(" ")[0] ?? "there";

  const handleAddBill = () => router.push("/bill/add" as any);
  const handleViewBill = (id: number) => router.push(("/bill/" + id) as any);
  const handleSeeAll = () => router.push("/(tabs)/bills" as any);

  const renderHeader = () => (
    <View style={styles.header}>
      {/* Greeting */}
      <View style={styles.greetingRow}>
        <View>
          <Text style={[styles.greeting, { color: colors.muted }]}>Good day,</Text>
          <Text style={[styles.name, { color: colors.foreground }]}>{firstName} 👋</Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.85, transform: [{ scale: 0.95 }] },
          ]}
          onPress={handleAddBill}
        >
          <IconSymbol name="plus" size={22} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.summaryLabel}>Total Unpaid</Text>
          <Text style={styles.summaryAmount}>{formatAmount(totalUnpaid, currency)}</Text>
          <Text style={styles.summarySubLabel}>
            {upcomingBills.length} bill{upcomingBills.length !== 1 ? "s" : ""} pending
          </Text>
        </View>

        <View style={styles.alertsColumn}>
          {overdueCount > 0 && (
            <View style={[styles.alertCard, { backgroundColor: colors.error + "15", borderColor: colors.error + "30" }]}>
              <IconSymbol name="exclamationmark.circle.fill" size={16} color={colors.error} />
              <View>
                <Text style={[styles.alertCount, { color: colors.error }]}>{overdueCount}</Text>
                <Text style={[styles.alertLabel, { color: colors.error }]}>Overdue</Text>
              </View>
            </View>
          )}
          <View style={[styles.alertCard, { backgroundColor: colors.warning + "15", borderColor: colors.warning + "30" }]}>
            <IconSymbol name="clock.fill" size={16} color={colors.warning} />
            <View>
              <Text style={[styles.alertCount, { color: colors.warning }]}>{dueSoonCount}</Text>
              <Text style={[styles.alertLabel, { color: colors.warning }]}>Due Soon</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Section Title */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Upcoming Bills</Text>
        <Pressable onPress={handleSeeAll}>
          <Text style={[styles.seeAll, { color: colors.primary }]}>See All</Text>
        </Pressable>
      </View>

      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      )}
    </View>
  );

  const renderEmpty = () => {
    if (isLoading) return null;
    return (
      <View style={styles.emptyState}>
        <View style={[styles.emptyIcon, { backgroundColor: colors.primary + "15" }]}>
          <IconSymbol name="checkmark.circle.fill" size={48} color={colors.primary} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.foreground }]}>All Clear!</Text>
        <Text style={[styles.emptyDesc, { color: colors.muted }]}>
          No upcoming bills. Tap the + button to add your first bill.
        </Text>
        <Pressable
          style={({ pressed }) => [
            styles.emptyButton,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.85 },
          ]}
          onPress={handleAddBill}
        >
          <Text style={styles.emptyButtonText}>Add Your First Bill</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <ScreenContainer>
      <FlatList
        data={upcomingBills}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={renderHeader}
        renderItem={({ item }) => (
          <BillCard
            bill={item}
            onPress={() => handleViewBill(item.id)}
            currency={currency}
          />
        )}
        ListEmptyComponent={renderEmpty}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  header: {
    paddingTop: 16,
    paddingBottom: 8,
  },
  greetingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  greeting: {
    fontSize: 14,
    fontWeight: "500",
  },
  name: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1A73E8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1.5,
    borderRadius: 20,
    padding: 20,
    gap: 4,
    shadowColor: "#1A73E8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  summaryLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontWeight: "500",
  },
  summaryAmount: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  summarySubLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    marginTop: 4,
  },
  alertsColumn: {
    flex: 1,
    gap: 8,
  },
  alertCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  alertCount: {
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 24,
  },
  alertLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  seeAll: {
    fontSize: 14,
    fontWeight: "600",
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "800",
  },
  emptyDesc: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 24,
  },
  emptyButton: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  emptyButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
