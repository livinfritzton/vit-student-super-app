import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";

import {
  CourseMarks,
} from "../types/examination";

import {
  calculateCoursePerformance,
  getAssessmentPercentage,
  isPosted,
} from "../services/marksAnalytics";

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function Bar({
  value,
  color,
}: {
  value: number;
  color: string;
}) {
  return (
    <View style={styles.track}>
      <View
        style={[
          styles.fill,
          {
            width: `${clamp(value)}%`,
            backgroundColor: color,
          },
        ]}
      />
    </View>
  );
}

export function MarkPerformanceCharts({
  courses,
}: {
  courses: CourseMarks[];
}) {
  const [expanded, setExpanded] = useState(true);
  const [selectedId, setSelectedId] = useState("");

  const selectedCourse =
    courses.find(course => course.id === selectedId)
    ?? courses[0];

  const stats = selectedCourse
    ? calculateCoursePerformance(selectedCourse)
    : null;

  const breakdownValid =
    stats !== null &&
    !stats.invalidWeightage &&
    stats.uncalculatedCount === 0;

  const earned = stats?.weightedEarned ?? 0;

  const lost = Math.max(
    0,
    round((stats?.postedWeightage ?? 0) - earned)
  );

  const pending = Math.max(
    0,
    stats?.remainingWeightage ?? 0
  );

  const unconfigured = Math.max(
    0,
    round(100 - (stats?.totalWeightage ?? 0))
  );

  if (courses.length === 0) return null;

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
            name="bar-chart-2"
            size={23}
            color={colors.primary}
          />
        </View>

        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.title}>
            Performance analytics
          </Text>

          <Text style={styles.meta}>
            Visualize recorded assessment results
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
          <View style={styles.section}>
            <Text style={styles.heading}>
              Course-wise performance
            </Text>

            <Text style={styles.meta}>
              Percentage of posted assessment weightage earned.
              This is not the final course score.
            </Text>

            {courses.map(course => {
              const result =
                calculateCoursePerformance(course);

              const value =
                result.normalizedPercentage;

              return (
                <View
                  key={course.id}
                  style={styles.chartItem}
                >
                  <View style={styles.row}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={styles.label}>
                        {course.course_title}
                      </Text>

                      <Text style={styles.meta}>
                        {course.course_code} | {course.course_type}
                      </Text>
                    </View>

                    <Text style={styles.score}>
                      {value === null ? "-" : `${value}%`}
                    </Text>
                  </View>

                  {value === null ? (
                    <Text style={styles.meta}>
                      Insufficient or invalid posted marks
                    </Text>
                  ) : (
                    <Bar
                      value={value}
                      color={colors.primary}
                    />
                  )}
                </View>
              );
            })}
          </View>

          <View style={styles.section}>
            <Text style={styles.heading}>
              Detailed course analysis
            </Text>

            <View style={styles.chips}>
              {courses.map(course => (
                <Pressable
                  key={course.id}
                  onPress={() => setSelectedId(course.id)}
                  style={[
                    styles.chip,
                    selectedCourse?.id === course.id &&
                      styles.activeChip,
                  ]}
                >
                  <Text style={[
                    styles.chipText,
                    selectedCourse?.id === course.id &&
                      { color: "#FFFFFF" },
                  ]}>
                    {course.course_code} | {course.course_type}
                  </Text>
                </Pressable>
              ))}
            </View>

            {selectedCourse && (
              <>
                <Text style={styles.heading}>
                  {selectedCourse.course_title}
                </Text>

                <Text style={styles.meta}>
                  {selectedCourse.semester}
                </Text>

                <Text style={styles.label}>
                  Assessment comparison
                </Text>

                <View style={styles.legend}>
                  <View style={styles.legendItem}>
                    <View style={[
                      styles.dot,
                      { backgroundColor: colors.primary },
                    ]} />

                    <Text style={styles.meta}>
                      Your score
                    </Text>
                  </View>

                  <View style={styles.legendItem}>
                    <View style={[
                      styles.dot,
                      { backgroundColor: "#A5B4CB" },
                    ]} />

                    <Text style={styles.meta}>
                      Class average
                    </Text>
                  </View>
                </View>

                {selectedCourse.assessments.length === 0 && (
                  <Text style={styles.meta}>
                    Add assessments to view comparisons.
                  </Text>
                )}

                {selectedCourse.assessments.map(mark => {
                  const percentage =
                    getAssessmentPercentage(mark);

                  const average =
                    mark.class_average !== null &&
                    Number.isFinite(mark.class_average) &&
                    Number.isFinite(mark.max_mark) &&
                    mark.max_mark > 0 &&
                    mark.class_average >= 0 &&
                    mark.class_average <= mark.max_mark
                      ? round(
                          mark.class_average /
                          mark.max_mark * 100
                        )
                      : null;

                  const validScore =
                    percentage !== null &&
                    percentage >= 0 &&
                    percentage <= 100;

                  return (
                    <View
                      key={mark.id}
                      style={styles.comparison}
                    >
                      <View style={styles.row}>
                        <Text style={styles.label}>
                          {mark.mark_title}
                        </Text>

                        <Text style={styles.meta}>
                          {isPosted(mark) ? "Posted" : "Pending"}
                        </Text>
                      </View>

                      {validScore ? (
                        <>
                          <Text style={styles.score}>
                            Your score: {percentage}%
                          </Text>

                          <Bar
                            value={percentage}
                            color={colors.primary}
                          />
                        </>
                      ) : (
                        <Text style={styles.meta}>
                          Score unavailable
                        </Text>
                      )}

                      {average !== null ? (
                        <>
                          <Text style={styles.meta}>
                            Class average: {average}%
                          </Text>

                          <Bar
                            value={average}
                            color="#A5B4CB"
                          />
                        </>
                      ) : (
                        <Text style={styles.meta}>
                          Class average unavailable
                        </Text>
                      )}
                    </View>
                  );
                })}
              </>
            )}
          </View>

          {stats && (
            <View style={styles.section}>
              <Text style={styles.heading}>
                Weighted marks breakdown
              </Text>

              {!breakdownValid ? (
                <Text style={styles.warning}>
                  Review invalid assessment records
                  before viewing the breakdown.
                </Text>
              ) : (
                <>
                  <Text style={styles.largeScore}>
                    {earned} / 100
                  </Text>

                  <Text style={styles.meta}>
                    Weighted marks earned so far
                  </Text>

                  <View style={styles.stackedTrack}>
                    {[
                      {
                        value: earned,
                        color: colors.primary,
                      },
                      {
                        value: lost,
                        color: "#E6AD52",
                      },
                      {
                        value: pending,
                        color: "#A5B4CB",
                      },
                      {
                        value: unconfigured,
                        color: colors.border,
                      },
                    ].map((item, index) => (
                      <View
                        key={index}
                        style={{
                          height: 18,
                          width: `${clamp(item.value)}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    ))}
                  </View>

                  {[
                    {
                      label: "Weighted marks earned",
                      value: earned,
                      color: colors.primary,
                    },
                    {
                      label: "Marks lost in posted assessments",
                      value: lost,
                      color: "#E6AD52",
                    },
                    {
                      label: "Pending assessment weightage",
                      value: pending,
                      color: "#A5B4CB",
                    },
                    {
                      label: "Unconfigured weightage",
                      value: unconfigured,
                      color: colors.border,
                    },
                  ].map(item => (
                    <View
                      key={item.label}
                      style={styles.row}
                    >
                      <View style={[
                        styles.dot,
                        { backgroundColor: item.color },
                      ]} />

                      <Text style={[
                        styles.meta,
                        { flex: 1 },
                      ]}>
                        {item.label}
                      </Text>

                      <Text style={styles.label}>
                        {item.value}
                      </Text>
                    </View>
                  ))}

                  {unconfigured > 0 && (
                    <Text style={styles.meta}>
                      Some assessment weightage has not
                      been configured. Add the remaining
                      assessments for a complete breakdown.
                    </Text>
                  )}
                </>
              )}
            </View>
          )}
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
    gap: 16,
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
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  meta: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
  },
  score: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primary,
  },
  largeScore: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.primary,
  },
  section: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 16,
    gap: 14,
  },
  chartItem: {
    gap: 8,
    paddingVertical: 5,
  },
  track: {
    height: 11,
    backgroundColor: colors.paleBlue,
    borderRadius: 8,
    overflow: "hidden",
  },
  fill: {
    height: 11,
    borderRadius: 8,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    padding: 10,
    borderRadius: 9,
    backgroundColor: colors.paleBlue,
  },
  activeChip: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 15,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  dot: {
    width: 11,
    height: 11,
    borderRadius: 3,
  },
  comparison: {
    backgroundColor: colors.background,
    borderRadius: 11,
    padding: 13,
    gap: 9,
  },
  stackedTrack: {
    flexDirection: "row",
    height: 18,
    borderRadius: 9,
    overflow: "hidden",
    backgroundColor: colors.border,
  },
  warning: {
    color: "#B91C1C",
    fontSize: 12,
    lineHeight: 18,
  },
});
