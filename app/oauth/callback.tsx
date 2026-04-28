import { ThemedView } from "@/components/themed-view";
import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColors } from "@/hooks/use-colors";

export default function OAuthCallback() {
  const router = useRouter();
  const colors = useColors();
  const params = useLocalSearchParams<{
    code?: string;
    state?: string;
    error?: string;
    sessionToken?: string;
    user?: string;
  }>();
  const [status, setStatus] = useState<"processing" | "success" | "error">("processing");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Check for sessionToken in params first (web OAuth callback from server redirect)
        if (params.sessionToken) {
          await Auth.setSessionToken(params.sessionToken);

          if (params.user) {
            try {
              const userJson =
                typeof atob !== "undefined"
                  ? atob(params.user)
                  : Buffer.from(params.user, "base64").toString("utf-8");
              const userData = JSON.parse(userJson);
              const userInfo: Auth.User = {
                id: userData.id,
                openId: userData.openId,
                name: userData.name,
                email: userData.email,
                loginMethod: userData.loginMethod,
                lastSignedIn: new Date(userData.lastSignedIn || Date.now()),
              };
              await Auth.setUserInfo(userInfo);
            } catch (err) {
              console.error("[OAuth] Failed to parse user data:", err);
            }
          }

          setStatus("success");
          setTimeout(() => {
            router.replace("/(tabs)");
          }, 800);
          return;
        }

        // Build URL from params
        let url: string | null = null;
        if (params.code || params.state || params.error) {
          const urlParams = new URLSearchParams();
          if (params.code) urlParams.set("code", params.code);
          if (params.state) urlParams.set("state", params.state);
          if (params.error) urlParams.set("error", params.error);
          url = `?${urlParams.toString()}`;
        } else {
          const initialUrl = await Linking.getInitialURL();
          if (initialUrl) url = initialUrl;
        }

        // Check for error param
        const error =
          params.error || (url ? new URL(url, "http://dummy").searchParams.get("error") : null);
        if (error) {
          // "Authorize params not found" = portal session expired, user should retry
          const isSessionExpired =
            error.toLowerCase().includes("authorize params") ||
            error.toLowerCase().includes("not found") ||
            error.toLowerCase().includes("expired") ||
            error.toLowerCase().includes("invalid");

          setStatus("error");
          setErrorMessage(
            isSessionExpired
              ? "The login session expired. Please go back and try again — make sure to complete the sign-in without switching tabs."
              : `Sign-in failed: ${error}`,
          );
          return;
        }

        // Extract code and state
        let code: string | null = null;
        let state: string | null = null;
        let sessionToken: string | null = null;

        if (params.code && params.state) {
          code = params.code;
          state = params.state;
        } else if (url) {
          try {
            const urlObj = new URL(url);
            code = urlObj.searchParams.get("code");
            state = urlObj.searchParams.get("state");
            sessionToken = urlObj.searchParams.get("sessionToken");
          } catch {
            const match = url.match(/[?&](code|state|sessionToken)=([^&]+)/g);
            if (match) {
              match.forEach((param) => {
                const [key, value] = param.substring(1).split("=");
                if (key === "code") code = decodeURIComponent(value);
                if (key === "state") state = decodeURIComponent(value);
                if (key === "sessionToken") sessionToken = decodeURIComponent(value);
              });
            }
          }
        }

        if (sessionToken) {
          await Auth.setSessionToken(sessionToken);
          setStatus("success");
          setTimeout(() => router.replace("/(tabs)"), 800);
          return;
        }

        if (!code || !state) {
          setStatus("error");
          setErrorMessage(
            "Sign-in could not be completed. Please go back and try again.",
          );
          return;
        }

        // Exchange code for session token
        const result = await Api.exchangeOAuthCode(code, state);

        if (result.sessionToken) {
          await Auth.setSessionToken(result.sessionToken);

          if (result.user) {
            const userInfo: Auth.User = {
              id: result.user.id,
              openId: result.user.openId,
              name: result.user.name,
              email: result.user.email,
              loginMethod: result.user.loginMethod,
              lastSignedIn: new Date(result.user.lastSignedIn || Date.now()),
            };
            await Auth.setUserInfo(userInfo);
          }

          setStatus("success");
          setTimeout(() => router.replace("/(tabs)"), 800);
        } else {
          setStatus("error");
          setErrorMessage("Sign-in failed. Please go back and try again.");
        }
      } catch (error) {
        console.error("[OAuth] Callback error:", error);
        const msg = error instanceof Error ? error.message : "Unknown error";
        const isSessionExpired =
          msg.toLowerCase().includes("authorize params") ||
          msg.toLowerCase().includes("not found") ||
          msg.toLowerCase().includes("expired");

        setStatus("error");
        setErrorMessage(
          isSessionExpired
            ? "The login session expired. Please go back and try again — make sure to complete the sign-in without switching tabs."
            : `Sign-in failed: ${msg}`,
        );
      }
    };

    handleCallback();
  }, [params.code, params.state, params.error, params.sessionToken, params.user, router]);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["top", "bottom", "left", "right"]}>
      <ThemedView style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
        {status === "processing" && (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.message, { color: colors.foreground }]}>
              Completing sign-in...
            </Text>
          </>
        )}
        {status === "success" && (
          <>
            <Text style={[styles.successIcon]}>✓</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>Signed in!</Text>
            <Text style={[styles.message, { color: colors.muted }]}>Redirecting...</Text>
          </>
        )}
        {status === "error" && (
          <>
            <Text style={[styles.errorIcon]}>✕</Text>
            <Text style={[styles.title, { color: colors.error }]}>Sign-in Failed</Text>
            <Text style={[styles.message, { color: colors.foreground }]}>
              {errorMessage}
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.retryButton,
                { backgroundColor: colors.primary },
                pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
              ]}
              onPress={() => router.replace("/(auth)/login" as any)}
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </Pressable>
          </>
        )}
      </ThemedView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  successIcon: {
    fontSize: 56,
    color: "#22C55E",
    marginBottom: 8,
  },
  errorIcon: {
    fontSize: 56,
    color: "#EF4444",
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  message: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginTop: 8,
    maxWidth: 300,
  },
  retryButton: {
    marginTop: 28,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    minWidth: 160,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});
