import { View, Text, Pressable, ActivityIndicator, StyleSheet, Platform } from "react-native";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { startOAuthLogin } from "@/constants/oauth";
import { IconSymbol } from "@/components/ui/icon-symbol";

export default function LoginScreen() {
  const colors = useColors();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await startOAuthLogin();
    } catch (err) {
      console.error("Login error:", err);
      setError("Could not open sign-in page. Please try again.");
    } finally {
      // On web, startOAuthLogin redirects the page so this may not run
      if (Platform.OS !== "web") {
        setLoading(false);
      }
    }
  };

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <View style={styles.container}>
        {/* Logo + Branding */}
        <View style={styles.heroSection}>
          <View style={[styles.logoContainer, { backgroundColor: colors.primary }]}>
            <IconSymbol name="dollarsign.circle.fill" size={48} color="#FFFFFF" />
          </View>
          <Text style={[styles.appName, { color: colors.foreground }]}>BillGuard</Text>
          <Text style={[styles.tagline, { color: colors.muted }]}>
            Never miss a payment again
          </Text>
        </View>

        {/* Feature Highlights */}
        <View style={styles.featuresSection}>
          {[
            { icon: "bell.fill" as const, text: "Smart reminders before due dates" },
            { icon: "checkmark.circle.fill" as const, text: "Track paid & unpaid bills" },
            { icon: "chart.bar.fill" as const, text: "Monthly spending overview" },
          ].map((feature, idx) => (
            <View key={idx} style={styles.featureRow}>
              <View style={[styles.featureIcon, { backgroundColor: colors.primary + "20" }]}>
                <IconSymbol name={feature.icon} size={20} color={colors.primary} />
              </View>
              <Text style={[styles.featureText, { color: colors.foreground }]}>
                {feature.text}
              </Text>
            </View>
          ))}
        </View>

        {/* Login Button */}
        <View style={styles.actionsSection}>
          {error && (
            <View style={[styles.errorBox, { backgroundColor: colors.error + "15", borderColor: colors.error + "40" }]}>
              <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
            </View>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.loginButton,
              { backgroundColor: colors.primary },
              pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
              loading && { opacity: 0.7 },
            ]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.loginButtonText}>Get Started</Text>
            )}
          </Pressable>

          {/* Tip for web users */}
          {Platform.OS === "web" && (
            <View style={[styles.tipBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.tipText, { color: colors.muted }]}>
                💡 <Text style={{ fontWeight: "600" }}>Tip:</Text> Complete the sign-in in the same window without switching tabs to avoid session errors.
              </Text>
            </View>
          )}

          <Text style={[styles.disclaimer, { color: colors.muted }]}>
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "space-between",
    paddingVertical: 32,
  },
  heroSection: {
    alignItems: "center",
    paddingTop: 40,
    gap: 12,
  },
  logoContainer: {
    width: 96,
    height: 96,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1A73E8",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  appName: {
    fontSize: 36,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginTop: 8,
  },
  tagline: {
    fontSize: 17,
    fontWeight: "400",
    textAlign: "center",
    lineHeight: 24,
  },
  featuresSection: {
    gap: 16,
    paddingVertical: 24,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    fontSize: 16,
    fontWeight: "500",
    flex: 1,
    lineHeight: 22,
  },
  actionsSection: {
    gap: 12,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  loginButton: {
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1A73E8",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  tipBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  tipText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  disclaimer: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
    marginTop: 4,
  },
});
