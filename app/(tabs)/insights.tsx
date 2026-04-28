import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { useMemo } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import {
  getBillStatus,
  formatAmount,
  getCategoryColor,
  type BillCategory,
} from "@/lib/bill-utils";
import { CATEGORY_LABELS } from "@/shared/types";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CHART_WIDTH = SCREEN_WIDTH - 40;

function ProgressBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  return (
    <View style={progressStyles.track}>
      <View style={[progressStyles.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
    </View>
  );
}

const progressStyles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(0,0,0,0.08)",
    overflow: "hidden",
    flex: 1,
  },
  fill: {
    height: "100%",
    borderRadius: 4,
  },
});

export default function InsightsScreen() {
  const colors = useColors();
  const { user } = useAuth();

  const { data: bills, isLoading } = trpc.bills.list.useQuery(undefined, { enabled: !!user });
  const { data: settings } = trpc.settings.get.useQuery(undefined, { enabled: !!user });
  const currency = settings?.currency ?? "USD";

  // Monthly totals
  const monthlyData = useMemo(() => {
    if (!bills) return [];
    const now = new Date();
    const months: { label: string; total: number; paid: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthLabel = d.toLocaleString("en-US", { month: "short" });
      const year = d.getFullYear();
      const month = d.getMonth();

      const monthBills = bills.filter((b) => {
        const bd = new Date(b.dueDate + "T00:00:00");
        return bd.getFullYear() === year && bd.getMonth() === month;
      });

      const total = monthBills.reduce((s, b) => s + parseFloat(String(b.amount)), 0);
      const paid = monthBills
        .filter((b) => b.isPaid)
        .reduce((s, b) => s + parseFloat(String(b.amount)), 0);

      months.push({ label: monthLabel, total, paid });
    }
    return months;
  }, [bills]);

  const maxMonthly = useMemo(() => Math.max(...monthlyData.map((m) => m.total), 1), [monthlyData]);

  // Category breakdown for current month
  const categoryBreakdown = useMemo(() => {
    if (!bills) return [];
    const now = new Date();
    const currentMonthBills = bills.filter((b) => {
      const bd = new Date(b.dueDate + "T00:00:00");
      return bd.getFullYear() === now.getFullYear() && bd.getMonth() === now.getMonth();
    });

    const totals: Record<string, number> = {};
    for (const b of currentMonthBills) {
      const cat = b.category as BillCategory;
      totals[cat] = (totals[cat] ?? 0) + parseFloat(String(b.amount));
    }

    const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0);
    return Object.entries(totals)
      .map(([cat, amount]) => ({
        category: cat as BillCategory,
        amount,
        pct: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0,
        color: getCategoryColor(cat as BillCategory),
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [bills]);

  // Summary stats
  const stats = useMemo(() => {
    if (!bills) return { total: 0, paid: 0, unpaid: 0, overdue: 0, upcoming: 0 };
    const now = new Date();
    const thisMonthBills = bills.filter((b) => {
      const bd = new Date(b.dueDate + "T00:00:00");
      return bd.getFullYear() === now.getFullYear() && bd.getMonth() === now.getMonth();
    });

    return {
      total: thisMonthBills.reduce((s, b) => s + parseFloat(String(b.amount)), 0),
      paid: thisMonthBills.filter((b) => b.isPaid).reduce((s, b) => s + parseFloat(String(b.amount)), 0),
      unpaid: thisMonthBills.filter((b) => !b.isPaid).reduce((s, b) => s + parseFloat(String(b.amount)), 0),
      overdue: bills.filter((b) => getBillStatus(b) === "overdue").length,
      upcoming: bills.filter((b) => !b.isPaid && getBillStatus(b) !== "overdue").length,
    };
  }, [bills]);

  const currentMonth = new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>Insights</Text>
          <Text style={[styles.pageSubtitle, { color: colors.muted }]}>{currentMonth}</Text>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={colors.primary} size="large" />
          </View>
        ) : (
          <>
            {/* Monthly Summary Cards */}
            <View style={styles.statsRow}>
              <View style={[styles.statCard, { backgroundColor: colors.primary }]}>
                <Text style={styles.statLabel}>Total Bills</Text>
                <Text style={styles.statValue}>{formatAmount(stats.total, currency)}</Text>
                <Text style={styles.statSub}>This month</Text>
              </View>
              <View style={styles.statsColumn}>
                <View style={[styles.miniCard, { backgroundColor: colors.success + "15", borderColor: colors.success + "30" }]}>
                  <Text style={[styles.miniLabel, { color: colors.success }]}>Paid</Text>
                  <Text style={[styles.miniValue, { color: colors.success }]}>
                    {formatAmount(stats.paid, currency)}
                  </Text>
                </View>
                <View style={[styles.miniCard, { backgroundColor: colors.error + "15", borderColor: colors.error + "30" }]}>
                  <Text style={[styles.miniLabel, { color: colors.error }]}>Unpaid</Text>
                  <Text style={[styles.miniValue, { color: colors.error }]}>
                    {formatAmount(stats.unpaid, currency)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Alert Stats */}
            <View style={styles.alertRow}>
              <View style={[styles.alertItem, { backgroundColor: colors.error + "12", borderColor: colors.error + "25" }]}>
                <IconSymbol name="exclamationmark.circle.fill" size={20} color={colors.error} />
                <Text style={[styles.alertNum, { color: colors.error }]}>{stats.overdue}</Text>
                <Text style={[styles.alertLbl, { color: colors.error }]}>Overdue</Text>
              </View>
              <View style={[styles.alertItem, { backgroundColor: colors.warning + "12", borderColor: colors.warning + "25" }]}>
                <IconSymbol name="clock.fill" size={20} color={colors.warning} />
                <Text style={[styles.alertNum, { color: colors.warning }]}>{stats.upcoming}</Text>
                <Text style={[styles.alertLbl, { color: colors.warning }]}>Upcoming</Text>
              </View>
              <View style={[styles.alertItem, { backgroundColor: colors.success + "12", borderColor: colors.success + "25" }]}>
                <IconSymbol name="checkmark.circle.fill" size={20} color={colors.success} />
                <Text style={[styles.alertNum, { color: colors.success }]}>
                  {stats.total > 0 ? Math.round((stats.paid / stats.total) * 100) : 0}%
                </Text>
                <Text style={[styles.alertLbl, { color: colors.success }]}>On Track</Text>
              </View>
            </View>

            {/* 6-Month Bar Chart */}
            <View style={[styles.chartCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.chartTitle, { color: colors.foreground }]}>6-Month Overview</Text>
              <View style={styles.barChart}>
                {monthlyData.map((m, i) => {
                  const barH = maxMonthly > 0 ? Math.max((m.total / maxMonthly) * 100, 4) : 4;
                  const paidH = m.total > 0 ? (m.paid / m.total) * barH : 0;
                  return (
                    <View key={i} style={styles.barGroup}>
                      <View style={styles.barWrapper}>
                        <View style={[styles.bar, { height: barH, backgroundColor: colors.primary + "25" }]}>
                          <View style={[styles.paidBar, { height: paidH, backgroundColor: colors.primary }]} />
                        </View>
                      </View>
                      <Text style={[styles.barLabel, { color: colors.muted }]}>{m.label}</Text>
                      {m.total > 0 && (
                        <Text style={[styles.barAmount, { color: colors.foreground }]}>
                          {formatAmount(m.total, currency).replace("$", "")}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
              <View style={styles.chartLegend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                  <Text style={[styles.legendLabel, { color: colors.muted }]}>Paid</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: colors.primary + "25" }]} />
                  <Text style={[styles.legendLabel, { color: colors.muted }]}>Total</Text>
                </View>
              </View>
            </View>

            {/* Category Breakdown */}
            {categoryBreakdown.length > 0 && (
              <View style={[styles.chartCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.chartTitle, { color: colors.foreground }]}>By Category</Text>
                <View style={styles.categoryList}>
                  {categoryBreakdown.map((item) => (
                    <View key={item.category} style={styles.categoryRow}>
                      <View style={[styles.categoryDot, { backgroundColor: item.color }]} />
                      <View style={styles.categoryInfo}>
                        <View style={styles.categoryHeader}>
                          <Text style={[styles.categoryName, { color: colors.foreground }]}>
                            {CATEGORY_LABELS[item.category]}
                          </Text>
                          <View style={styles.categoryRight}>
                            <Text style={[styles.categoryAmount, { color: colors.foreground }]}>
                              {formatAmount(item.amount, currency)}
                            </Text>
                            <Text style={[styles.categoryPct, { color: colors.muted }]}>
                              {item.pct}%
                            </Text>
                          </View>
                        </View>
                        <ProgressBar value={item.amount} max={stats.total} color={item.color} />
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {bills?.length === 0 && (
              <View style={styles.emptyState}>
                <View style={[styles.emptyIcon, { backgroundColor: colors.primary + "15" }]}>
                  <IconSymbol name="chart.bar.fill" size={40} color={colors.primary} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Data Yet</Text>
                <Text style={[styles.emptyDesc, { color: colors.muted }]}>
                  Add bills to see your spending insights here.
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  pageHeader: {
    paddingTop: 16,
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 14,
    fontWeight: "500",
    marginTop: 2,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: "center",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1.4,
    borderRadius: 20,
    padding: 20,
    gap: 4,
    shadowColor: "#1A73E8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  statLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontWeight: "500",
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  statSub: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    marginTop: 4,
  },
  statsColumn: {
    flex: 1,
    gap: 8,
  },
  miniCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    gap: 2,
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  miniValue: {
    fontSize: 14,
    fontWeight: "800",
  },
  alertRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  alertItem: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    alignItems: "center",
    gap: 4,
  },
  alertNum: {
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 24,
  },
  alertLbl: {
    fontSize: 11,
    fontWeight: "600",
  },
  chartCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 16,
  },
  barChart: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    height: 120,
  },
  barGroup: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  barWrapper: {
    flex: 1,
    justifyContent: "flex-end",
    width: "100%",
  },
  bar: {
    width: "100%",
    borderRadius: 6,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  paidBar: {
    width: "100%",
    borderRadius: 6,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: "600",
  },
  barAmount: {
    fontSize: 9,
    fontWeight: "600",
  },
  chartLegend: {
    flexDirection: "row",
    gap: 16,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: "500",
  },
  categoryList: {
    gap: 14,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  categoryInfo: {
    flex: 1,
    gap: 6,
  },
  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryName: {
    fontSize: 14,
    fontWeight: "600",
  },
  categoryRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: "700",
  },
  categoryPct: {
    fontSize: 12,
    fontWeight: "500",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  emptyDesc: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 24,
  },
});
