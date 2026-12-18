import { AcademicRecords } from "../components/AcademicRecords";
import { exportMarksReport } from "../services/marksExport";
import { MarkTargetCalculator } from "../components/MarkTargetCalculator";
import { MarkPerformanceCharts } from "../components/MarkPerformanceCharts";
import { MarkAssessmentEditor } from "../components/MarkAssessmentEditor";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";
import { CourseMarks, AssessmentMark } from "../types/examination";
import { MarkCourseEditor } from "../components/MarkCourseEditor";

import {
  loadCourseMarks,
  saveCourseMarks,
  deleteCourseMarks,
  getSemesters,
} from "../services/examinationStorage";

import {
  calculateCoursePerformance,
  calculateSemesterPerformance,
  getWeightedMark,
  getClassAverageDifference,
  isPosted,
} from "../services/marksAnalytics";

function displayNumber(value: number | null): string {
  return value === null || !Number.isFinite(value)
    ? "-"
    : String(Number(value.toFixed(2)));
}

export function MarkViewScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const [courses, setCourses] = useState<CourseMarks[]>([]);
  const [semester, setSemester] = useState("All");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [exporting, setExporting] = useState(false);
  const exportRef = useRef(false);

  async function handleExportMarks() {
    if (
      exportRef.current ||
      busyRef.current ||
      semesterCourses.length === 0
    ) return;

    exportRef.current = true;
    setExporting(true);
    setError("");

    try {
      await exportMarksReport(
        semesterCourses,
        semester
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to export marks report."
      );
    } finally {
      exportRef.current = false;
      setExporting(false);
    }
  }
  const busyRef = useRef(false);

  const [editorOpen, setEditorOpen] = useState(false);

  const [assessmentEditor, setAssessmentEditor] = useState<{
    courseId: string;
    assessment: AssessmentMark | null;
  } | null>(null);

  const [deleteAssessment, setDeleteAssessment] = useState<{
    courseId: string;
    assessmentId: string;
  } | null>(null);

  const assessmentCourse = assessmentEditor
    ? courses.find(course => course.id === assessmentEditor.courseId)
    : undefined;

  function openAssessment(
    course: CourseMarks,
    assessment: AssessmentMark | null = null
  ) {
    if (busyRef.current) return;

    setError("");
    setDeleteId(null);
    setDeleteAssessment(null);

    setAssessmentEditor({
      courseId: course.id,
      assessment,
    });
  }

  async function saveAssessment(mark: AssessmentMark) {
    if (busyRef.current || !assessmentEditor) {
      throw new Error("Assessment editor unavailable.");
    }

    busyRef.current = true;
    setBusy(true);
    setError("");

    try {
      const records = await loadCourseMarks();

      const course = records.find(
        item => item.id === assessmentEditor.courseId
      );

      if (!course) {
        throw new Error("Course no longer exists.");
      }

      const editing = assessmentEditor.assessment !== null;

      if (
        editing &&
        !course.assessments.some(item => item.id === mark.id)
      ) {
        throw new Error("Assessment no longer exists.");
      }

      const others = course.assessments.filter(
        item => item.id !== mark.id
      );

      const duplicate = others.some(
        item =>
          item.mark_title.trim().toLowerCase() ===
          mark.mark_title.trim().toLowerCase()
      );

      if (duplicate) {
        throw new Error("Duplicate assessment title.");
      }

      const totalWeightage = others.reduce(
        (sum, item) => sum + item.weightage_percent,
        mark.weightage_percent
      );

      if (totalWeightage > 100.000001) {
        throw new Error("Total weightage exceeds 100%.");
      }

      const assessments = editing
        ? course.assessments.map(
            item => item.id === mark.id ? mark : item
          )
        : [...course.assessments, mark];

      const updated = await saveCourseMarks({
        ...course,
        assessments,
        updated_at: new Date().toISOString(),
      });

      setCourses(updated);
      setSemester(course.semester);
      setSearch("");

      setExpanded(old =>
        [...new Set([...old, course.id])]
      );

      setAssessmentEditor(null);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function removeAssessment(
    courseId: string,
    assessmentId: string
  ) {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    setError("");

    try {
      const records = await loadCourseMarks();

      const course = records.find(
        item => item.id === courseId
      );

      if (!course) {
        throw new Error("Course no longer exists.");
      }

      const updated = await saveCourseMarks({
        ...course,
        assessments: course.assessments.filter(
          item => item.id !== assessmentId
        ),
        updated_at: new Date().toISOString(),
      });

      setCourses(updated);
      setDeleteAssessment(null);
    } catch {
      setError("Unable to delete assessment.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  const [editingCourse, setEditingCourse] =
    useState<CourseMarks | null>(null);

  const [deleteId, setDeleteId] =
    useState<string | null>(null);

  async function refresh() {
    if (busyRef.current) return;

    busyRef.current = true;
    setLoading(true);
    setError("");
    setLoadFailed(false);

    try {
      setCourses(await loadCourseMarks());
    } catch {
      setLoadFailed(true);
      setError("Unable to load course marks.");
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const semesters = useMemo(
    () => getSemesters(courses),
    [courses]
  );

  const semesterCourses = useMemo(
    () => courses.filter(course =>
      semester === "All" || course.semester === semester
    ),
    [courses, semester]
  );

  const performance = useMemo(
    () => calculateSemesterPerformance(semesterCourses),
    [semesterCourses]
  );

  const visibleCourses = useMemo(() => {
    const term = search.trim().toLowerCase();

    return semesterCourses.filter(course =>
      `${course.course_code} ${course.course_title} ${course.faculty} ${course.slot}`
        .toLowerCase()
        .includes(term)
    );
  }, [semesterCourses, search]);

  function openNewCourse() {
    if (busyRef.current) return;

    setEditingCourse(null);
    setDeleteId(null);
    setError("");
    setEditorOpen(true);
  }

  function openEditCourse(course: CourseMarks) {
    if (busyRef.current) return;

    setEditingCourse(course);
    setDeleteId(null);
    setError("");
    setEditorOpen(true);
  }

  async function saveCourse(course: CourseMarks) {
    if (busyRef.current) {
      throw new Error("Another operation is in progress.");
    }

    busyRef.current = true;
    setBusy(true);

    try {
      const updated = await saveCourseMarks(course);

      setCourses(updated);
      setSemester(course.semester);
      setSearch("");

      setExpanded(old =>
        [...new Set([...old, course.id])]
      );

      setEditorOpen(false);
      setEditingCourse(null);
      setError("");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function removeCourse(id: string) {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    setError("");

    try {
      const updated = await deleteCourseMarks(id);

      setCourses(updated);
      setExpanded(old => old.filter(value => value !== id));
      setDeleteId(null);

      if (
        semester !== "All" &&
        !updated.some(item => item.semester === semester)
      ) {
        setSemester("All");
      }
    } catch {
      setError("Unable to delete course.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function toggleCourse(id: string) {
    setExpanded(old =>
      old.includes(id)
        ? old.filter(value => value !== id)
        : [...old, id]
    );
  }

  function detail(label: string, value: string) {
    return (
      <View style={styles.detail}>
        <Text style={styles.meta}>{label}</Text>
        <Text style={styles.value}>{value || "-"}</Text>
      </View>
    );
  }

  function renderAssessment(
    course: CourseMarks,
    mark: AssessmentMark
  ) {
    const posted = isPosted(mark);
    const weighted = getWeightedMark(mark);
    const difference = getClassAverageDifference(mark);

    return (
      <View key={mark.id} style={styles.assessment}>
        <View style={styles.row}>
          <Text style={styles.assessmentTitle}>
            {mark.mark_title}
          </Text>

          <Text style={{
            fontWeight: "700",
            fontSize: 12,
            color: posted ? colors.green : colors.amber,
          }}>
            {posted ? "Posted" : "Pending"}
          </Text>
        </View>

        <View style={styles.detailGrid}>
          {detail(
            "Scored mark",
            `${displayNumber(mark.scored_mark)} / ${mark.max_mark}`
          )}

          {detail("Weightage", `${mark.weightage_percent}%`)}

          {detail(
            "Weighted mark",
            `${displayNumber(weighted)} / ${mark.weightage_percent}`
          )}

          {detail(
            "Class average",
            displayNumber(mark.class_average)
          )}

          {detail(
            "Posted strength",
            displayNumber(mark.mark_posted_strength)
          )}

          {detail("VTOP status", mark.status)}
        </View>

        {difference !== null && (
          <View style={[
            styles.comparison,
            {
              backgroundColor: difference >= 0
                ? colors.paleGreen
                : colors.paleAmber,
            },
          ]}>
            <Feather
              name={
                difference > 0
                  ? "trending-up"
                  : difference < 0
                    ? "trending-down"
                    : "minus"
              }
              size={17}
              color={
                difference >= 0
                  ? colors.green
                  : colors.amber
              }
            />

            <Text style={styles.value}>
              {difference === 0
                ? "Equal to class average"
                : `${displayNumber(Math.abs(difference))} marks ${
                    difference > 0 ? "above" : "below"
                  } class average`}
            </Text>
          </View>
        )}

        {!!mark.remark && (
          <Text style={styles.meta}>
            Remark: {mark.remark}
          </Text>
        )}

        <View style={styles.row}>
          <Pressable
            disabled={busy}
            onPress={() => openAssessment(course, mark)}
            style={styles.actionButton}
          >
            <Feather
              name="edit-2"
              size={15}
              color={colors.primary}
            />
            <Text style={styles.link}>Edit marks</Text>
          </Pressable>

          <Pressable
            disabled={busy}
            onPress={() => {
              setDeleteId(null);
              setDeleteAssessment({
                courseId: course.id,
                assessmentId: mark.id,
              });
            }}
            style={styles.actionButton}
          >
            <Feather
              name="trash-2"
              size={15}
              color="#B91C1C"
            />
            <Text style={styles.warning}>Delete</Text>
          </Pressable>
        </View>

        {deleteAssessment?.courseId === course.id &&
          deleteAssessment?.assessmentId === mark.id && (
          <View style={styles.deleteConfirm}>
            <Text style={styles.warning}>
              Delete {mark.mark_title} and its recorded marks?
              This cannot be undone.
            </Text>

            <View style={styles.row}>
              <Pressable
                disabled={busy}
                onPress={() => setDeleteAssessment(null)}
              >
                <Text style={styles.link}>Cancel</Text>
              </Pressable>

              <Pressable
                disabled={busy}
                onPress={() => {
                  void removeAssessment(course.id, mark.id);
                }}
              >
                <Text style={styles.warning}>
                  {busy ? "Deleting..." : "Confirm deletion"}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    );
  }

  function renderCourse(course: CourseMarks) {
    const stats = calculateCoursePerformance(course);
    const isExpanded = expanded.includes(course.id);

    const progress = Math.max(
      0,
      Math.min(100, stats.normalizedPercentage ?? 0)
    );

    return (
      <View key={course.id} style={styles.card}>
        <Pressable
          onPress={() => toggleCourse(course.id)}
          accessibilityRole="button"
          accessibilityState={{ expanded: isExpanded }}
          style={styles.row}
        >
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.courseCode}>
              {course.course_code} | {course.course_type}
            </Text>

            <Text style={styles.courseTitle}>
              {course.course_title}
            </Text>

            <Text style={styles.meta}>
              {course.semester}
            </Text>
          </View>

          <Feather
            name={isExpanded ? "chevron-up" : "chevron-down"}
            size={22}
            color={colors.primary}
          />
        </Pressable>

        <View style={styles.row}>
          <Text style={styles.meta}>
            Weighted marks earned
          </Text>

          <Text style={styles.score}>
            {stats.weightedEarned} / {stats.postedWeightage}
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <View style={[
            styles.progressFill,
            { width: `${progress}%` },
          ]} />
        </View>

        <View style={styles.row}>
          <Text style={styles.meta}>
            {stats.postedCount} posted | {stats.pendingCount} pending
          </Text>

          <Text style={styles.score}>
            {stats.normalizedPercentage === null
              ? "-"
              : `${stats.normalizedPercentage}%`}
          </Text>
        </View>

        {stats.invalidWeightage && (
          <Text style={styles.warning}>
            Invalid assessment weightage.
          </Text>
        )}

        {stats.uncalculatedCount > 0 && (
          <Text style={styles.warning}>
            Some posted marks could not be calculated.
          </Text>
        )}

        {isExpanded && (
          <>
            <View style={styles.detailGrid}>
              {detail("Class number", course.class_number)}
              {detail("Faculty", course.faculty)}
              {detail("Slot", course.slot)}
              {detail("Course system", course.course_system)}
              {detail("Course mode", course.course_mode)}
              {detail("Course type", course.course_type)}
            </View>

            <View style={styles.summary}>
              {detail(
                "Configured weightage",
                `${stats.totalWeightage}%`
              )}

              {detail(
                "Unposted configured weightage",
                `${stats.remainingWeightage}%`
              )}

              {detail(
                "Maximum possible score",
                stats.projectedMaximum === null
                  ? "Incomplete or invalid structure"
                  : `${stats.projectedMaximum}/100`
              )}
            </View>

            <View style={styles.row}>
              <Pressable
                disabled={busy}
                onPress={() => openEditCourse(course)}
                style={styles.actionButton}
              >
                <Feather name="edit-2" size={16} color={colors.primary} />
                <Text style={styles.link}>Edit course</Text>
              </Pressable>

              <Pressable
                disabled={busy}
                onPress={() => setDeleteId(course.id)}
                style={styles.actionButton}
              >
                <Feather name="trash-2" size={16} color="#B91C1C" />
                <Text style={styles.warning}>Delete</Text>
              </Pressable>
            </View>

            {deleteId === course.id && (
              <View style={styles.deleteConfirm}>
                <Text style={styles.warning}>
                  Delete this course and all its assessments?
                  This cannot be undone.
                </Text>

                <View style={styles.row}>
                  <Pressable
                    disabled={busy}
                    onPress={() => setDeleteId(null)}
                  >
                    <Text style={styles.link}>Cancel</Text>
                  </Pressable>

                  <Pressable
                    disabled={busy}
                    onPress={() => { void removeCourse(course.id); }}
                  >
                    <Text style={styles.warning}>
                      {busy ? "Deleting..." : "Confirm deletion"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            <View style={styles.row}>
              <Text style={styles.heading}>
                Assessments ({course.assessments.length})
              </Text>

              <Pressable
                disabled={busy}
                onPress={() => openAssessment(course)}
                style={styles.actionButton}
              >
                <Feather
                  name="plus-circle"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.link}>Add</Text>
              </Pressable>
            </View>

            {course.assessments.length === 0 ? (
              <Text style={styles.meta}>
                No assessments recorded.
              </Text>
            ) : (
              course.assessments.map(mark => renderAssessment(course, mark))
            )}
          </>
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          disabled={busy}
          onPress={onBack}
          accessibilityLabel="Go back"
          style={styles.iconButton}
        >
          <Feather name="arrow-left" size={22} color={colors.primary} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Mark View</Text>
          <Text style={styles.meta}>Academic performance tracker</Text>
        </View>

        <Pressable
          disabled={loading || busy || editorOpen || assessmentEditor !== null}
          onPress={() => { void refresh(); }}
          accessibilityLabel="Refresh marks"
          style={styles.iconButton}
        >
          <Feather name="refresh-cw" size={20} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AcademicRecords module="marks" />
        <View style={styles.notice}>
          <Feather name="info" size={19} color={colors.primary} />

          <Text style={styles.noticeText}>
            Personal academic reference. Records are stored locally.
            Verify official marks in VTOP.
          </Text>
        </View>

        {!!error && (
          <Text style={styles.warning}>{error}</Text>
        )}

        {assessmentEditor && assessmentCourse ? (
          <MarkAssessmentEditor
            key={
              assessmentEditor.courseId + ":" +
              (assessmentEditor.assessment?.id ?? "new")
            }
            course={assessmentCourse}
            assessment={assessmentEditor.assessment}
            onSave={saveAssessment}
            onCancel={() => setAssessmentEditor(null)}
          />
        ) : editorOpen ? (
          <MarkCourseEditor
            key={editingCourse?.id ?? "new"}
            course={editingCourse}
            defaultSemester={semester === "All" ? "" : semester}
            existingCourses={courses}
            onSave={saveCourse}
            onCancel={() => {
              setEditorOpen(false);
              setEditingCourse(null);
            }}
          />
        ) : loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : loadFailed ? (
          <Pressable onPress={() => { void refresh(); }}>
            <Text style={styles.link}>Retry loading records</Text>
          </Pressable>
        ) : (
          <>
            <Text style={styles.heading}>Select semester</Text>

            <View style={styles.chips}>
              {["All", ...semesters].map(item => (
                <Pressable
                  key={item}
                  disabled={busy}
                  onPress={() => setSemester(item)}
                  style={[
                    styles.chip,
                    semester === item && styles.activeChip,
                  ]}
                >
                  <Text style={[
                    styles.chipText,
                    semester === item && { color: "#FFFFFF" },
                  ]}>
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.hero}>
              <Text style={styles.heroLabel}>
                POSTED ASSESSMENT PERFORMANCE
              </Text>

              <Text style={styles.heroScore}>
                {performance.normalizedPercentage === null
                  ? "-"
                  : `${performance.normalizedPercentage}%`}
              </Text>

              <Text style={styles.heroLabel}>
                Weighted performance in recorded assessments.
                Not an official grade or CGPA.
              </Text>

              <View style={styles.heroStats}>
                {[
                  ["Components", performance.courseCount],
                  ["Posted", performance.postedCount],
                  ["Pending", performance.pendingCount],
                ].map(([label, value]) => (
                  <View key={label} style={{ flex: 1, gap: 5 }}>
                    <Text style={styles.heroValue}>{value}</Text>
                    <Text style={styles.heroLabel}>{label}</Text>
                  </View>
                ))}
              </View>

              {performance.excludedCourseCount > 0 && (
                <Text style={styles.heroLabel}>
                  {performance.excludedCourseCount} components
                  excluded due to invalid records.
                </Text>
              )}
            </View>

            <MarkPerformanceCharts courses={semesterCourses} />

            <MarkTargetCalculator courses={semesterCourses} />

            <Pressable
              disabled={busy || exporting || semesterCourses.length === 0}
              onPress={() => { void handleExportMarks(); }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                padding: 16,
                gap: 12,
                opacity: busy || exporting || semesterCourses.length === 0
                  ? 0.5 : 1,
              }}
            >
              {exporting ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Feather
                  name="download"
                  size={22}
                  color={colors.primary}
                />
              )}

              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{
                  fontSize: 15,
                  fontWeight: "800",
                  color: colors.primary,
                }}>
                  {exporting
                    ? "Preparing report..."
                    : "Export marks report"}
                </Text>

                <Text style={styles.meta}>
                  Download or share academic performance
                </Text>
              </View>

              <Feather
                name="chevron-right"
                size={18}
                color={colors.primary}
              />
            </Pressable>

            <Pressable
              disabled={busy}
              onPress={openNewCourse}
              style={styles.addButton}
            >
              <Feather name="plus-circle" size={20} color="#FFFFFF" />
              <Text style={styles.addButtonText}>
                Add course component
              </Text>
            </Pressable>

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search course, faculty or slot..."
              placeholderTextColor={colors.muted}
              style={styles.input}
            />

            <View style={styles.row}>
              <Text style={styles.heading}>
                Course components ({visibleCourses.length})
              </Text>

              {visibleCourses.length > 0 && (
                <Pressable
                  onPress={() => setExpanded(
                    visibleCourses.every(
                      course => expanded.includes(course.id)
                    )
                      ? []
                      : visibleCourses.map(course => course.id)
                  )}
                >
                  <Text style={styles.link}>
                    {visibleCourses.every(
                      course => expanded.includes(course.id)
                    )
                      ? "Collapse all"
                      : "Expand all"}
                  </Text>
                </Pressable>
              )}
            </View>

            {visibleCourses.length === 0 ? (
              <View style={styles.empty}>
                <Feather name="clipboard" size={42} color={colors.muted} />

                <Text style={styles.heading}>
                  No course records found
                </Text>

                <Text style={[
                  styles.meta,
                  { textAlign: "center" },
                ]}>
                  Add your first course component using
                  the button above, or change your search.
                </Text>
              </View>
            ) : (
              visibleCourses.map(renderCourse)
            )}
          </>
        )}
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
    fontSize: 22,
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
    padding: 13,
    gap: 10,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: colors.primary,
  },
  hero: {
    backgroundColor: colors.primary,
    padding: 22,
    borderRadius: 20,
    gap: 12,
  },
  heroLabel: {
    fontSize: 12,
    lineHeight: 18,
    color: "#DCEAFF",
  },
  heroScore: {
    fontSize: 40,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  heroStats: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderColor: "#527DBD",
    paddingTop: 15,
    gap: 10,
  },
  heroValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  heading: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.text,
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.paleBlue,
    borderRadius: 9,
  },
  activeChip: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  courseCode: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
  },
  courseTitle: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: "800",
    color: colors.text,
  },
  score: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.primary,
  },
  progressTrack: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: 8,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  detail: {
    width: "46%",
    gap: 4,
  },
  meta: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
  },
  value: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },
  summary: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 12,
    gap: 12,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
  },
  assessment: {
    padding: 13,
    gap: 12,
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  assessmentTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
  },
  comparison: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 9,
    gap: 8,
  },
  warning: {
    color: "#B91C1C",
    fontSize: 12,
    lineHeight: 18,
  },
  link: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "700",
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    color: colors.text,
  },
  empty: {
    padding: 30,
    alignItems: "center",
    gap: 12,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    padding: 11,
    borderRadius: 9,
    backgroundColor: colors.paleBlue,
  },
  deleteConfirm: {
    padding: 13,
    borderRadius: 10,
    backgroundColor: "#FEE2E2",
    gap: 12,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    padding: 15,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});

