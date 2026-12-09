import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  Switch,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";

import {
  REMINDER_OPTIONS,
  ReminderPreferences,
  notificationsSupported,
  loadReminderPreferences,
  saveReminderPreferences,
  requestReminderPermission,
  configureNotificationHandler,
  syncExamReminders,
  getScheduledReminderCount,
} from "../services/examinationNotifications";

import {
  loadExamEntries,
} from "../services/examinationStorage";

export function ExamReminderSettings() {
  const supported = notificationsSupported();

  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const [message, setMessage] = useState("");
  const [count, setCount] = useState(0);

  const [preferences, setPreferences] =
    useState<ReminderPreferences>({
      enabled: false,
      offsets: [1440, 120, 30],
    });

  useEffect(() => {
    async function initialize() {
      try {
        setPreferences(
          await loadReminderPreferences()
        );

        if (supported) {
          await configureNotificationHandler();

          setCount(
            await getScheduledReminderCount()
          );
        }
      } catch {
        setMessage("Unable to load reminder settings.");
      } finally {
        setLoading(false);
      }
    }

    void initialize();
  }, []);

  function toggleOffset(minutes: number) {
    setPreferences(old => ({
      ...old,
      offsets: old.offsets.includes(minutes)
        ? old.offsets.filter(value => value !== minutes)
        : [...old.offsets, minutes],
    }));
  }

  async function save() {
    if (busyRef.current || !supported) return;

    setMessage("");

    if (
      preferences.enabled &&
      preferences.offsets.length === 0
    ) {
      setMessage("Select at least one reminder interval.");
      return;
    }

    busyRef.current = true;
    setBusy(true);

    try {
      if (preferences.enabled) {
        const granted =
          await requestReminderPermission();

        if (!granted) {
          setMessage(
            "Notification permission denied. Check device settings."
          );
          return;
        }
      }

      await saveReminderPreferences(preferences);

      const entries = await loadExamEntries();

      const result = await syncExamReminders(entries);

      setCount(await getScheduledReminderCount());

      if (!preferences.enabled) {
        setMessage("Examination reminders disabled.");
      } else if (!result.permissionGranted) {
        setMessage("Notification permission is unavailable.");
      } else if (result.failed > 0) {
        setMessage(
          `${result.scheduled} reminders scheduled. ` +
          `${result.failed} could not be scheduled.`
        );
      } else {
        setMessage(
          `${result.scheduled} reminders scheduled. ` +
          "Only future reminder times are included."
        );
      }
    } catch {
      setMessage(
        "Unable to synchronize reminders. Please retry."
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <Pressable
        style={styles.header}
        onPress={() => setExpanded(old => !old)}
      >
        <View style={styles.icon}>
          <Feather
            name="bell"
            size={21}
            color={colors.primary}
          />
        </View>

        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.title}>
            Exam reminders
          </Text>

          <Text style={styles.meta}>
            {supported
              ? "Manage examination notifications"
              : "Available on supported mobile builds"}
          </Text>
        </View>

        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={20}
          color={colors.muted}
        />
      </Pressable>

      {expanded && (
        <View style={styles.body}>
          {!supported ? (
            <Text style={styles.meta}>
              Local examination notifications are not
              supported in the web version.
              Use a compatible Android or iOS build.
            </Text>
          ) : loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <View style={styles.row}>
                <Text style={styles.label}>
                  Enable reminders
                </Text>

                <Switch
                  value={preferences.enabled}
                  disabled={busy}
                  onValueChange={enabled =>
                    setPreferences(old => ({
                      ...old,
                      enabled,
                    }))
                  }
                  trackColor={{
                    false: colors.border,
                    true: colors.primary,
                  }}
                />
              </View>

              {preferences.enabled && (
                <>
                  <Text style={styles.label}>
                    Remind me before exam starts
                  </Text>

                  {REMINDER_OPTIONS.map(option => {
                    const selected =
                      preferences.offsets.includes(
                        option.minutes
                      );

                    return (
                      <Pressable
                        key={option.minutes}
                        disabled={busy}
                        accessibilityRole="checkbox"
                        accessibilityState={{
                          checked: selected,
                        }}
                        style={[
                          styles.option,
                          selected && styles.selected,
                        ]}
                        onPress={() =>
                          toggleOffset(option.minutes)
                        }
                      >
                        <Feather
                          name={
                            selected
                              ? "check-square"
                              : "square"
                          }
                          size={19}
                          color={
                            selected
                              ? colors.primary
                              : colors.muted
                          }
                        />

                        <Text style={styles.label}>
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </>
              )}

              <Text style={styles.meta}>
                {count} pending reminders at last check
              </Text>

              <Pressable
                disabled={busy}
                onPress={() => { void save(); }}
                style={[
                  styles.button,
                  { opacity: busy ? 0.5 : 1 },
                ]}
              >
                <Text style={styles.buttonText}>
                  {busy
                    ? "Synchronizing..."
                    : "Save and synchronize"}
                </Text>
              </Pressable>

              {!!message && (
                <Text style={styles.meta}>
                  {message}
                </Text>
              )}

              <Text style={styles.meta}>
                Notification delivery depends on device
                permissions and operating system settings.
                Always verify examination details in VTOP.
              </Text>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 15,
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    fontSize: 12,
    lineHeight: 19,
    color: colors.muted,
  },
  body: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 14,
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: {
    backgroundColor: colors.paleBlue,
    borderColor: colors.primary,
  },
  button: {
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: 11,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
});
