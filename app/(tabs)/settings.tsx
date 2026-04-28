import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { useThemeContext } from "@/lib/theme-provider";
import { trpc } from "@/lib/trpc";
import { CURRENCY_SYMBOLS, type Currency } from "@/shared/types";
import { FREE_PLAN_BILL_LIMIT } from "@/shared/types";

const CURRENCIES: Currency[] = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "INR"];

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { colorScheme, setColorScheme } = useThemeContext();

  const { data: settings, refetch } = trpc.settings.get.useQuery(undefined, { enabled: !!user });
  const updateSettings = trpc.settings.update.useMutation();
  const { data: billCount } = trpc.bills.count.useQuery(undefined, { enabled: !!user });

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [currency, setCurrency] = useState<Currency>("USD");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setNotificationsEnabled(settings.notificationsEnabled ?? true);
      setCurrency((settings.currency as Currency) ?? "USD");
    }
  }, [settings]);

  const isPremium = settings?.subscriptionPlan === "premium";

  const handleToggleNotifications = async (val: boolean) => {
    setNotificationsEnabled(val);
    try {
      await updateSettings.mutateAsync({ notificationsEnabled: val });
    } catch (e) {
      setNotificationsEnabled(!val);
    }
  };

  const handleCurrencyChange = async (c: Currency) => {
    setCurrency(c);
    try {
      await updateSettings.mutateAsync({ currency: c });
    } catch (e) {
      setCurrency(currency);
    }
  };

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/(auth)/login" as any);
        },
      },
    ]);
  };

  const handleUpgrade = () => {
    router.push("/paywall" as any);
  };

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>Settings</Text>
        </View>

        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>
              {(user?.name ?? user?.email ?? "U")[0].toUpperCase()}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.foreground }]}>
              {user?.name ?? "User"}
            </Text>
            <Text style={[styles.profileEmail, { color: colors.muted }]}>
              {user?.email ?? ""}
            </Text>
          </View>
          {isPremium ? (
            <View style={[styles.premiumBadge, { backgroundColor: colors.accent + "20" }]}>
              <IconSymbol name="crown.fill" size={12} color={colors.accent} />
              <Text style={[styles.premiumBadgeText, { color: colors.accent }]}>Premium</Text>
            </View>
          ) : (
            <View style={[styles.freeBadge, { backgroundColor: colors.muted + "20" }]}>
              <Text style={[styles.freeBadgeText, { color: colors.muted }]}>Free</Text>
            </View>
          )}
        </View>

        {/* Premium Banner */}
        {!isPremium && (
          <Pressable
            style={({ pressed }) => [
              styles.premiumBanner,
              { backgroundColor: colors.accent },
              pressed && { opacity: 0.9 },
            ]}
            onPress={handleUpgrade}
          >
            <View style={styles.premiumBannerLeft}>
              <IconSymbol name="crown.fill" size={20} color="#FFFFFF" />
              <View>
                <Text style={styles.premiumBannerTitle}>Upgrade to Premium</Text>
                <Text style={styles.premiumBannerDesc}>
                  {billCount ?? 0}/{FREE_PLAN_BILL_LIMIT} bills used · Unlimited with Premium
                </Text>
              </View>
            </View>
            <IconSymbol name="chevron.right" size={18} color="rgba(255,255,255,0.8)" />
          </Pressable>
        )}

        {/* Appearance */}
        <View style={styles.sectionGroup}>
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>Appearance</Text>
          <View style={[styles.settingsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.settingRow}>
              <View style={[styles.settingIcon, { backgroundColor: colors.primary + "15" }]}>
                <IconSymbol name={colorScheme === "dark" ? "moon.fill" : "sun.max.fill"} size={18} color={colors.primary} />
              </View>
              <Text style={[styles.settingTitle, { color: colors.foreground }]}>Dark Mode</Text>
              <Switch
                value={colorScheme === "dark"}
                onValueChange={(val) => setColorScheme(val ? "dark" : "light")}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.sectionGroup}>
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>Notifications</Text>
          <View style={[styles.settingsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.settingRow}>
              <View style={[styles.settingIcon, { backgroundColor: colors.warning + "15" }]}>
                <IconSymbol name="bell.fill" size={18} color={colors.warning} />
              </View>
              <View style={styles.settingContent}>
                <Text style={[styles.settingTitle, { color: colors.foreground }]}>Bill Reminders</Text>
                <Text style={[styles.settingDesc, { color: colors.muted }]}>
                  Get notified before bills are due
                </Text>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        </View>

        {/* Currency */}
        <View style={styles.sectionGroup}>
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>Currency</Text>
          <View style={[styles.settingsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.currencyGrid}>
              {CURRENCIES.map((c) => (
                <Pressable
                  key={c}
                  style={({ pressed }) => [
                    styles.currencyChip,
                    currency === c
                      ? { backgroundColor: colors.primary, borderColor: colors.primary }
                      : { backgroundColor: colors.background, borderColor: colors.border },
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() => handleCurrencyChange(c)}
                >
                  <Text style={[
                    styles.currencySymbol,
                    { color: currency === c ? "#FFFFFF" : colors.foreground },
                  ]}>
                    {CURRENCY_SYMBOLS[c]}
                  </Text>
                  <Text style={[
                    styles.currencyCode,
                    { color: currency === c ? "rgba(255,255,255,0.85)" : colors.muted },
                  ]}>
                    {c}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* Account */}
        <View style={styles.sectionGroup}>
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>Account</Text>
          <View style={[styles.settingsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {isPremium && (
              <>
                <View style={styles.settingRow}>
                  <View style={[styles.settingIcon, { backgroundColor: colors.accent + "15" }]}>
                    <IconSymbol name="crown.fill" size={18} color={colors.accent} />
                  </View>
                  <View style={styles.settingContent}>
                    <Text style={[styles.settingTitle, { color: colors.foreground }]}>Premium Plan</Text>
                    <Text style={[styles.settingDesc, { color: colors.muted }]}>Unlimited bills & features</Text>
                  </View>
                  <View style={[styles.activeTag, { backgroundColor: colors.success + "20" }]}>
                    <Text style={[styles.activeTagText, { color: colors.success }]}>Active</Text>
                  </View>
                </View>
                <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
              </>
            )}
            <Pressable
              style={({ pressed }) => [styles.settingRow, pressed && { opacity: 0.7 }]}
              onPress={handleLogout}
            >
              <View style={[styles.settingIcon, { backgroundColor: colors.error + "15" }]}>
                <IconSymbol name="arrow.right" size={18} color={colors.error} />
              </View>
              <Text style={[styles.settingTitle, { color: colors.error }]}>Sign Out</Text>
              <IconSymbol name="chevron.right" size={16} color={colors.muted} />
            </Pressable>
          </View>
        </View>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={[styles.appInfoText, { color: colors.muted }]}>BillGuard v1.0.0</Text>
          <Text style={[styles.appInfoText, { color: colors.muted }]}>
            Never miss a payment again
          </Text>
        </View>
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
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
    marginBottom: 16,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontSize: 16,
    fontWeight: "700",
  },
  profileEmail: {
    fontSize: 13,
  },
  premiumBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  premiumBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  freeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  freeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  premiumBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 20,
    marginBottom: 24,
    shadowColor: "#7C3AED",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  premiumBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  premiumBannerTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  premiumBannerDesc: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    marginTop: 2,
  },
  sectionGroup: {
    marginBottom: 20,
    gap: 8,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    paddingLeft: 4,
  },
  settingsCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  settingContent: {
    flex: 1,
    gap: 2,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: "600",
    flex: 1,
  },
  settingDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  rowDivider: {
    height: 1,
    marginLeft: 62,
  },
  currencyGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    padding: 14,
  },
  currencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    gap: 2,
    minWidth: 64,
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: "700",
  },
  currencyCode: {
    fontSize: 11,
    fontWeight: "600",
  },
  activeTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  activeTagText: {
    fontSize: 12,
    fontWeight: "700",
  },
  appInfo: {
    alignItems: "center",
    paddingVertical: 16,
    gap: 4,
  },
  appInfoText: {
    fontSize: 12,
  },
});
