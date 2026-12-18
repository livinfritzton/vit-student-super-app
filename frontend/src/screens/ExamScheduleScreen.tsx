import { AcademicRecords } from "../components/AcademicRecords";
import { ExamReminderSettings } from "../components/ExamReminderSettings";
import {
  syncExamReminders,
  notificationsSupported,
  loadReminderPreferences,
} from "../services/examinationNotifications";

import { exportExamSchedule } from "../services/examinationExport";
import React, { useEffect, useMemo, useState, useRef } from "react";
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
  ExamEntry,
  ExamType,
  EXAM_TYPES,
  createExaminationId,
} from "../types/examination";

import {
  loadExamEntries,
  saveExamEntry,
  deleteExamEntry,
  getSemesters,
  getExamStatus,
  getExamTimestamp,
  getNextExam,
  ExamStatus,
} from "../services/examinationStorage";

type Draft = {
  semester: string;
  exam_type: ExamType;
  course_code: string;
  course_title: string;
  course_type: string;
  class_id: string;
  slot: string;
  exam_date: string;
  exam_session: string;
  reporting_time: string;
  start_time: string;
  end_time: string;
  venue: string;
  seat_location: string;
  seat_number: string;
};

function emptyDraft(semester = ""): Draft {
  return {
    semester,
    exam_type: "CAT1",
    course_code: "",
    course_title: "",
    course_type: "",
    class_id: "",
    slot: "",
    exam_date: "",
    exam_session: "",
    reporting_time: "",
    start_time: "",
    end_time: "",
    venue: "",
    seat_location: "",
    seat_number: "",
  };
}

function formatTime(value: string | null) {
  if (!value) return "Not announced";

  const [hour, minute] = value.split(":").map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${
    hour >= 12 ? "PM" : "AM"
  }`;
}

function formatDate(value: string | null) {
  if (!value) return "Not announced";

  const timestamp = getExamTimestamp(value, "12:00");

  if (timestamp === null) return "Invalid date";

  return new Date(timestamp).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function countdown(timestamp: number, now: number) {
  const minutes = Math.max(
    0,
    Math.ceil((timestamp - now) / 60000)
  );

  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  return `${days}d ${hours}h ${mins}m`;
}

const STATUS_COLORS: Record<ExamStatus, string> = {
  Upcoming: "#2563EB",
  "In Progress": "#B7791F",
  Completed: "#16845B",
  Unscheduled: "#64748B",
};

export function ExamScheduleScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const [entries, setEntries] = useState<ExamEntry[]>([]);
  const [semester, setSemester] = useState("All");
  const [examType, setExamType] =
    useState<ExamType | "All">("All");

  const [status, setStatus] =
    useState<ExamStatus | "All">("All");

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const [error, setError] = useState("");
  const [editor, setEditor] = useState(false);
  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [deleteId, setDeleteId] =
    useState<string | null>(null);

  const [now, setNow] = useState(Date.now());
  const [reminderRevision, setReminderRevision] = useState(0);

  async function synchronizeReminders(records: ExamEntry[]) {
    if (!notificationsSupported()) return;

    try {
      const preferences = await loadReminderPreferences();

      if (!preferences.enabled) return;

      const result = await syncExamReminders(records);

      if (result.failed > 0 || !result.permissionGranted) {
        setError(
          "Exam saved, but some reminders could not be scheduled."
        );
      }
    } catch {
      setError(
        "Exam records saved, but reminder synchronization failed."
      );
    } finally {
      setReminderRevision(old => old + 1);
    }
  }

  const [exporting, setExporting] = useState(false);
  const exportRef = useRef(false);

  async function handleExport() {
    if (exportRef.current || !visibleEntries.length) return;

    exportRef.current = true;
    setExporting(true);
    setError("");

    try {
      await exportExamSchedule(
        visibleEntries,
        semester === "All" ? "All Semesters" : semester
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to export examination schedule."
      );
    } finally {
      exportRef.current = false;
      setExporting(false);
    }
  }

  async function refresh() {
    setLoading(true);
    setLoadFailed(false);
    setError("");

    try {
      setEntries(await loadExamEntries());
    } catch {
      setLoadFailed(true);
      setError("Unable to load examination records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();

    const timer = setInterval(
      () => setNow(Date.now()),
      15000
    );

    return () => clearInterval(timer);
  }, []);

  const semesters = useMemo(
    () => getSemesters(entries),
    [entries]
  );

  const semesterEntries = useMemo(
    () => entries.filter(item =>
      semester === "All" || item.semester === semester
    ),
    [entries, semester]
  );

  const visibleEntries = useMemo(() => {
    const term = search.trim().toLowerCase();

    return semesterEntries
      .filter(item =>
        examType === "All" ||
        item.exam_type === examType
      )
      .filter(item =>
        status === "All" ||
        getExamStatus(item, now) === status
      )
      .filter(item =>
        `${item.course_code} ${item.course_title} ${item.venue ?? ""}`
          .toLowerCase()
          .includes(term)
      )
      .sort((a, b) => {
        const first = getExamTimestamp(
          a.exam_date, a.start_time
        ) ?? Infinity;

        const second = getExamTimestamp(
          b.exam_date, b.start_time
        ) ?? Infinity;

        return first === second
          ? a.course_code.localeCompare(b.course_code)
          : first - second;
      });
  }, [semesterEntries, examType, status, search, now]);

  const nextExam = getNextExam(semesterEntries, now);

  const upcoming = semesterEntries.filter(
    item => getExamStatus(item, now) === "Upcoming"
  ).length;

  const completed = semesterEntries.filter(
    item => getExamStatus(item, now) === "Completed"
  ).length;

  function openNew() {
    setEditingId(null);
    setDraft(emptyDraft(
      semester === "All" ? "" : semester
    ));
    setError("");
    setEditor(true);
  }

  function openEdit(item: ExamEntry) {
    setEditingId(item.id);

    setDraft({
      semester: item.semester,
      exam_type: item.exam_type,
      course_code: item.course_code,
      course_title: item.course_title,
      course_type: item.course_type,
      class_id: item.class_id,
      slot: item.slot,
      exam_date: item.exam_date ?? "",
      exam_session: item.exam_session ?? "",
      reporting_time: item.reporting_time ?? "",
      start_time: item.start_time ?? "",
      end_time: item.end_time ?? "",
      venue: item.venue ?? "",
      seat_location: item.seat_location ?? "",
      seat_number: item.seat_number ?? "",
    });

    setError("");
    setEditor(true);
  }

  async function save() {
    if (busyRef.current || loadFailed) return;

    setError("");

    if (
      !draft.semester.trim() ||
      !draft.course_code.trim() ||
      !draft.course_title.trim()
    ) {
      setError(
        "Semester, course code and course title are required."
      );
      return;
    }

    const date = draft.exam_date.trim();
    const start = draft.start_time.trim();
    const end = draft.end_time.trim();
    const reporting = draft.reporting_time.trim();

    if (date && getExamTimestamp(date, "12:00") === null) {
      setError("Enter a valid date in YYYY-MM-DD format.");
      return;
    }

    if (start || end || reporting) {
      if (!date) {
        setError("Enter an exam date before adding times.");
        return;
      }

      for (const time of [start, end, reporting]) {
        if (time && getExamTimestamp(date, time) === null) {
          setError("Use valid 24-hour times in HH:mm format.");
          return;
        }
      }
    }

    if (Boolean(start) !== Boolean(end)) {
      setError("Enter both exam start and end times.");
      return;
    }

    if (start && end && end <= start) {
      setError("End time must be later than start time.");
      return;
    }

    if (reporting && start && reporting > start) {
      setError("Reporting time cannot be after exam start.");
      return;
    }

    const nullable = (value: string) =>
      value.trim() || null;

    const entry: ExamEntry = {
      id: editingId ?? createExaminationId(),
      semester: draft.semester.trim(),
      exam_type: draft.exam_type,
      course_code: draft.course_code.trim().toUpperCase(),
      course_title: draft.course_title.trim(),
      course_type: draft.course_type.trim(),
      class_id: draft.class_id.trim(),
      slot: draft.slot.trim(),
      exam_date: nullable(date),
      exam_session: nullable(draft.exam_session),
      reporting_time: nullable(reporting),
      start_time: nullable(start),
      end_time: nullable(end),
      venue: nullable(draft.venue),
      seat_location: nullable(draft.seat_location),
      seat_number: nullable(draft.seat_number),
      source: "manual",
      updated_at: new Date().toISOString(),
    };

    busyRef.current = true;
    setBusy(true);

    try {
      const updated = await saveExamEntry(entry);
      setEntries(updated);
      await synchronizeReminders(updated);
      setSemester(entry.semester);
      setExamType("All");
      setStatus("All");
      setSearch("");
      setEditor(false);
    } catch {
      setError("Unable to save the examination.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);

    try {
      const updated = await deleteExamEntry(id);
      setEntries(updated);
      setError("");
      await synchronizeReminders(updated);
      setSemester("All");
      setDeleteId(null);
    } catch {
      setError("Unable to delete the examination.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function chip(
    label: string,
    active: boolean,
    handler: () => void
  ) {
    return (
      <Pressable
        key={label}
        onPress={handler}
        disabled={busy}
        style={[
          styles.chip,
          active && styles.activeChip,
        ]}
      >
        <Text style={[
          styles.chipText,
          active && { color: "#FFFFFF" },
        ]}>
          {label}
        </Text>
      </Pressable>
    );
  }

  function field(
    key: Exclude<keyof Draft, "exam_type">,
    label: string,
    placeholder: string
  ) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>

        <TextInput
          style={styles.input}
          value={draft[key]}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          editable={!busy}
          maxLength={key === "course_title" ? 200 : 100}
          onChangeText={value =>
            setDraft(old => ({
              ...old,
              [key]: value,
            }))
          }
        />
      </View>
    );
  }

  function detail(label: string, value: string) {
    return (
      <View style={styles.detail}>
        <Text style={styles.meta}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    );
  }

  function renderExam(item: ExamEntry) {
    const examStatus = getExamStatus(item, now);
    const statusColor = STATUS_COLORS[examStatus];

    return (
      <View key={item.id} style={styles.card}>
        <View style={styles.row}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {item.exam_type}
            </Text>
          </View>

          <Text style={{
            color: statusColor,
            fontSize: 12,
            fontWeight: "700",
          }}>
            {examStatus}
          </Text>
        </View>

        <Text style={styles.meta}>
          {item.course_code} | {item.semester}
        </Text>

        <Text style={styles.courseTitle}>
          {item.course_title}
        </Text>

        <View style={styles.detailGrid}>
          {detail("Exam date", formatDate(item.exam_date))}
          {detail("Session", item.exam_session || "-")}
          {detail("Reporting time", formatTime(item.reporting_time))}
          {detail(
            "Exam time",
            item.start_time && item.end_time
              ? `${formatTime(item.start_time)} - ${formatTime(item.end_time)}`
              : "Not announced"
          )}
          {detail("Venue", item.venue || "Not announced")}
          {detail("Seat number", item.seat_number || "-")}
          {detail("Seat location", item.seat_location || "-")}
          {detail("Slot", item.slot || "-")}
          {detail("Course type", item.course_type || "-")}
          {detail("Class ID", item.class_id || "-")}
        </View>

        <View style={styles.row}>
          <Pressable
            disabled={busy}
            onPress={() => openEdit(item)}
            style={styles.secondaryButton}
          >
            <Feather name="edit-2" size={15} color={colors.primary} />
            <Text style={styles.link}>Edit</Text>
          </Pressable>

          <Pressable
            disabled={busy}
            onPress={() => setDeleteId(item.id)}
            style={styles.secondaryButton}
          >
            <Feather name="trash-2" size={15} color="#B91C1C" />
            <Text style={{ color: "#B91C1C", fontWeight: "700" }}>
              Delete
            </Text>
          </Pressable>
        </View>

        {deleteId === item.id && (
          <View style={styles.confirm}>
            <Text style={styles.value}>
              Delete this examination?
            </Text>

            <View style={styles.chips}>
              {chip("Confirm delete", true, () => {
                void remove(item.id);
              })}
              {chip("Cancel", false, () => setDeleteId(null))}
            </View>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Go back"
          disabled={busy}
          style={styles.iconButton}
          onPress={() => {
            if (editor) {
              setEditor(false);
              setError("");
            } else {
              onBack();
            }
          }}
        >
          <Feather name="arrow-left" size={22} color={colors.primary} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {editor
              ? editingId ? "Edit Exam" : "Add Exam"
              : "Exam Schedule"}
          </Text>

          <Text style={styles.meta}>
            VIT Chennai Examination Tracker
          </Text>
        </View>

        {!editor && (
          <Pressable
            accessibilityLabel="Add exam"
            disabled={loading || loadFailed || busy}
            onPress={openNew}
            style={styles.iconButton}
          >
            <Feather name="plus" size={24} color={colors.primary} />
          </Pressable>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AcademicRecords module="examinations" />
        {!!error && (
          <Text style={styles.error}>{error}</Text>
        )}

        {editor ? (
          <View style={styles.card}>
            <Text style={styles.heading}>
              Examination details
            </Text>

            {field("semester", "Semester *", "Fall Semester 2026-27")}

            <Text style={styles.label}>Exam type</Text>

            <View style={styles.chips}>
              {EXAM_TYPES.map(type =>
                chip(type, draft.exam_type === type, () =>
                  setDraft(old => ({
                    ...old,
                    exam_type: type,
                  }))
                )
              )}
            </View>

            {field("course_code", "Course code *", "BACSE104")}
            {field("course_title", "Course title *", "Structured and OOP")}
            {field("course_type", "Course type", "ETH / LO / OC")}
            {field("class_id", "Class ID", "Optional")}
            {field("slot", "Slot", "A1+TA1")}

            <Text style={styles.heading}>Date and time</Text>

            <Text style={styles.meta}>
              Leave unannounced details blank. All times are IST.
            </Text>

            {field("exam_date", "Exam date", "YYYY-MM-DD")}
            {field("exam_session", "Exam session", "FN1 / AN2")}
            {field("reporting_time", "Reporting time", "09:15")}
            {field("start_time", "Start time", "09:30")}
            {field("end_time", "End time", "11:00")}

            <Text style={styles.heading}>Venue and seating</Text>

            {field("venue", "Venue", "AB3-205")}
            {field("seat_location", "Seat location", "R4C5")}
            {field("seat_number", "Seat number", "43")}

            <Pressable
              disabled={busy}
              style={styles.primaryButton}
              onPress={() => { void save(); }}
            >
              <Text style={styles.buttonText}>
                {busy ? "Saving..." : "Save examination"}
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.notice}>
              <Feather name="info" size={18} color={colors.primary} />
              <Text style={styles.noticeText}>
                Personal schedule stored on this device.
                Always verify dates, venues and reporting
                instructions in official VTOP.
              </Text>
            </View>

            {loading ? (
              <ActivityIndicator color={colors.primary} />
            ) : loadFailed ? (
              <Pressable onPress={() => { void refresh(); }}>
                <Text style={styles.link}>Retry loading</Text>
              </Pressable>
            ) : (
              <>
                <ExamReminderSettings key={reminderRevision} />

                <Text style={styles.heading}>Select semester</Text>

                <View style={styles.chips}>
                  {["All", ...semesters].map(item =>
                    chip(item, semester === item, () => setSemester(item))
                  )}
                </View>

                <View style={styles.hero}>
                  <Text style={styles.heroLabel}>NEXT EXAM</Text>

                  {nextExam ? (
                    <>
                      <Text style={styles.heroTitle}>
                        {nextExam.course_title}
                      </Text>

                      <Text style={styles.heroLabel}>
                        {nextExam.exam_type} | {formatDate(nextExam.exam_date)}
                      </Text>

                      <Text style={styles.countdown}>
                        {countdown(
                          getExamTimestamp(
                            nextExam.exam_date,
                            nextExam.start_time
                          ) ?? now,
                          now
                        )}
                      </Text>

                      <Text style={styles.heroLabel}>
                        {formatTime(nextExam.start_time)} |
                        {" "}{nextExam.venue || "Venue not announced"}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.heroTitle}>
                      No upcoming exams
                    </Text>
                  )}
                </View>

                <View style={styles.summaryRow}>
                  {[
                    ["Total", semesterEntries.length],
                    ["Upcoming", upcoming],
                    ["Completed", completed],
                  ].map(([label, value]) => (
                    <View key={label} style={styles.summaryCard}>
                      <Text style={styles.summaryValue}>{value}</Text>
                      <Text style={styles.meta}>{label}</Text>
                    </View>
                  ))}
                </View>

                <Pressable
                  style={styles.primaryButton}
                  onPress={openNew}
                >
                  <Feather name="plus-circle" size={19} color="#FFFFFF" />
                  <Text style={styles.buttonText}>Add examination</Text>
                </Pressable>

                <TextInput
                  style={styles.input}
                  placeholder="Search course or venue..."
                  placeholderTextColor={colors.muted}
                  value={search}
                  onChangeText={setSearch}
                />

                <Text style={styles.heading}>Examination type</Text>

                <View style={styles.chips}>
                  {(["All", ...EXAM_TYPES] as const).map(item =>
                    chip(item, examType === item, () => setExamType(item))
                  )}
                </View>

                <View style={styles.chips}>
                  {([
                    "All",
                    "Upcoming",
                    "In Progress",
                    "Completed",
                    "Unscheduled",
                  ] as const).map(item =>
                    chip(item, status === item, () => setStatus(item))
                  )}
                </View>

                <View style={styles.row}>
                  <Text style={styles.heading}>
                    Examinations ({visibleEntries.length})
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Export filtered examination schedule"
                    disabled={
                      exporting ||
                      busy ||
                      visibleEntries.length === 0
                    }
                    onPress={() => { void handleExport(); }}
                    style={[
                      styles.exportButton,
                      {
                        opacity:
                          exporting ||
                          busy ||
                          visibleEntries.length === 0
                            ? 0.5 : 1,
                      },
                    ]}
                  >
                    {exporting ? (
                      <ActivityIndicator
                        size="small"
                        color={colors.primary}
                      />
                    ) : (
                      <Feather
                        name="download"
                        size={17}
                        color={colors.primary}
                      />
                    )}

                    <Text style={styles.link}>
                      {exporting ? "Exporting..." : "Export PDF"}
                    </Text>
                  </Pressable>
                </View>

                <Text style={styles.meta}>
                  PDF export includes examinations matching
                  your current semester, search and filters.
                </Text>

                {visibleEntries.length === 0 ? (
                  <View style={styles.empty}>
                    <Feather name="calendar" size={40} color={colors.muted} />
                    <Text style={styles.heading}>No examinations found</Text>
                    <Text style={styles.meta}>
                      Add an examination or change your filters.
                    </Text>
                  </View>
                ) : visibleEntries.map(renderExam)}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  exportButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: colors.paleBlue,
    borderWidth: 1,
    borderColor: colors.border,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.text,
  },
  content: {
    padding: 16,
    gap: 15,
    paddingBottom: 32,
    width: "100%",
    maxWidth: 1000,
    alignSelf: "center",
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 13,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: colors.primary,
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 22,
    gap: 10,
  },
  heroLabel: {
    fontSize: 13,
    color: "#DCEAFF",
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  countdown: {
    fontSize: 34,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  heading: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    padding: 16,
    gap: 13,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: colors.paleBlue,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  activeChip: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.paleBlue,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
  courseTitle: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: "800",
    color: colors.text,
  },
  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 12,
  },
  detail: {
    width: "46%",
    gap: 4,
  },
  value: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    padding: 12,
    backgroundColor: colors.surface,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    gap: 5,
  },
  summaryValue: {
    fontSize: 23,
    fontWeight: "800",
    color: colors.primary,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    color: colors.text,
    fontSize: 14,
  },
  primaryButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    padding: 9,
    borderRadius: 9,
    backgroundColor: colors.background,
  },
  link: {
    fontWeight: "700",
    color: colors.primary,
  },
  confirm: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.paleAmber,
    gap: 10,
  },
  empty: {
    padding: 30,
    alignItems: "center",
    gap: 12,
  },
  error: {
    padding: 12,
    color: "#B91C1C",
    backgroundColor: "#FEE2E2",
    borderRadius: 10,
  },
});

