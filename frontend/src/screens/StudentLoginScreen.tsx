import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";
import { AuthSession, loginDemo } from "../services/authApi";

interface Props {
  onLoginSuccess: (session: AuthSession) => void;
}

export function StudentLoginScreen({ onLoginSuccess }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loginLock = useRef(false);

  async function handleLogin() {
    if (loginLock.current) return;

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    loginLock.current = true;
    setBusy(true);
    setError("");

    try {
      const session = await loginDemo(
        username.trim().toUpperCase(),
        password
      );

      setPassword("");
      onLoginSuccess(session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      loginLock.current = false;
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.logo}>
              <Feather
                name="book-open"
                size={32}
                color="#FFFFFF"
              />
            </View>

            <Text style={styles.brand}>VITSS</Text>

            <Text style={styles.title}>
              VIT Student Super App
            </Text>

            <Text style={styles.subtitle}>
              Your campus. Your academics. Your app.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Student Login</Text>

            <Text style={styles.label}>Username</Text>

            <View style={styles.inputRow}>
              <Feather
                name="user"
                size={19}
                color={colors.muted}
              />

              <TextInput
                style={styles.input}
                placeholder="Enter registration number"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!busy}
                value={username}
                onChangeText={(value) => {
                  setUsername(value.toUpperCase());
                  setError("");
                }}
              />
            </View>

            <Text style={styles.label}>Password</Text>

            <View style={styles.inputRow}>
              <Feather
                name="lock"
                size={19}
                color={colors.muted}
              />

              <TextInput
                style={styles.input}
                placeholder="Enter password"
                placeholderTextColor={colors.muted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!busy}
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  setError("");
                }}
                onSubmitEditing={handleLogin}
              />

              <Pressable
                accessibilityLabel={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                onPress={() => setShowPassword(!showPassword)}
              >
                <Feather
                  name={showPassword ? "eye-off" : "eye"}
                  size={20}
                  color={colors.muted}
                />
              </Pressable>
            </View>

            {!!error && (
              <Text style={styles.error}>{error}</Text>
            )}

            <Pressable
              disabled={busy}
              onPress={handleLogin}
              style={[
                styles.button,
                busy && styles.disabled,
              ]}
            >
              {busy ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>
                  Sign In
                </Text>
              )}
            </Pressable>
          </View>

          <Text style={styles.footer}>
            VITSS - Development Preview
          </Text>

          <Text style={styles.footer}>
            Use assigned test credentials, not VTOP credentials.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
  },
  content: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  logo: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  brand: {
    fontSize: 38,
    fontWeight: "800",
    letterSpacing: 2,
    color: colors.primary,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    marginTop: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 8,
    textAlign: "center",
  },
  card: {
    padding: 24,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    minHeight: 54,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.background,
    marginBottom: 18,
  },
  input: {
    flex: 1,
    minHeight: 52,
    fontSize: 15,
    color: colors.text,
  },
  button: {
    height: 54,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  disabled: {
    opacity: 0.6,
  },
  error: {
    fontSize: 13,
    color: "#D92D20",
    marginBottom: 12,
  },
  footer: {
    textAlign: "center",
    color: colors.muted,
    fontSize: 11,
    marginTop: 16,
  },
});
