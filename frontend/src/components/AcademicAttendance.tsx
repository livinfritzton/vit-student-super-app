import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { AttendanceImport } from "./AttendanceImport";
import { colors } from "../theme";

import {
  getAcademicSnapshot,
  calculatePercentage,
  SnapshotResponse,
} from "../services/academicApi";

export function AcademicAttendance() {
  const [semester, setSemester] = useState("CH20262705");
  const [data, setData] = useState<SnapshotResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checked, setChecked] = useState(false);

  async function refresh() {
    if (loading || !semester.trim()) return;

    setLoading(true);
    setError("");
    setData(null);
    setChecked(false);

    try {
      const result = await getAcademicSnapshot(
        semester.trim()
      );

      setData(result);
      setChecked(true);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : String(e)
      );
    } finally {
      setLoading(false);
    }
  }

  const records = data?.snapshot.attendance ?? [];

  const attended = records.reduce(
    (sum, record) => sum + record.attended,
    0
  );

  const total = records.reduce(
    (sum, record) => sum + record.total,
    0
  );

  const overall = calculatePercentage(attended, total);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>
        Academic Attendance
      </Text>

      <Text style={styles.muted}>
        Student-imported VTOP data.
        Automatic live sync pending.
      </Text>

      <Text style={styles.label}>
        Semester ID
      </Text>

      <TextInput
        style={styles.input}
        value={semester}
        editable={!loading}
        autoCapitalize="characters"
        onChangeText={value => {
          setSemester(value);
          setData(null);
          setChecked(false);
          setError("");
        }}
        placeholder="Semester ID"
      />

      <AttendanceImport
        key={semester}
        semesterId={semester}
        onImported={refresh}
      />

      <Pressable
        style={[
          styles.button,
          loading && styles.disabledButton,
        ]}
        onPress={refresh}
        disabled={loading || !semester.trim()}
      >
        <Text style={styles.buttonText}>
          {loading
            ? "Loading..."
            : "Refresh Academic Data"}
        </Text>
      </Pressable>

      {loading && (
        <ActivityIndicator color={colors.primary} />
      )}

      {!!error && (
        <Text style={styles.error}>{error}</Text>
      )}

      {checked && !data && (
        <Text style={styles.muted}>
          No imported attendance found for this semester.
          Import your VTOP attendance HTML file first.
        </Text>
      )}

      {data && (
        <>
          <View style={styles.summary}>
            <Text style={styles.label}>
              Overall Attendance
            </Text>

            <Text style={styles.overall}>
              {overall === null ? "--" : `${overall}%`}
            </Text>

            <Text style={styles.muted}>
              {attended} / {total} classes attended
            </Text>

            <Text style={styles.muted}>
              {records.length} registered course components
            </Text>

            <Text style={styles.muted}>
              Last imported:{" "}
              {new Date(
                data.snapshot.synced_at
              ).toLocaleString()}
            </Text>

            <Text style={styles.muted}>
              Revision: {data.revision}
            </Text>
          </View>

          {records.map(record => {
            const percentage = calculatePercentage(
              record.attended,
              record.total
            );

            const percentageColor =
              percentage === null
                ? colors.muted
                : percentage < 75
                  ? "#DC2626"
                  : "#16A34A";

            return (
              <View
                key={record.course.class_id}
                style={styles.course}
              >
                <Text style={styles.courseName}>
                  {record.course.course_name}
                </Text>

                <Text style={styles.muted}>
                  {record.course.course_code} |{" "}
                  {record.course.slot} |{" "}
                  {record.course.course_type}
                </Text>

                {!!record.course.faculty_name && (
                  <Text style={styles.muted}>
                    Faculty: {record.course.faculty_name}
                  </Text>
                )}

                <Text
                  style={[
                    styles.percentage,
                    { color: percentageColor },
                  ]}
                >
                  {percentage === null
                    ? "--"
                    : `${percentage}%`}
                </Text>

                <Text style={styles.muted}>
                  {record.attended}/{record.total} classes
                </Text>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${percentage ?? 0}%`,
                        backgroundColor: percentageColor,
                      },
                    ]}
                  />
                </View>

                {percentage !== null &&
                  percentage < 75 && (
                    <Text style={styles.warning}>
                      Below 75% attendance
                    </Text>
                  )}
              </View>
            );
          })}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },

  heading: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },

  muted: {
    fontSize: 12,
    color: colors.muted,
  },

  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    color: colors.text,
  },

  button: {
    backgroundColor: colors.primary,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },

  disabledButton: {
    opacity: 0.5,
  },

  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

  summary: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },

  overall: {
    color: colors.primary,
    fontSize: 34,
    fontWeight: "800",
  },

  course: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 14,
    paddingBottom: 6,
    gap: 6,
  },

  courseName: {
    fontWeight: "700",
    fontSize: 16,
    color: colors.text,
  },

  percentage: {
    fontSize: 23,
    fontWeight: "800",
  },

  progressTrack: {
    height: 7,
    borderRadius: 8,
    backgroundColor: colors.border,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: 8,
  },

  warning: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "600",
  },

  error: {
    color: "#DC2626",
    fontSize: 12,
  },
});