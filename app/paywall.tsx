import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import { FREE_PLAN_BILL_LIMIT } from "@/shared/types";

const FEATURES = [
  {
    icon: "list.bullet" as const,
    title: "Unlimited Bills",
    desc: `Free plan is limited to ${FREE_PLAN_BILL_LIMIT} bills`,
    premium: true,
  },
  {
    icon: "bell.fill" as const,
    title: "Advanced Reminders",
    desc: "Custom reminder schedules for each bill",
    premium: true,
  },
  {
    icon: "chart.bar.fill" as const,
    title: "Full Insights",
    desc: "Detailed spending analytics & trends",
    premium: true,
  },
  {
    icon: "repeat" as const,
    title: "Smart Recurring",
    desc: "Auto-renew bills with smart scheduling",
    premium: true,
  },
  {
    icon: "star.fill" as const,
    title: "Priority Support",
    desc: "Get help faster with premium support",
    premium: true,
  },
];

const PLANS = [
  {
    id: "monthly",
    label: "Monthly",
    price: "$2.99",
    period: "/month",
    badge: null,
  },
  {
    id: "yearly",
    label: "Yearly",
    price: "$19.99",
    period: "/year",
    badge: "Save 44%",
  },
];

export default function PaywallScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState("yearly");
  const [upgrading, setUpgrading] = useState(false);

  const updateSettings = trpc.settings.update.useMutation();
  const utils = trpc.useUtils();

  const handleUpgrade = async () => {
    setUpgrading(true);
    try {
      // In a real app, this would go through a payment provider (Stripe, RevenueCat, etc.)
      // For demo purposes, we directly upgrade the plan
      await updateSettings.mutateAsync({ subscriptionPlan: "premium" });
      await utils.settings.get.invalidate();

      Alert.alert(
        "Welcome to Premium! 🎉",
        "You now have access to all premium features. Enjoy unlimited bills and advanced reminders!",
        [
          {
            text: "Let's Go!",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (e) {
      Alert.alert("Error", "Failed to upgrade. Please try again.");
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <View style={styles.container}>
        {/* Close Button */}
        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [styles.closeButton, pressed && { opacity: 0.6 }]}
            onPress={() => router.back()}
          >
            <IconSymbol name="xmark" size={20} color={colors.foreground} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero */}
          <View style={styles.hero}>
            <View style={[styles.heroIcon, { backgroundColor: colors.accent }]}>
              <IconSymbol name="crown.fill" size={40} color="#FFFFFF" />
            </View>
            <Text style={[styles.heroTitle, { color: colors.foreground }]}>
              BillGuard Premium
            </Text>
            <Text style={[styles.heroDesc, { color: colors.muted }]}>
              Take full control of your finances with unlimited bill tracking and smart reminders.
            </Text>
          </View>

          {/* Features */}
          <View style={[styles.featuresCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {FEATURES.map((f, i) => (
              <View key={i}>
                {i > 0 && <View style={[styles.featureDivider, { backgroundColor: colors.border }]} />}
                <View style={styles.featureRow}>
                  <View style={[styles.featureIcon, { backgroundColor: colors.accent + "15" }]}>
                    <IconSymbol name={f.icon} size={18} color={colors.accent} />
                  </View>
                  <View style={styles.featureContent}>
                    <Text style={[styles.featureTitle, { color: colors.foreground }]}>{f.title}</Text>
                    <Text style={[styles.featureDesc, { color: colors.muted }]}>{f.desc}</Text>
                  </View>
                  <IconSymbol name="checkmark.circle.fill" size={20} color={colors.success} />
                </View>
              </View>
            ))}
          </View>

          {/* Plan Selection */}
          <View style={styles.plansRow}>
            {PLANS.map((plan) => (
              <Pressable
                key={plan.id}
                style={({ pressed }) => [
                  styles.planCard,
                  selectedPlan === plan.id
                    ? { backgroundColor: colors.accent, borderColor: colors.accent }
                    : { backgroundColor: colors.surface, borderColor: colors.border },
                  pressed && { opacity: 0.9 },
                ]}
                onPress={() => setSelectedPlan(plan.id)}
              >
                {plan.badge && (
                  <View style={styles.planBadge}>
                    <Text style={styles.planBadgeText}>{plan.badge}</Text>
                  </View>
                )}
                <Text style={[
                  styles.planLabel,
                  { color: selectedPlan === plan.id ? "rgba(255,255,255,0.8)" : colors.muted },
                ]}>
                  {plan.label}
                </Text>
                <Text style={[
                  styles.planPrice,
                  { color: selectedPlan === plan.id ? "#FFFFFF" : colors.foreground },
                ]}>
                  {plan.price}
                </Text>
                <Text style={[
                  styles.planPeriod,
                  { color: selectedPlan === plan.id ? "rgba(255,255,255,0.7)" : colors.muted },
                ]}>
                  {plan.period}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* CTA */}
          <Pressable
            style={({ pressed }) => [
              styles.upgradeButton,
              { backgroundColor: colors.accent },
              pressed && { opacity: 0.9 },
              upgrading && { opacity: 0.7 },
            ]}
            onPress={handleUpgrade}
            disabled={upgrading}
          >
            {upgrading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <IconSymbol name="crown.fill" size={18} color="#FFFFFF" />
                <Text style={styles.upgradeButtonText}>
                  Upgrade to Premium
                </Text>
              </>
            )}
          </Pressable>

          <Text style={[styles.disclaimer, { color: colors.muted }]}>
            Cancel anytime. No hidden fees. Secure payment.
          </Text>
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
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: "flex-end",
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 20,
  },
  hero: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  heroIcon: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
    textAlign: "center",
  },
  heroDesc: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  featuresCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  featureContent: {
    flex: 1,
    gap: 2,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  featureDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  featureDivider: {
    height: 1,
    marginLeft: 62,
  },
  plansRow: {
    flexDirection: "row",
    gap: 12,
  },
  planCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 16,
    alignItems: "center",
    gap: 4,
    position: "relative",
  },
  planBadge: {
    position: "absolute",
    top: -10,
    backgroundColor: "#F59E0B",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  planBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  planLabel: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 8,
  },
  planPrice: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  planPeriod: {
    fontSize: 12,
    fontWeight: "500",
  },
  upgradeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  upgradeButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  disclaimer: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
});
