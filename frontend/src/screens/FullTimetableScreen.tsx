import { AcademicRecords } from "../components/AcademicRecords";
import { downloadTimetable, printTimetable } from "../services/timetableExport";
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";
import {
  DAYS,
  THEORY_GRID,
  LAB_GRID,
  THEORY_TIMES,
  LAB_TIMES,
  TimetableCourse,
  TimetableSession,
  generateTimetable,
  mergeLabSessions,
  formatTime,
} from "../data/ffcsSlots";

type Mode = "Auto" | "Vertical" | "Modern Grid" | "Classic Grid";

const PERIOD_WIDTH = 118;
const DAY_WIDTH = 72;
const ROW_HEIGHT = 78;

export function FullTimetableScreen({
  courses,
  onBack,
}: {
  courses: TimetableCourse[];
  onBack: () => void;
}) {
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState<Mode>("Auto");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  async function handleExport(action: "download" | "print") {
    if (exporting) return;

    setExporting(true);
    setExportError("");

    try {
      if (action === "download") {
        await downloadTimetable(courses);
      } else {
        await printTimetable(courses);
      }
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "Unable to export timetable."
      );
    } finally {
      setExporting(false);
    }
  }

  const actualMode =
    mode === "Auto"
      ? width < 700 ? "Vertical" : "Modern Grid"
      : mode;

  const sessions = useMemo(
    () => generateTimetable(courses),
    [courses]
  );

  const merged = useMemo(
    () => mergeLabSessions(sessions),
    [sessions]
  );

  function renderGridRow(
    dayIndex: number,
    type: "Theory" | "Lab"
  ) {
    const slots =
      type === "Theory"
        ? THEORY_GRID[dayIndex]
        : LAB_GRID[dayIndex];

    const times =
      type === "Theory" ? THEORY_TIMES : LAB_TIMES;

    const daySessions = sessions.filter(
      s => s.day === DAYS[dayIndex] && s.type === type
    );

    const cells: React.ReactNode[] = [];

    for (let i = 0; i < 12; i++) {
      const slot = slots[i];

      const matches = daySessions.filter(
        s => s.slot === slot
      );

      const session = matches[0];

      let span = 1;

      if (
        session &&
        matches.length === 1 &&
        type === "Lab" &&
        actualMode === "Modern Grid"
      ) {
        while (i + span < 12) {
          const nextMatches = daySessions.filter(
            s => s.slot === slots[i + span]
          );

          const next = nextMatches[0];

          if (
            nextMatches.length !== 1 ||
            !next ||
            next.course.id !== session.course.id ||
            next.course.room !== session.course.room ||
            times[i + span - 1][1] !== times[i + span][0]
          ) {
            break;
          }

          span++;
        }
      }

      const slotLabel = slots
        .slice(i, i + span)
        .filter(Boolean)
        .join(" + ");

      cells.push(
        <View
          key={`${type}-${i}`}
          style={[
            styles.cell,
            { width: PERIOD_WIDTH * span },
          ]}
        >
          {session ? (
            <View
              style={[
                styles.classCard,
                {
                  borderColor: session.course.color,
                  backgroundColor: session.course.color + "15",
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.classCode,
                  { color: session.course.color },
                ]}
              >
                {session.course.code || session.course.name}
                {type === "Lab" ? " (L)" : " (T)"}
              </Text>

              <Text style={styles.slotText}>
                {slotLabel}
              </Text>

              <Text numberOfLines={1} style={styles.venue}>
                {session.course.room || "Venue not set"}
              </Text>

              {matches.length > 1 && (
                <Text style={styles.warning}>
                  {matches.length} overlapping courses
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.emptyCell}>
              <Text style={styles.emptySlot}>
                {slot || "-"}
              </Text>
            </View>
          )}
        </View>
      );

      i += span - 1;
    }

    return (
      <View style={styles.gridRow}>
        {cells}
      </View>
    );
  }

  function renderVerticalCard(session: TimetableSession) {
    return (
      <View
        key={`${session.course.id}-${session.day}-${session.slot}`}
        style={[
          styles.verticalCard,
          { borderLeftColor: session.course.color },
        ]}
      >
        <Text style={styles.courseTitle}>
          {session.course.name}
        </Text>

        <Text style={styles.muted}>
          {formatTime(session.start)} - {formatTime(session.end)}
        </Text>

        <Text style={styles.detail}>
          {session.slot} | {session.type}
        </Text>

        <Text style={styles.detail}>
          {session.course.room || "Venue not set"}
        </Text>

        {!!session.course.faculty && (
          <Text style={styles.muted}>
            {session.course.faculty}
          </Text>
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Feather
            name="calendar"
            size={23}
            color={colors.primary}
          />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            Full Weekly Timetable
          </Text>
          <Text style={styles.muted}>
            FFCS slots, timings and classroom venues
          </Text>
        </View>

        <Pressable
          accessibilityLabel="Close full timetable"
          style={styles.close}
          onPress={onBack}
        >
          <Feather name="x" size={21} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <AcademicRecords module="timetable" />
        <View style={{
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
        }}>
          <View style={{ flex: 1, minWidth: 130 }}>
            <Text style={styles.heading}>Class Schedule</Text>
          </View>

          <Pressable
            disabled={exporting || courses.length === 0}
            onPress={() => handleExport("download")}
            style={{
              backgroundColor: colors.green,
              borderRadius: 9,
              padding: 11,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              opacity: exporting || !courses.length ? 0.5 : 1,
            }}
          >
            <Feather name="download" size={16} color="#FFFFFF" />
            <Text style={{
              color: "#FFFFFF",
              fontSize: 12,
              fontWeight: "700",
            }}>
              PDF
            </Text>
          </Pressable>

          <Pressable
            disabled={exporting || courses.length === 0}
            onPress={() => handleExport("print")}
            style={{
              backgroundColor: colors.primary,
              borderRadius: 9,
              padding: 11,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              opacity: exporting || !courses.length ? 0.5 : 1,
            }}
          >
            <Feather name="printer" size={16} color="#FFFFFF" />
            <Text style={{
              color: "#FFFFFF",
              fontSize: 12,
              fontWeight: "700",
            }}>
              Print
            </Text>
          </Pressable>
        </View>

        {exporting && (
          <Text style={styles.muted}>
            Preparing timetable...
          </Text>
        )}

        {!!exportError && (
          <Text style={{
            color: "#DC2626",
            fontSize: 12,
            padding: 10,
            backgroundColor: "#FEE2E2",
            borderRadius: 8,
          }}>
            {exportError}
          </Text>
        )}

        <Text style={styles.muted}>
          {mode === "Auto"
            ? `Auto - showing ${actualMode}`
            : actualMode}
        </Text>

        <View style={styles.modes}>
          {(["Auto", "Vertical", "Modern Grid", "Classic Grid"] as Mode[])
            .map(item => (
              <Pressable
                key={item}
                onPress={() => setMode(item)}
                style={[
                  styles.mode,
                  mode === item && styles.activeMode,
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    mode === item && styles.activeModeText,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
        </View>

        {actualMode === "Vertical" ? (
          DAYS.map(day => {
            const daily = merged.filter(s => s.day === day);

            return (
              <View key={day} style={styles.daySection}>
                <Text style={styles.heading}>{day}</Text>

                {daily.length
                  ? daily.map(renderVerticalCard)
                  : <Text style={styles.muted}>No classes</Text>}
              </View>
            );
          })
        ) : (
          <View style={styles.gridContainer}>
            <View style={styles.legend}>
              <Text style={styles.muted}>Theory (Top)</Text>
              <Text style={styles.muted}>Lab (Bottom)</Text>
            </View>

            <ScrollView horizontal nestedScrollEnabled>
              <View>
                <View style={styles.gridRow}>
                  <View style={styles.dayHeader}>
                    <Text style={styles.label}>DAY</Text>
                  </View>

                  {THEORY_TIMES.map((time, i) => (
                    <View
                      key={i}
                      style={styles.periodHeader}
                    >
                      <Text style={styles.periodTitle}>
                        P{i + 1}
                      </Text>
                      <Text style={styles.timing}>
                        T: {time.join(" - ")}
                      </Text>
                      <Text style={styles.timing}>
                        L: {LAB_TIMES[i].join(" - ")}
                      </Text>
                    </View>
                  ))}
                </View>

                {DAYS.map((day, index) => (
                  <View key={day} style={styles.gridRow}>
                    <View style={styles.dayLabel}>
                      <Text style={styles.label}>
                        {day.slice(0, 3).toUpperCase()}
                      </Text>
                    </View>

                    <View>
                      {renderGridRow(index, "Theory")}
                      {renderGridRow(index, "Lab")}
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        <View style={styles.reference}>
          <View style={{
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
        }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>Course Reference</Text>
          </View>

          <View style={{
            backgroundColor: colors.paleBlue,
            paddingHorizontal: 13,
            paddingVertical: 9,
            borderRadius: 9,
          }}>
            <Text style={{
              color: colors.primary,
              fontWeight: "800",
              fontSize: 13,
            }}>
              {Number(courses.reduce(
                (total, course) => total + (course.credits ?? 0),
                0
              ).toFixed(2))} Credits
            </Text>
          </View>
        </View>

        {courses.some(course => course.credits == null) && (
          <Text style={styles.muted}>
            {courses.filter(course => course.credits == null).length}
            {" component(s) have unspecified credits. Total is incomplete."}
          </Text>
        )}

          <Text style={styles.muted}>
            {new Set(courses.map(c => c.groupId ?? c.id)).size}
            {" courses | "}
            {courses.length} registered components
          </Text>

          <ScrollView horizontal nestedScrollEnabled>
            <View>
              <View style={styles.tableHeader}>
                {[
                  ["Course", 230],
                  ["Type", 100],
                  ["Faculty", 190],
                  ["Slots", 150],
                  ["Venue", 110],
                ].map(([label, columnWidth]) => (
                  <Text
                    key={String(label)}
                    style={[
                      styles.tableLabel,
                      { width: Number(columnWidth) },
                    ]}
                  >
                    {label}
                  </Text>
                ))}
              </View>

              {courses.map(course => (
                <View key={course.id} style={styles.tableRow}>
                  <View style={{ width: 230, paddingRight: 12 }}>
                    <Text
                      style={[
                        styles.classCode,
                        { color: course.color },
                      ]}
                    >
                      {course.code || course.name}
                    </Text>
                    <Text style={styles.muted}>
                      {course.name}
                    </Text>
                  </View>

                  <Text style={[styles.detail, { width: 100 }]}>
                    {course.type}
                  </Text>

                  <Text style={[styles.detail, { width: 190 }]}>
                    {course.faculty || "-"}
                  </Text>

                  <Text style={[styles.detail, { width: 150 }]}>
                    {course.slots.join(" + ")}
                  </Text>

                  <Text style={[styles.detail, { width: 110 }]}>
                    {course.room || "-"}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>

          {courses.length === 0 && (
            <Text style={styles.muted}>
              No courses registered yet.
            </Text>
          )}
        </View>

        <Text style={styles.muted}>
          Monday-Friday FFCS schedule. Verify against your
          official semester timetable.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    gap: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  headerIcon: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
  },
  close: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: 19,
    fontWeight: "800",
    color: colors.text,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
    width: "100%",
    maxWidth: 1600,
    alignSelf: "center",
  },
  heading: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.text,
  },
  muted: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 18,
  },
  detail: {
    fontSize: 12,
    color: colors.text,
    paddingRight: 8,
  },
  modes: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  mode: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  activeMode: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modeText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.muted,
  },
  activeModeText: {
    color: "#FFFFFF",
  },
  gridContainer: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    overflow: "hidden",
  },
  legend: {
    flexDirection: "row",
    justifyContent: "flex-end",
    padding: 12,
    gap: 16,
  },
  gridRow: {
    flexDirection: "row",
  },
  dayHeader: {
    width: DAY_WIDTH,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.paleBlue,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  periodHeader: {
    width: PERIOD_WIDTH,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.paleBlue,
    borderWidth: 0.5,
    borderColor: colors.border,
    gap: 4,
  },
  periodTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primary,
  },
  timing: {
    fontSize: 10,
    color: colors.muted,
  },
  dayLabel: {
    width: DAY_WIDTH,
    height: ROW_HEIGHT * 2,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  label: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.text,
  },
  cell: {
    height: ROW_HEIGHT,
    padding: 4,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  classCard: {
    flex: 1,
    padding: 6,
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: "center",
    gap: 3,
  },
  classCode: {
    fontSize: 11,
    fontWeight: "800",
  },
  slotText: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.text,
  },
  venue: {
    fontSize: 10,
    color: colors.muted,
  },
  emptyCell: {
    flex: 1,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.border,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  emptySlot: {
    fontSize: 11,
    color: colors.muted,
  },
  warning: {
    fontSize: 9,
    color: "#DC2626",
  },
  daySection: {
    gap: 9,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  verticalCard: {
    padding: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderLeftWidth: 5,
    borderColor: colors.border,
    gap: 5,
  },
  courseTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  reference: {
    backgroundColor: colors.surface,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  tableHeader: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  tableLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.muted,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
});

