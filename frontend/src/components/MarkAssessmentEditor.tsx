import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Switch,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { colors } from "../theme";

import {
  AssessmentMark,
  CourseMarks,
  createExaminationId,
  calculateWeightedMark,
} from "../types/examination";

interface Props {
  course: CourseMarks;
  assessment: AssessmentMark | null;
  onSave: (assessment: AssessmentMark) => Promise<void>;
  onCancel: () => void;
}

const TITLES = [
  "CAT1", "CAT2", "FAT", "DA1", "DA2", "DA3",
  "PAT1", "PAT2", "PAT3", "PAT4",
  "Quiz", "Assignment", "Lab FAT", "PP", "Other",
];

function asText(value: number | null | undefined) {
  return value == null ? "" : String(value);
}

function parseNumber(value: string): number | null {
  if (!value.trim()) return null;

  const result = Number(value);

  return Number.isFinite(result) ? result : null;
}

export function MarkAssessmentEditor({
  course,
  assessment,
  onSave,
  onCancel,
}: Props) {
  const [title, setTitle] = useState(
    assessment?.mark_title ?? ""
  );

  const [maximum, setMaximum] = useState(
    asText(assessment?.max_mark)
  );

  const [weightage, setWeightage] = useState(
    asText(assessment?.weightage_percent)
  );

  const [posted, setPosted] = useState(
    assessment?.scored_mark != null
  );

  const [score, setScore] = useState(
    asText(assessment?.scored_mark)
  );

  const [officialWeight, setOfficialWeight] = useState(
    asText(assessment?.weightage_mark)
  );

  const [average, setAverage] = useState(
    asText(assessment?.class_average)
  );

  const [strength, setStrength] = useState(
    asText(assessment?.mark_posted_strength)
  );

  const [status, setStatus] = useState(
    assessment?.status ?? ""
  );

  const [remark, setRemark] = useState(
    assessment?.remark ?? ""
  );

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const max = parseNumber(maximum);
  const weight = parseNumber(weightage);
  const scored = parseNumber(score);

  const otherWeightage = course.assessments
    .filter(item => item.id !== assessment?.id)
    .reduce(
      (sum, item) => sum + item.weightage_percent,
      0
    );

  const availableWeightage = Math.max(
    0,
    Number((100 - otherWeightage).toFixed(2))
  );

  let calculated: number | null = null;

  if (
    posted &&
    max !== null &&
    weight !== null &&
    scored !== null
  ) {
    try {
      calculated = calculateWeightedMark(
        scored, max, weight
      );
    } catch {
      calculated = null;
    }
  }

  function field(
    label: string,
    value: string,
    setter: (value: string) => void,
    placeholder: string,
    numeric = false
  ) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>

        <TextInput
          value={value}
          editable={!busy}
          onChangeText={setter}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          keyboardType={numeric ? "decimal-pad" : "default"}
          style={styles.input}
        />
      </View>
    );
  }

  async function save() {
    if (busyRef.current) return;

    setError("");

    if (!title.trim()) {
      setError("Assessment title is required.");
      return;
    }

    if (max === null || max <= 0) {
      setError("Maximum marks must be greater than zero.");
      return;
    }

    if (
      weight === null ||
      weight < 0 ||
      weight > 100
    ) {
      setError("Enter a valid weightage between 0 and 100.");
      return;
    }

    if (otherWeightage + weight > 100.000001) {
      setError("Total assessment weightage cannot exceed 100%.");
      return;
    }

    if (
      posted &&
      (
        scored === null ||
        scored < 0 ||
        scored > max
      )
    ) {
      setError("Scored marks must be between zero and maximum marks.");
      return;
    }

    const duplicate = course.assessments.some(
      item =>
        item.id !== assessment?.id &&
        item.mark_title.trim().toLowerCase() ===
          title.trim().toLowerCase()
    );

    if (duplicate) {
      setError("An assessment with this title already exists.");
      return;
    }

    const official = parseNumber(officialWeight);
    const classAverage = parseNumber(average);
    const postedStrength = parseNumber(strength);

    if (
      posted &&
      officialWeight.trim() &&
      (
        official === null ||
        official < 0 ||
        official > weight
      )
    ) {
      setError("Official weighted marks must be within the assessment weightage.");
      return;
    }

    if (
      posted &&
      average.trim() &&
      (
        classAverage === null ||
        classAverage < 0 ||
        classAverage > max
      )
    ) {
      setError("Class average must be within maximum marks.");
      return;
    }

    if (
      posted &&
      strength.trim() &&
      (
        postedStrength === null ||
        postedStrength < 0 ||
        !Number.isInteger(postedStrength)
      )
    ) {
      setError("Posted strength must be a non-negative whole number.");
      return;
    }

    const record: AssessmentMark = {
      id: assessment?.id ?? createExaminationId(),
      mark_title: title.trim(),
      max_mark: max,
      weightage_percent: weight,
      status: status.trim() || (posted ? "Posted" : "Pending"),
      scored_mark: posted ? scored : null,
      weightage_mark: posted ? official : null,
      class_average: posted ? classAverage : null,
      mark_posted_strength: posted ? postedStrength : null,
      remark: remark.trim(),
    };

    busyRef.current = true;
    setBusy(true);

    try {
      await onSave(record);
    } catch {
      setError("Unable to save assessment. Please retry.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>
        {assessment ? "Edit assessment" : "Add assessment"}
      </Text>

      <Text style={styles.meta}>
        {course.course_code} | {course.course_title}
      </Text>

      <View style={styles.notice}>
        <Text style={styles.label}>
          Available weightage: {availableWeightage}%
        </Text>
      </View>

      <View style={styles.chips}>
        {TITLES.map(item => (
          <Pressable
            key={item}
            disabled={busy}
            onPress={() => setTitle(item)}
            style={[
              styles.chip,
              title === item && styles.activeChip,
            ]}
          >
            <Text style={[
              styles.chipText,
              title === item && { color: "#FFFFFF" },
            ]}>
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      {field("Assessment title *", title, setTitle, "CAT1")}

      {field(
        "Maximum marks *",
        maximum,
        value => {
          setMaximum(value);
          setOfficialWeight("");
        },
        "50",
        true
      )}

      {field(
        "Weightage (%) *",
        weightage,
        value => {
          setWeightage(value);
          setOfficialWeight("");
        },
        "15",
        true
      )}

      <View style={styles.row}>
        <Text style={styles.label}>Marks posted</Text>

        <Switch
          value={posted}
          disabled={busy}
          onValueChange={value => {
            setPosted(value);
            setStatus("");
          }}
        />
      </View>

      {posted && (
        <>
          {field(
            "Scored marks *",
            score,
            value => {
              setScore(value);
              setOfficialWeight("");
            },
            "42",
            true
          )}

          <View style={styles.notice}>
            <Text style={styles.meta}>
              Calculated weighted marks
            </Text>

            <Text style={styles.result}>
              {calculated === null ? "-" : calculated}
              {" / "}
              {weight ?? "-"}
            </Text>
          </View>

          {field(
            "Official VTOP weighted mark (optional)",
            officialWeight,
            setOfficialWeight,
            "Leave blank for automatic calculation",
            true
          )}

          {field(
            "Class average (optional)",
            average,
            setAverage,
            "35",
            true
          )}

          {field(
            "Mark posted strength (optional)",
            strength,
            setStrength,
            "60",
            true
          )}
        </>
      )}

      {field(
        "VTOP status",
        status,
        setStatus,
        posted ? "Posted" : "Pending"
      )}

      {field(
        "Remark",
        remark,
        setRemark,
        "Optional"
      )}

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
              Save assessment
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
  notice: {
    backgroundColor: colors.paleBlue,
    padding: 14,
    borderRadius: 11,
    gap: 7,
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
    fontSize: 14,
    color: colors.text,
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
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  result: {
    fontSize: 25,
    fontWeight: "800",
    color: colors.primary,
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
    lineHeight: 19,
    color: "#B91C1C",
  },
});
