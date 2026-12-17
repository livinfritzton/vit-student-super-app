import { AcademicAttendance } from "../components/AcademicAttendance";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";
import {
  AttendanceCourse,
  AttendanceEntry,
  AttendanceStatus,
  CourseInput,
  getAttendanceCourses,
  addAttendanceCourse,
  markAttendance,
  getAttendanceHistory,
  updateAttendanceTarget,
  deleteAttendanceEntry,
  deleteAttendanceCourse,
} from "../services/attendanceApi";

const emptyForm = {
  course_name: "",
  course_code: "",
  slot: "",
  course_type: "Theory" as "Theory" | "Lab",
  initial_attended: "0",
  initial_total: "0",
  target: "75",
};

function today() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

export function AttendanceScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const [courses, setCourses] = useState<AttendanceCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [historyId, setHistoryId] = useState<number | null>(null);
  const [history, setHistory] = useState<AttendanceEntry[]>([]);
  const [targetId, setTargetId] = useState<number | null>(null);
  const [targetValue, setTargetValue] = useState("75");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [date, setDate] = useState(today());

  async function refresh() {
    setCourses(await getAttendanceCourses());
  }

  async function load() {
    setLoading(true);
    setError("");
    try {
      await refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function action(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
      await refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  function field(key: keyof typeof emptyForm, value: string) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  async function saveCourse() {
    const attended = Number(form.initial_attended);
    const total = Number(form.initial_total);
    const target = Number(form.target);

    if (!form.course_name.trim() || !form.course_code.trim()) {
      setError("Enter course name and course code.");
      return;
    }

    if (
      !Number.isInteger(attended) ||
      !Number.isInteger(total) ||
      attended < 0 ||
      total < attended ||
      !Number.isInteger(target) ||
      target < 1 ||
      target > 100
    ) {
      setError("Enter valid attendance counts and target.");
      return;
    }

    const data: CourseInput = {
      ...form,
      course_name: form.course_name.trim(),
      course_code: form.course_code.trim().toUpperCase(),
      initial_attended: attended,
      initial_total: total,
      target,
    };

    await action(async () => {
      await addAttendanceCourse(data);
      setForm(emptyForm);
      setAdding(false);
    });
  }

  async function mark(id: number, status: AttendanceStatus) {
    await action(async () => {
      await markAttendance(id, date, status);
      if (historyId === id) {
        setHistory(await getAttendanceHistory(id));
      }
    });
  }

  const attended = courses.reduce((sum, c) => sum + c.attended, 0);
  const total = courses.reduce((sum, c) => sum + c.total, 0);
  const overall = total ? (attended * 100 / total).toFixed(2) : "--";

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Pressable onPress={onBack}>
          <Feather name="arrow-left" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.heading}>Attendance Tracker</Text>
        <Pressable onPress={load} disabled={busy || loading}>
          <Feather name="refresh-cw" size={21} color={colors.primary} />
        </Pressable>
      </View>

      <AcademicAttendance />

      <Text style={styles.sectionTitle}>
        Manual Attendance Tracker
      </Text>

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Overall attendance</Text>
        <Text style={styles.overall}>
          {overall}{total ? "%" : ""}
        </Text>
        <Text style={styles.summaryLabel}>
          {attended} / {total} classes attended
        </Text>
        <Text style={styles.summaryLabel}>
          {courses.length} registered courses
        </Text>
      </View>

      <View style={styles.row}>
        <Text style={styles.sectionTitle}>My Courses</Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => setAdding(!adding)}
          disabled={busy}
        >
          <Text style={styles.whiteText}>
            {adding ? "Close" : "+ Add Course"}
          </Text>
        </Pressable>
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      {adding && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Add Course</Text>

          {([
            ["course_name", "Course name"],
            ["course_code", "Course code"],
            ["slot", "Slot"],
            ["initial_attended", "Classes attended"],
            ["initial_total", "Classes conducted"],
            ["target", "Target percentage"],
          ] as const).map(([key, label]) => (
            <View key={key}>
              <Text style={styles.label}>{label}</Text>
              <TextInput
                style={styles.input}
                value={form[key]}
                onChangeText={value => field(key, value)}
                placeholder={label}
                keyboardType={
                  key.startsWith("initial") || key === "target"
                    ? "number-pad"
                    : "default"
                }
              />
            </View>
          ))}

          <View style={styles.actions}>
            {(["Theory", "Lab"] as const).map(type => (
              <Pressable
                key={type}
                style={[
                  styles.outlineButton,
                  form.course_type === type && styles.selected,
                ]}
                onPress={() =>
                  setForm(prev => ({ ...prev, course_type: type }))
                }
              >
                <Text style={styles.buttonText}>{type}</Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={styles.primaryButton}
            onPress={saveCourse}
            disabled={busy}
          >
            <Text style={styles.whiteText}>Save Course</Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.label}>Attendance date (YYYY-MM-DD)</Text>
      <TextInput
        style={styles.input}
        value={date}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
      />

      {(loading || busy) && (
        <ActivityIndicator color={colors.primary} />
      )}

      {!loading && courses.length === 0 && (
        <View style={styles.card}>
          <Text style={styles.muted}>
            No courses yet. Add your first course using
            your existing VTOP attendance counts.
          </Text>
        </View>
      )}

      {courses.map(c => {
        const statusColor = c.meets_target === null
          ? colors.muted
          : c.meets_target ? "#15803d" : "#dc2626";

        return (
          <View style={styles.card} key={c.id}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.courseName}>{c.course_name}</Text>
                <Text style={styles.muted}>
                  {[c.course_code, c.slot, c.course_type]
                    .filter(Boolean).join(" | ")}
                </Text>
              </View>
              <Text style={[styles.percentage, { color: statusColor }]}>
                {c.percentage === null ? "--" : `${c.percentage}%`}
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View style={{
                height: 8,
                borderRadius: 8,
                backgroundColor: statusColor,
                width: `${c.percentage ?? 0}%`,
              }} />
            </View>

            <Text style={styles.muted}>
              {c.attended} attended | {c.total} conducted | {c.absent} absent
            </Text>

            <Text style={styles.label}>Target: {c.target}%</Text>

            {c.total > 0 && (
              <Text style={{ color: statusColor, fontWeight: "600" }}>
                {c.meets_target
                  ? `Allowable absences: ${c.can_miss}`
                  : c.must_attend === null
                    ? "Target cannot be reached with existing absences."
                    : `Attend ${c.must_attend} consecutive classes to reach target.`}
              </Text>
            )}

            <View style={styles.actions}>
              {(["present", "absent", "cancelled"] as const).map(status => (
                <Pressable
                  key={status}
                  disabled={busy}
                  onPress={() => mark(c.id, status)}
                  style={styles.outlineButton}
                >
                  <Text style={{
                    fontWeight: "600",
                    fontSize: 12,
                    color: status === "present"
                      ? "#15803d"
                      : status === "absent"
                        ? "#dc2626"
                        : colors.muted,
                  }}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.actions}>
              <Pressable
                style={styles.outlineButton}
                disabled={busy}
                onPress={() => action(async () => {
                  if (historyId === c.id) {
                    setHistoryId(null);
                  } else {
                    setHistory(await getAttendanceHistory(c.id));
                    setHistoryId(c.id);
                  }
                })}
              >
                <Text style={styles.buttonText}>History</Text>
              </Pressable>

              <Pressable
                style={styles.outlineButton}
                onPress={() => {
                  setTargetId(targetId === c.id ? null : c.id);
                  setTargetValue(String(c.target));
                }}
              >
                <Text style={styles.buttonText}>Target</Text>
              </Pressable>

              <Pressable
                style={styles.outlineButton}
                onPress={() => setConfirmDelete(c.id)}
              >
                <Text style={styles.error}>Delete</Text>
              </Pressable>
            </View>

            {targetId === c.id && (
              <View style={styles.subsection}>
                <TextInput
                  style={styles.input}
                  value={targetValue}
                  onChangeText={setTargetValue}
                  keyboardType="number-pad"
                />
                <Pressable
                  style={styles.primaryButton}
                  disabled={busy}
                  onPress={() => action(async () => {
                    const target = Number(targetValue);
                    if (!Number.isInteger(target) || target < 1 || target > 100) {
                      throw new Error("Target must be between 1 and 100.");
                    }
                    await updateAttendanceTarget(c.id, target);
                    setTargetId(null);
                  })}
                >
                  <Text style={styles.whiteText}>Update Target</Text>
                </Pressable>
              </View>
            )}

            {historyId === c.id && (
              <View style={styles.subsection}>
                <Text style={styles.sectionTitle}>Attendance History</Text>
                <Text style={styles.muted}>
                  Initial attendance: {c.initial_attended}/{c.initial_total}
                </Text>
                {history.length === 0 && (
                  <Text style={styles.muted}>No daily entries yet.</Text>
                )}
                {history.map(entry => (
                  <View key={entry.id} style={styles.historyRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.buttonText}>{entry.date}</Text>
                      <Text style={styles.muted}>{entry.status}</Text>
                    </View>
                    <Pressable
                      disabled={busy}
                      onPress={() => action(async () => {
                        await deleteAttendanceEntry(entry.id);
                        setHistory(await getAttendanceHistory(c.id));
                      })}
                    >
                      <Feather name="trash-2" size={18} color="#dc2626" />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {confirmDelete === c.id && (
              <View style={styles.subsection}>
                <Text style={styles.error}>
                  Delete this course and all its attendance history?
                </Text>
                <View style={styles.actions}>
                  <Pressable
                    style={styles.outlineButton}
                    onPress={() => setConfirmDelete(null)}
                  >
                    <Text style={styles.buttonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={styles.outlineButton}
                    disabled={busy}
                    onPress={() => action(async () => {
                      await deleteAttendanceCourse(c.id);
                      setConfirmDelete(null);
                      if (historyId === c.id) setHistoryId(null);
                    })}
                  >
                    <Text style={styles.error}>Confirm Delete</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        );
      })}

      <Text style={styles.note}>
        Manual attendance tracker. Verify official attendance in VTOP.
        Automatic synchronization is not yet available.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: { padding: 20, gap: 14 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  heading: {
    flex: 1,
    fontSize: 21,
    fontWeight: "800",
    color: colors.text,
  },
  summary: {
    backgroundColor: colors.primary,
    padding: 22,
    borderRadius: 18,
    gap: 6,
  },
  summaryLabel: { color: "#E4EDFF", fontSize: 13 },
  overall: { color: "#FFFFFF", fontSize: 38, fontWeight: "800" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  courseName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  percentage: { fontSize: 23, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 12 },
  label: { color: colors.text, fontSize: 13, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    color: colors.text,
    backgroundColor: colors.surface,
    marginTop: 5,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  whiteText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  outlineButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingVertical: 11,
    paddingHorizontal: 5,
    alignItems: "center",
  },
  selected: {
    backgroundColor: colors.paleBlue,
    borderColor: colors.primary,
  },
  buttonText: { color: colors.text, fontWeight: "600", fontSize: 12 },
  actions: { flexDirection: "row", gap: 8 },
  progressTrack: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 8,
    overflow: "hidden",
  },
  error: { color: "#dc2626", fontSize: 12 },
  subsection: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 12,
    gap: 10,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 9,
  },
  note: { color: colors.muted, fontSize: 11, lineHeight: 17 },
});

