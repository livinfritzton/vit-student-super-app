import React, { useRef, useState } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";

import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";

import type { Grade } from "../services/cgpaApi";

import {
  GradeRecord,
  GRADES,
  GRADE_POINTS,
  validateGradeRecord,
} from "../types/grades";

import {
  createExaminationId,
} from "../types/examination";

const COURSE_TYPES = [
  "Theory",
  "Lab",
  "Embedded",
  "Project",
  "Other",
];

interface Props {
  record: GradeRecord | null;
  defaultSemester: string;
  existingRecords: GradeRecord[];
  onSave: (record: GradeRecord) => Promise<void>;
  onCancel: () => void;
}

export function GradeEditor({
  record,
  defaultSemester,
  existingRecords,
  onSave,
  onCancel,
}: Props) {
  const [semester, setSemester] = useState(
    record?.semester ?? defaultSemester
  );

  const [code, setCode] = useState(
    record?.course_code ?? ""
  );

  const [title, setTitle] = useState(
    record?.course_title ?? ""
  );

  const [type, setType] = useState(
    record?.course_type ?? "Theory"
  );

  const [credits, setCredits] = useState(
    record ? String(record.credits) : ""
  );

  const [grade, setGrade] =
    useState<Grade | null>(record?.grade ?? null);

  const [faculty, setFaculty] = useState(
    record?.faculty ?? ""
  );

  const [date, setDate] = useState(
    record?.published_date ?? ""
  );

  const [remark, setRemark] = useState(
    record?.remark ?? ""
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const busyRef = useRef(false);

  const semesters = Array.from(
    new Set(
      existingRecords.map(item => item.semester)
    )
  );

  const creditValue = Number(credits);

  const validCredits =
    credits.trim() !== "" &&
    Number.isFinite(creditValue) &&
    creditValue >= 0 &&
    creditValue <= 100;

  async function submit() {
    if (busyRef.current) return;

    setError("");

    try {
      if (!grade) {
        throw new Error(
          "Select the published course grade."
        );
      }

      if (!validCredits) {
        throw new Error(
          "Enter valid course credits."
        );
      }

      if (semester.trim().toLowerCase() === "all") {
        throw new Error(
          "Enter an actual semester name."
        );
      }

      if (date.trim()) {
        const value = date.trim();

        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          throw new Error(
            "Use YYYY-MM-DD for publication date."
          );
        }

        const parsed = new Date(
          value + "T00:00:00Z"
        );

        if (
          !Number.isFinite(parsed.getTime()) ||
          parsed.toISOString().slice(0, 10) !== value
        ) {
          throw new Error(
            "Enter a valid calendar date."
          );
        }
      }

      const updated: GradeRecord = {
        id: record?.id ?? createExaminationId(),
        semester: semester.trim(),
        course_code: code.trim().toUpperCase(),
        course_title: title.trim(),
        course_type: type.trim() || "Other",
        credits: creditValue,
        grade,
        faculty: faculty.trim(),
        published_date: date.trim() || null,
        remark: remark.trim(),
        updated_at: new Date().toISOString(),
      };

      validateGradeRecord(updated);

      const duplicate = existingRecords.some(item =>
        item.id !== updated.id &&
        item.semester.trim().toLowerCase() ===
          updated.semester.toLowerCase() &&
        item.course_code.trim().toUpperCase() ===
          updated.course_code
      );

      if (duplicate) {
        throw new Error(
          "This course already has a grade in this semester."
        );
      }

      busyRef.current = true;
      setBusy(true);

      await onSave(updated);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save grade."
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function field(
    label: string,
    value: string,
    setter: (value: string) => void,
    placeholder: string,
    numeric = false,
    multiline = false
  ) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>

        <TextInput
          value={value}
          onChangeText={setter}
          editable={!busy}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          keyboardType={
            numeric ? "decimal-pad" : "default"
          }
          multiline={multiline}
          style={[
            styles.input,
            multiline && {
              minHeight: 80,
              textAlignVertical: "top",
            },
          ]}
        />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={styles.title}>
            {record
              ? "Edit course grade"
              : "Add course grade"}
          </Text>

          <Text style={styles.meta}>
            Enter published results only.
          </Text>
        </View>

        <Pressable
          disabled={busy}
          onPress={onCancel}
          accessibilityLabel="Cancel grade editing"
        >
          <Feather
            name="x"
            size={24}
            color={colors.muted}
          />
        </Pressable>
      </View>

      {!!error && (
        <Text style={styles.error}>
          {error}
        </Text>
      )}

      {field(
        "Semester *",
        semester,
        setSemester,
        "Fall Semester 2026-27"
      )}

      {semesters.length > 0 && (
        <View style={styles.chips}>
          {semesters.map(item => (
            <Pressable
              key={item}
              disabled={busy}
              onPress={() => setSemester(item)}
              style={[
                styles.chip,
                semester === item &&
                  styles.activeChip,
              ]}
            >
              <Text style={[
                styles.chipText,
                semester === item &&
                  styles.activeText,
              ]}>
                {item}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {field(
        "Course code *",
        code,
        setCode,
        "Course code"
      )}

      {field(
        "Course title *",
        title,
        setTitle,
        "Course title"
      )}

      <Text style={styles.label}>
        Course type
      </Text>

      <View style={styles.chips}>
        {COURSE_TYPES.map(item => (
          <Pressable
            key={item}
            disabled={busy}
            onPress={() => setType(item)}
            style={[
              styles.chip,
              type === item && styles.activeChip,
            ]}
          >
            <Text style={[
              styles.chipText,
              type === item && styles.activeText,
            ]}>
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      {field(
        "Course type description",
        type,
        setType,
        "Course type"
      )}

      {field(
        "Credits *",
        credits,
        setCredits,
        "Enter credits",
        true
      )}

      <Text style={styles.label}>
        Published grade *
      </Text>

      <View style={styles.chips}>
        {GRADES.map(item => (
          <Pressable
            key={item}
            disabled={busy}
            onPress={() => setGrade(item)}
            accessibilityRole="button"
            accessibilityState={{
              selected: grade === item,
            }}
            style={[
              styles.gradeChip,
              grade === item &&
                styles.activeChip,
            ]}
          >
            <Text style={[
              styles.gradeText,
              grade === item &&
                styles.activeText,
            ]}>
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.summary}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.meta}>
            Grade points
          </Text>

          <Text style={styles.value}>
            {grade === null
              ? "-"
              : GRADE_POINTS[grade]}
          </Text>
        </View>

        <View style={{ flex: 1, gap: 6 }}>
          <Text style={styles.meta}>
            Weighted points
          </Text>

          <Text style={styles.value}>
            {grade !== null && validCredits
              ? Number(
                  (
                    creditValue *
                    GRADE_POINTS[grade]
                  ).toFixed(2)
                )
              : "-"}
          </Text>
        </View>
      </View>

      {field(
        "Faculty (optional)",
        faculty,
        setFaculty,
        "Faculty name"
      )}

      {field(
        "Publication date (optional)",
        date,
        setDate,
        "YYYY-MM-DD"
      )}

      {field(
        "Remarks (optional)",
        remark,
        setRemark,
        "Additional information",
        false,
        true
      )}

      <Text style={styles.meta}>
        For embedded courses, record the combined
        final grade when VTOP publishes one combined
        result. Avoid counting the same credits twice.
      </Text>

      <Pressable
        disabled={busy}
        onPress={() => { void submit(); }}
        style={[
          styles.saveButton,
          busy && { opacity: 0.6 },
        ]}
      >
        {busy ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.saveText}>
            {record ? "Save changes" : "Save grade"}
          </Text>
        )}
      </Pressable>

      <Pressable
        disabled={busy}
        onPress={onCancel}
        style={styles.cancelButton}
      >
        <Text style={styles.cancelText}>
          Cancel
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    padding: 18,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 15,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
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
    borderRadius: 11,
    padding: 13,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.background,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: colors.paleBlue,
    borderRadius: 9,
    padding: 10,
  },
  chipText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  activeChip: {
    backgroundColor: colors.primary,
  },
  activeText: {
    color: "#FFFFFF",
  },
  gradeChip: {
    width: 40,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  gradeText: {
    fontSize: 19,
    fontWeight: "800",
    color: colors.primary,
  },
  summary: {
    flexDirection: "row",
    backgroundColor: colors.paleBlue,
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  value: {
    color: colors.primary,
    fontSize: 25,
    fontWeight: "800",
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
  },
  saveText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 15,
  },
  cancelButton: {
    padding: 10,
    alignItems: "center",
  },
  cancelText: {
    color: colors.muted,
    fontWeight: "700",
  },
  error: {
    backgroundColor: "#FEE2E2",
    color: "#B91C1C",
    padding: 12,
    borderRadius: 10,
    fontSize: 13,
    lineHeight: 20,
  },
});
