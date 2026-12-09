import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { colors } from "../theme";
import {
  CourseMarks,
  createExaminationId,
} from "../types/examination";

const COURSE_TYPES = [
  "Theory Only",
  "Lab Only",
  "Embedded Theory",
  "Embedded Lab",
  "Project",
  "Other",
];

type Draft = Omit<
  CourseMarks,
  "id" | "assessments" | "updated_at"
>;

interface Props {
  course: CourseMarks | null;
  defaultSemester: string;
  existingCourses: CourseMarks[];
  onSave: (course: CourseMarks) => Promise<void>;
  onCancel: () => void;
}

export function MarkCourseEditor({
  course,
  defaultSemester,
  existingCourses,
  onSave,
  onCancel,
}: Props) {
  const [draft, setDraft] = useState<Draft>({
    semester: course?.semester ?? defaultSemester,
    class_number: course?.class_number ?? "",
    course_code: course?.course_code ?? "",
    course_title: course?.course_title ?? "",
    course_type: course?.course_type ?? "Theory Only",
    course_system: course?.course_system ?? "ACE",
    faculty: course?.faculty ?? "",
    slot: course?.slot ?? "",
    course_mode: course?.course_mode ?? "",
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  function update(
    key: keyof Draft,
    value: string
  ) {
    setDraft(old => ({
      ...old,
      [key]: value,
    }));
  }

  function field(
    key: keyof Draft,
    label: string,
    placeholder: string
  ) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>

        <TextInput
          value={draft[key]}
          editable={!busy}
          onChangeText={value => update(key, value)}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          autoCapitalize={
            key === "course_code" || key === "slot"
              ? "characters"
              : "sentences"
          }
          style={styles.input}
        />
      </View>
    );
  }

  async function save() {
    if (busyRef.current) return;

    setError("");

    const cleaned: Draft = {
      semester: draft.semester.trim(),
      class_number: draft.class_number.trim(),
      course_code: draft.course_code.trim().toUpperCase(),
      course_title: draft.course_title.trim(),
      course_type: draft.course_type.trim(),
      course_system: draft.course_system.trim(),
      faculty: draft.faculty.trim(),
      slot: draft.slot.trim().toUpperCase(),
      course_mode: draft.course_mode.trim(),
    };

    if (
      !cleaned.semester ||
      !cleaned.course_code ||
      !cleaned.course_title ||
      !cleaned.course_type
    ) {
      setError(
        "Semester, course code, title and type are required."
      );
      return;
    }

    const duplicate = existingCourses.some(item => {
      if (item.id === course?.id) return false;

      if (
        item.semester.toLowerCase() !==
        cleaned.semester.toLowerCase()
      ) {
        return false;
      }

      if (
        item.class_number &&
        cleaned.class_number
      ) {
        return (
          item.class_number === cleaned.class_number
        );
      }

      return (
        item.course_code.toUpperCase() ===
          cleaned.course_code &&
        item.course_type.toLowerCase() ===
          cleaned.course_type.toLowerCase()
      );
    });

    if (duplicate) {
      setError(
        "A matching course component already exists."
      );
      return;
    }

    const record: CourseMarks = {
      ...cleaned,
      id: course?.id ?? createExaminationId(),
      assessments: course?.assessments ?? [],
      updated_at: new Date().toISOString(),
    };

    busyRef.current = true;
    setBusy(true);

    try {
      await onSave(record);
    } catch {
      setError("Unable to save course. Please retry.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>
        {course ? "Edit course component" : "Add course component"}
      </Text>

      <Text style={styles.meta}>
        Enter the course details shown in VTOP.
        Theory and lab components should be recorded separately.
      </Text>

      {field("semester", "Semester *", "Winter Semester 2026-27")}
      {field("course_code", "Course code *", "BACHY105")}
      {field("course_title", "Course title *", "Applied Chemistry")}
      {field("class_number", "Class number", "Optional")}

      <Text style={styles.label}>Course type *</Text>

      <View style={styles.chips}>
        {COURSE_TYPES.map(type => (
          <Pressable
            key={type}
            disabled={busy}
            onPress={() => update("course_type", type)}
            style={[
              styles.chip,
              draft.course_type === type &&
                styles.activeChip,
            ]}
          >
            <Text style={[
              styles.chipText,
              draft.course_type === type &&
                { color: "#FFFFFF" },
            ]}>
              {type}
            </Text>
          </Pressable>
        ))}
      </View>

      {field("course_type", "Exact VTOP course type", "Course type")}
      {field("faculty", "Faculty", "Faculty name")}
      {field("course_system", "Course system", "ACE")}
      {field("slot", "Slot", "A1+TA1")}
      {field("course_mode", "Course mode", "Optional")}

      {!!error && (
        <Text style={styles.error}>{error}</Text>
      )}

      <View style={styles.row}>
        <Pressable
          disabled={busy}
          onPress={onCancel}
          style={styles.cancel}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>

        <Pressable
          disabled={busy}
          onPress={() => { void save(); }}
          style={[
            styles.save,
            { opacity: busy ? 0.5 : 1 },
          ]}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveText}>
              Save course
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    padding: 17,
    gap: 15,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    fontSize: 12,
    lineHeight: 19,
    color: colors.muted,
  },
  field: {
    gap: 7,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.background,
    padding: 13,
    color: colors.text,
    fontSize: 14,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: colors.paleBlue,
  },
  activeChip: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  cancel: {
    flex: 1,
    padding: 14,
    borderRadius: 11,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
  },
  cancelText: {
    fontWeight: "700",
    color: colors.primary,
  },
  save: {
    flex: 2,
    padding: 14,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: "center",
  },
  saveText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  error: {
    fontSize: 13,
    color: "#B91C1C",
    lineHeight: 19,
  },
});
