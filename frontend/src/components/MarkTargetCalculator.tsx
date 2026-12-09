import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
} from "react-native";

import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";
import { CourseMarks } from "../types/examination";

import {
  calculateCoursePerformance,
  isPosted,
} from "../services/marksAnalytics";

const TARGETS = [60, 75, 80, 85, 90, 95, 97, 100];

function format(value: number) {
  return Number(value.toFixed(2)).toString();
}

function roundUp(value: number) {
  return Math.ceil((value - 0.000000001) * 100) / 100;
}

export function MarkTargetCalculator({
  courses,
}: {
  courses: CourseMarks[];
}) {
  const [expanded, setExpanded] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [targetText, setTargetText] = useState("90");

  const course =
    courses.find(item => item.id === selectedId)
    ?? courses[0];

  if (!course) return null;

  const stats = calculateCoursePerformance(course);

  const target = Number(targetText);

  const validTarget =
    targetText.trim() !== "" &&
    Number.isFinite(target) &&
    target >= 0 &&
    target <= 100;

  const validAssessments = course.assessments.every(
    mark =>
      Number.isFinite(mark.max_mark) &&
      mark.max_mark > 0 &&
      Number.isFinite(mark.weightage_percent) &&
      mark.weightage_percent >= 0 &&
      mark.weightage_percent <= 100 &&
      (
        mark.scored_mark === null ||
        (
          Number.isFinite(mark.scored_mark) &&
          mark.scored_mark >= 0 &&
          mark.scored_mark <= mark.max_mark
        )
      )
  );

  const completeStructure =
    course.assessments.length > 0 &&
    validAssessments &&
    !stats.invalidWeightage &&
    stats.uncalculatedCount === 0 &&
    Math.abs(stats.totalWeightage - 100) < 0.000001;

  const earned = stats.weightedEarned;
  const remaining = stats.remainingWeightage;
  const maximum = earned + remaining;

  const required = validTarget
    ? Math.max(0, target - earned)
    : 0;

  const possible =
    validTarget &&
    completeStructure &&
    required <= remaining + 0.000001;

  const achieved =
    validTarget &&
    earned >= target - 0.000001;

  const requiredPercentage =
    remaining > 0
      ? required / remaining * 100
      : null;

  const pending = course.assessments.filter(
    mark => !isPosted(mark) &&
      mark.weightage_percent > 0
  );

  function detail(label: string, value: string) {
    return (
      <View style={styles.detail}>
        <Text style={styles.meta}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setExpanded(old => !old)}
        style={styles.row}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
        <View style={styles.icon}>
          <Feather
            name="target"
            size={23}
            color={colors.primary}
          />
        </View>

        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.title}>
            Target score calculator
          </Text>

          <Text style={styles.meta}>
            Plan your remaining assessments
          </Text>
        </View>

        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={20}
          color={colors.primary}
        />
      </Pressable>

      {expanded && (
        <>
          <Text style={styles.heading}>
            Select course component
          </Text>

          <View style={styles.chips}>
            {courses.map(item => (
              <Pressable
                key={item.id}
                onPress={() => setSelectedId(item.id)}
                style={[
                  styles.chip,
                  course.id === item.id &&
                    styles.activeChip,
                ]}
              >
                <Text style={[
                  styles.chipText,
                  course.id === item.id &&
                    { color: "#FFFFFF" },
                ]}>
                  {item.course_code} | {item.course_type}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.heading}>
            {course.course_title}
          </Text>

          <Text style={styles.meta}>
            {course.semester} | {course.course_type}
          </Text>

          <View style={styles.details}>
            {detail(
              "Weighted marks earned",
              `${format(earned)}/100`
            )}

            {detail(
              "Posted weightage",
              `${format(stats.postedWeightage)}%`
            )}

            {detail(
              "Pending weightage",
              `${format(remaining)}%`
            )}

            {detail(
              "Configured weightage",
              `${format(stats.totalWeightage)}%`
            )}
          </View>

          {!completeStructure ? (
            <View style={styles.warningBox}>
              <Text style={styles.warning}>
                A complete and valid 100% assessment
                structure is required.
              </Text>

              <Text style={styles.meta}>
                Add all remaining assessments with their
                correct maximum marks and weightage.
                Leave unposted scores blank.
              </Text>
            </View>
          ) : (
            <>
              <Text style={styles.heading}>
                Desired overall score
              </Text>

              <TextInput
                value={targetText}
                onChangeText={setTargetText}
                keyboardType="decimal-pad"
                placeholder="90"
                placeholderTextColor={colors.muted}
                style={styles.input}
              />

              <View style={styles.chips}>
                {TARGETS.map(value => (
                  <Pressable
                    key={value}
                    onPress={() =>
                      setTargetText(String(value))
                    }
                    style={[
                      styles.chip,
                      validTarget && target === value &&
                        styles.activeChip,
                    ]}
                  >
                    <Text style={[
                      styles.chipText,
                      validTarget && target === value &&
                        { color: "#FFFFFF" },
                    ]}>
                      {value}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {!validTarget ? (
                <Text style={styles.warning}>
                  Enter a target between 0 and 100.
                </Text>
              ) : (
                <>
                  <View style={styles.details}>
                    {detail(
                      "Maximum possible score",
                      `${format(maximum)}/100`
                    )}

                    {detail(
                      "Additional weighted marks needed",
                      format(required)
                    )}
                  </View>

                  <View style={[
                    styles.result,
                    {
                      backgroundColor: possible
                        ? colors.primary
                        : "#FEE2E2",
                    },
                  ]}>
                    <Text style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: possible
                        ? "#DCEAFF"
                        : "#B91C1C",
                    }}>
                      {achieved
                        ? "Target already reached"
                        : possible
                          ? "Target is achievable"
                          : "Target is not achievable"}
                    </Text>

                    <Text style={{
                      fontSize: 30,
                      fontWeight: "800",
                      color: possible
                        ? "#FFFFFF"
                        : "#B91C1C",
                    }}>
                      {achieved
                        ? "0%"
                        : requiredPercentage === null
                          ? "-"
                          : `${format(requiredPercentage)}%`}
                    </Text>

                    <Text style={{
                      fontSize: 12,
                      lineHeight: 19,
                      color: possible
                        ? "#DCEAFF"
                        : "#B91C1C",
                    }}>
                      {achieved
                        ? "No additional weighted marks needed for this numerical target."
                        : possible
                          ? "Required weighted average across remaining assessments."
                          : `Maximum possible overall score is ${format(maximum)}/100.`}
                    </Text>
                  </View>

                  {possible && pending.length > 0 && (
                    <>
                      <Text style={styles.heading}>
                        Suggested assessment targets
                      </Text>

                      <Text style={styles.meta}>
                        One possible plan using the same
                        percentage across all remaining
                        weighted assessments. Other score
                        combinations may also work.
                      </Text>

                      {pending.map(mark => {
                        const rawRequired =
                          (requiredPercentage ?? 0)
                          / 100 * mark.max_mark;

                        const suggested = Math.min(
                          mark.max_mark,
                          Math.max(0, roundUp(rawRequired))
                        );

                        return (
                          <View
                            key={mark.id}
                            style={styles.assessment}
                          >
                            <View style={styles.row}>
                              <View style={{ flex: 1, gap: 4 }}>
                                <Text style={styles.label}>
                                  {mark.mark_title}
                                </Text>

                                <Text style={styles.meta}>
                                  Weightage: {mark.weightage_percent}%
                                </Text>
                              </View>

                              <Text style={styles.required}>
                                {format(suggested)} / {mark.max_mark}
                              </Text>
                            </View>

                            <View style={styles.track}>
                              <View style={[
                                styles.fill,
                                {
                                  width: `${Math.min(
                                    100,
                                    suggested /
                                    mark.max_mark * 100
                                  )}%`,
                                },
                              ]} />
                            </View>
                          </View>
                        );
                      })}
                    </>
                  )}

                  {!possible && (
                    <Text style={styles.warning}>
                      Target shortfall: {
                        format(Math.max(0, target - maximum))
                      } weighted marks, even with full
                      marks in all remaining assessments.
                    </Text>
                  )}

                  {pending.length === 0 && (
                    <Text style={styles.meta}>
                      No weighted assessments remain pending.
                    </Text>
                  )}
                </>
              )}
            </>
          )}

          <View style={styles.notice}>
            <Feather
              name="info"
              size={19}
              color={colors.primary}
            />

            <Text style={[
              styles.meta,
              { flex: 1, color: colors.primary },
            ]}>
              This calculator predicts numerical weighted
              scores only. Relative grading, separate
              passing requirements, moderation and official
              rounding rules may affect final grades.
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    padding: 16,
    gap: 15,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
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
    fontSize: 17,
    fontWeight: "800",
    color: colors.text,
  },
  heading: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    fontSize: 12,
    lineHeight: 19,
    color: colors.muted,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  value: {
    fontSize: 19,
    fontWeight: "800",
    color: colors.primary,
  },
  details: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    backgroundColor: colors.background,
    padding: 13,
    borderRadius: 12,
  },
  detail: {
    width: "46%",
    gap: 5,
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
  input: {
    padding: 13,
    fontSize: 22,
    fontWeight: "700",
    color: colors.primary,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: 11,
  },
  result: {
    borderRadius: 14,
    padding: 18,
    gap: 10,
  },
  assessment: {
    padding: 13,
    borderRadius: 11,
    backgroundColor: colors.background,
    gap: 12,
  },
  required: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.primary,
  },
  track: {
    height: 9,
    borderRadius: 7,
    overflow: "hidden",
    backgroundColor: colors.border,
  },
  fill: {
    height: 9,
    borderRadius: 7,
    backgroundColor: colors.primary,
  },
  warningBox: {
    backgroundColor: colors.paleAmber,
    borderRadius: 11,
    padding: 13,
    gap: 8,
  },
  warning: {
    fontSize: 13,
    lineHeight: 20,
    color: "#B91C1C",
  },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 13,
    gap: 9,
    borderRadius: 11,
    backgroundColor: colors.paleBlue,
  },
});
