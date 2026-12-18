import { AcademicRecords } from "../components/AcademicRecords";
import { RecordedCGPAPredictor } from "../components/RecordedCGPAPredictor";
import { GradeEditor } from "../components/GradeEditor";
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  StyleSheet,
} from "react-native";

import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";

import {
  GradeRecord,
  GRADES,
  GRADE_POINTS,
} from "../types/grades";

import {
  loadGradeRecords,
  saveGradeRecord,
  deleteGradeRecord,
} from "../services/gradeStorage";

import {
  calculateGradeSummary,
  calculateSemesterGrades,
  getGradeDistribution,
  getRepeatedCourseCodes,
} from "../services/gradeAnalytics";

function formatGPA(value: number | null): string {
  return value === null ? "-" : value.toFixed(2);
}

function gradeColor(grade: string): string {
  if (grade === "S") return colors.green;
  if (grade === "F") return "#B91C1C";
  if (grade === "D" || grade === "E") {
    return colors.amber;
  }
  return colors.primary;
}

function gradeBackground(grade: string): string {
  if (grade === "S") return colors.paleGreen;
  if (grade === "F") return "#FEE2E2";
  if (grade === "D" || grade === "E") {
    return colors.paleAmber;
  }
  return colors.paleBlue;
}

export function GradeViewScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const [records, setRecords] =
    useState<GradeRecord[]>([]);

  const [semester, setSemester] =
    useState("All");

  const [search, setSearch] =
    useState("");

  const [expanded, setExpanded] =
    useState<string[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [loadFailed, setLoadFailed] =
    useState(false);

  const busyRef = useRef(false);

  const [busy, setBusy] = useState(false);

  const [editorOpen, setEditorOpen] =
    useState(false);

  const [editingRecord, setEditingRecord] =
    useState<GradeRecord | null>(null);

  const [deleteId, setDeleteId] =
    useState<string | null>(null);

  function openNewGrade() {
    if (busyRef.current) return;

    setEditingRecord(null);
    setDeleteId(null);
    setError("");
    setEditorOpen(true);
  }

  function openEditGrade(record: GradeRecord) {
    if (busyRef.current) return;

    setEditingRecord(record);
    setDeleteId(null);
    setError("");
    setEditorOpen(true);
  }

  async function saveGrade(record: GradeRecord) {
    if (busyRef.current) {
      throw new Error(
        "Another operation is in progress."
      );
    }

    busyRef.current = true;
    setBusy(true);

    try {
      const updated = await saveGradeRecord(record);

      setRecords(updated);
      setSemester(record.semester);
      setSearch("");

      setExpanded(previous =>
        Array.from(
          new Set([...previous, record.id])
        )
      );

      setEditorOpen(false);
      setEditingRecord(null);
      setError("");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function removeGrade(id: string) {
    if (busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    setError("");

    try {
      const updated = await deleteGradeRecord(id);

      setRecords(updated);

      setExpanded(previous =>
        previous.filter(item => item !== id)
      );

      setSemester(current =>
        current === "All" ||
        updated.some(
          item => item.semester === current
        )
          ? current
          : "All"
      );

      setDeleteId(null);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete grade."
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function refresh() {
    if (busyRef.current) return;

    busyRef.current = true;
    setLoading(true);
    setError("");
    setLoadFailed(false);

    try {
      const data = await loadGradeRecords();

      setRecords(data);

      setSemester(current =>
        current === "All" ||
        data.some(item => item.semester === current)
          ? current
          : "All"
      );
    } catch (err) {
      setLoadFailed(true);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load grade records."
      );
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const semesters = useMemo(
    () => Array.from(
      new Set(records.map(item => item.semester))
    ),
    [records]
  );

  const cumulative = useMemo(
    () => calculateGradeSummary(records),
    [records]
  );

  const semesterRecords = useMemo(
    () => semester === "All"
      ? records
      : records.filter(
          item => item.semester === semester
        ),
    [records, semester]
  );

  const selectedSummary = useMemo(
    () => calculateGradeSummary(semesterRecords),
    [semesterRecords]
  );

  const semesterSummaries = useMemo(
    () => calculateSemesterGrades(semesterRecords),
    [semesterRecords]
  );

  const distribution = useMemo(
    () => getGradeDistribution(semesterRecords),
    [semesterRecords]
  );

  const repeatedCourses = useMemo(
    () => getRepeatedCourseCodes(records),
    [records]
  );

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return semesterRecords;

    return semesterRecords.filter(item =>
      [
        item.course_code,
        item.course_title,
        item.course_type,
        item.faculty,
        item.grade,
      ].some(value =>
        String(value ?? "")
          .toLowerCase()
          .includes(query)
      )
    );
  }, [semesterRecords, search]);

  function toggleRecord(id: string) {
    setExpanded(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    );
  }

  function detail(label: string, value: string) {
    return (
      <View style={styles.detail}>
        <Text style={styles.meta}>{label}</Text>
        <Text style={styles.detailValue}>
          {value || "-"}
        </Text>
      </View>
    );
  }

  function renderRecord(record: GradeRecord) {
    const open = expanded.includes(record.id);

    return (
      <View
        key={record.id}
        style={styles.course}
      >
        <Pressable
          onPress={() => toggleRecord(record.id)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          style={styles.row}
        >
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={styles.courseCode}>
              {record.course_code}
            </Text>

            <Text style={styles.courseTitle}>
              {record.course_title}
            </Text>

            <Text style={styles.meta}>
              {record.credits} credits
              {" | "}
              {record.course_type || "Course"}
            </Text>
          </View>

          <View style={[
            styles.gradeBadge,
            {
              backgroundColor:
                gradeBackground(record.grade),
            },
          ]}>
            <Text style={[
              styles.gradeText,
              { color: gradeColor(record.grade) },
            ]}>
              {record.grade}
            </Text>
          </View>

          <Feather
            name={open
              ? "chevron-up"
              : "chevron-down"}
            size={17}
            color={colors.muted}
          />
        </Pressable>

        {open && (
          <View style={styles.detailGrid}>
            {detail(
              "Grade points",
              String(GRADE_POINTS[record.grade])
            )}

            {detail(
              "Weighted grade points",
              String(Number(
                (
                  record.credits *
                  GRADE_POINTS[record.grade]
                ).toFixed(2)
              ))
            )}

            {detail(
              "Result",
              record.grade === "F"
                ? "Failed"
                : "Passed"
            )}

            {detail(
              "Credits earned",
              String(
                record.grade === "F"
                  ? 0
                  : record.credits
              )
            )}

            {detail("Faculty", record.faculty)}

            {detail(
              "Published date",
              record.published_date ?? "-"
            )}

            {detail("Remark", record.remark)}

            <View style={{
              width: "100%",
              flexDirection: "row",
              gap: 12,
            }}>
              <Pressable
                disabled={busy}
                onPress={() => openEditGrade(record)}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 10,
                  backgroundColor: colors.paleBlue,
                  alignItems: "center",
                }}
              >
                <Text style={{
                  color: colors.primary,
                  fontWeight: "700",
                }}>
                  Edit grade
                </Text>
              </Pressable>

              <Pressable
                disabled={busy}
                onPress={() => setDeleteId(record.id)}
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 10,
                  backgroundColor: "#FEE2E2",
                  alignItems: "center",
                }}
              >
                <Text style={{
                  color: "#B91C1C",
                  fontWeight: "700",
                }}>
                  Delete
                </Text>
              </Pressable>
            </View>

            {deleteId === record.id && (
              <View style={{
                width: "100%",
                backgroundColor: "#FEE2E2",
                padding: 12,
                borderRadius: 10,
                gap: 12,
              }}>
                <Text style={styles.warning}>
                  Delete the grade for
                  {" "}{record.course_code}?
                  This removes the local record
                  and recalculates GPA.
                </Text>

                <View style={styles.row}>
                  <Pressable
                    disabled={busy}
                    onPress={() => setDeleteId(null)}
                    style={{
                      flex: 1,
                      padding: 10,
                      alignItems: "center",
                    }}
                  >
                    <Text style={styles.meta}>
                      Cancel
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={busy}
                    onPress={() => {
                      void removeGrade(record.id);
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: "#B91C1C",
                      padding: 12,
                      borderRadius: 9,
                      alignItems: "center",
                    }}
                  >
                    <Text style={styles.buttonText}>
                      Confirm delete
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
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
          style={styles.iconButton}
          accessibilityLabel="Back to Examination"
        >
          <Feather
            name="arrow-left"
            size={23}
            color={colors.primary}
          />
        </Pressable>

        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.title}>
            Grade View
          </Text>

          <Text style={styles.meta}>
            Academic performance
          </Text>
        </View>

        <Pressable
          disabled={loading || busy || editorOpen}
          onPress={() => { void refresh(); }}
          style={styles.iconButton}
          accessibilityLabel="Refresh grade records"
        >
          <Feather
            name="refresh-cw"
            size={21}
            color={colors.primary}
          />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AcademicRecords module="grades" />
        <View style={styles.notice}>
          <Feather
            name="info"
            size={20}
            color={colors.primary}
          />

          <Text style={styles.noticeText}>
            Personal academic records stored locally.
            GPA is calculated from recorded grades only.
            Verify official results through VTOP.
          </Text>
        </View>

        {!!error && (
          <Text style={styles.warning}>
            {error}
          </Text>
        )}

        {editorOpen ? (
          <GradeEditor
            key={editingRecord?.id ?? "new"}
            record={editingRecord}
            defaultSemester={
              semester === "All" ? "" : semester
            }
            existingRecords={records}
            onSave={saveGrade}
            onCancel={() => {
              if (busyRef.current) return;

              setEditorOpen(false);
              setEditingRecord(null);
            }}
          />
        ) : loading ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
        ) : loadFailed ? (
          <View style={styles.card}>
            <Text style={styles.heading}>
              Unable to load grades
            </Text>

            <Text style={styles.meta}>
              Existing records have not been overwritten.
            </Text>

            <Pressable
              onPress={() => { void refresh(); }}
              style={styles.primaryButton}
            >
              <Text style={styles.buttonText}>
                Retry
              </Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>
                RECORDED CGPA
              </Text>

              <Text style={styles.heroScore}>
                {formatGPA(cumulative.gpa)}
              </Text>

              <Text style={styles.heroLabel}>
                Based on {records.length} recorded courses
              </Text>

              <View style={styles.heroStats}>
                {[
                  [
                    "Attempted credits",
                    cumulative.attemptedCredits,
                  ],
                  [
                    "Earned credits",
                    cumulative.earnedCredits,
                  ],
                  [
                    "Semesters",
                    semesters.length,
                  ],
                ].map(([label, value]) => (
                  <View
                    key={label}
                    style={{ flex: 1, gap: 6 }}
                  >
                    <Text style={styles.heroValue}>
                      {value}
                    </Text>

                    <Text style={styles.heroLabel}>
                      {label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <RecordedCGPAPredictor
              key={JSON.stringify(
                records.map(item => [
                  item.id,
                  item.updated_at,
                  item.credits,
                  item.grade,
                  item.semester,
                  item.course_code,
                ])
              )}
            />

            {repeatedCourses.length > 0 && (
              <View style={styles.warningBox}>
                <Text style={styles.warning}>
                  Repeated courses detected:
                  {" "}
                  {repeatedCourses.join(", ")}.
                  GPA currently includes all recorded
                  attempts. Official replacement rules
                  may produce a different CGPA.
                </Text>
              </View>
            )}

            <Pressable
              disabled={busy}
              onPress={openNewGrade}
              style={styles.primaryButton}
            >
              <View style={styles.row}>
                <Feather
                  name="plus-circle"
                  size={20}
                  color="#FFFFFF"
                />

                <Text style={styles.buttonText}>
                  Add course grade
                </Text>
              </View>
            </Pressable>

            {records.length === 0 ? (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Feather
                    name="award"
                    size={35}
                    color={colors.primary}
                  />
                </View>

                <Text style={styles.heading}>
                  No grades recorded yet
                </Text>

                <Text style={[
                  styles.meta,
                  { textAlign: "center" },
                ]}>
                  Once your semester results are published,
                  record your course grades to calculate
                  SGPA and track academic performance.
                </Text>

                <Text style={styles.meta}>
                  Use Add course grade when your
                  official results are available.
                </Text>
              </View>
            ) : (
              <>
                <Text style={styles.heading}>
                  Select semester
                </Text>

                <View style={styles.chips}>
                  {["All", ...semesters].map(item => (
                    <Pressable
                      key={item}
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
                          { color: "#FFFFFF" },
                      ]}>
                        {item === "All"
                          ? "All semesters"
                          : item}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.card}>
                  <Text style={styles.heading}>
                    {semester === "All"
                      ? "Academic overview"
                      : semester}
                  </Text>

                  <View style={styles.detailGrid}>
                    {detail(
                      semester === "All"
                        ? "Recorded CGPA"
                        : "Recorded SGPA",
                      formatGPA(selectedSummary.gpa)
                    )}

                    {detail(
                      "Grade points",
                      String(
                        selectedSummary.totalGradePoints
                      )
                    )}

                    {detail(
                      "Passed courses",
                      String(selectedSummary.passedCount)
                    )}

                    {detail(
                      "Failed courses",
                      String(selectedSummary.failedCount)
                    )}

                    {detail(
                      "Earned credits",
                      String(selectedSummary.earnedCredits)
                    )}

                    {detail(
                      "Failed credits",
                      String(selectedSummary.failedCredits)
                    )}
                  </View>
                </View>

                <View style={styles.card}>
                  <Text style={styles.heading}>
                    Grade distribution
                  </Text>

                  {GRADES.map(grade => (
                    <View
                      key={grade}
                      style={styles.row}
                    >
                      <Text style={[
                        styles.distributionLabel,
                        { color: gradeColor(grade) },
                      ]}>
                        {grade}
                      </Text>

                      <View style={styles.track}>
                        <View style={{
                          height: 12,
                          borderRadius: 6,
                          backgroundColor:
                            gradeColor(grade),
                          width: `${
                            distribution[grade] /
                            Math.max(
                              1,
                              semesterRecords.length
                            ) * 100
                          }%`,
                        }} />
                      </View>

                      <Text style={styles.count}>
                        {distribution[grade]}
                      </Text>
                    </View>
                  ))}
                </View>

                <Text style={styles.heading}>
                  Course grades
                </Text>

                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search course, code or grade"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />

                {visibleRecords.length === 0 && (
                  <View style={styles.card}>
                    <Text style={styles.meta}>
                      No matching course grades.
                    </Text>
                  </View>
                )}

                {semesterSummaries.map(summary => {
                  const courses = visibleRecords.filter(
                    item =>
                      item.semester === summary.semester
                  );

                  if (courses.length === 0) return null;

                  return (
                    <View
                      key={summary.semester}
                      style={styles.card}
                    >
                      <View style={styles.row}>
                        <View style={{ flex: 1, gap: 5 }}>
                          <Text style={styles.heading}>
                            {summary.semester}
                          </Text>

                          <Text style={styles.meta}>
                            {summary.courseCount} courses
                            {" | "}
                            {summary.earnedCredits}/
                            {summary.attemptedCredits}
                            {" credits earned"}
                          </Text>
                        </View>

                        <View style={{ alignItems: "flex-end" }}>
                          <Text style={styles.meta}>
                            SGPA
                          </Text>

                          <Text style={styles.sgpa}>
                            {formatGPA(summary.gpa)}
                          </Text>
                        </View>
                      </View>

                      {[...courses]
                        .sort((a, b) =>
                          a.course_code.localeCompare(
                            b.course_code
                          )
                        )
                        .map(renderRecord)}
                    </View>
                  );
                })}
              </>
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
    borderBottomColor: colors.border,
  },
  iconButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
  },
  title: {
    fontSize: 23,
    fontWeight: "800",
    color: colors.text,
  },
  content: {
    padding: 16,
    paddingBottom: 35,
    gap: 15,
  },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.paleBlue,
    padding: 13,
    gap: 10,
    borderRadius: 12,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: colors.primary,
  },
  hero: {
    backgroundColor: colors.primary,
    padding: 20,
    borderRadius: 19,
    gap: 10,
  },
  heroLabel: {
    color: "#DCEAFF",
    fontSize: 12,
    lineHeight: 18,
  },
  heroScore: {
    color: "#FFFFFF",
    fontSize: 44,
    fontWeight: "800",
  },
  heroStats: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#527DBD",
    paddingTop: 16,
    marginTop: 7,
    gap: 10,
  },
  heroValue: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
  },
  heading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    gap: 14,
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
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.paleBlue,
  },
  activeChip: {
    backgroundColor: colors.primary,
  },
  chipText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    padding: 13,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  detail: {
    width: "46%",
    gap: 5,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  course: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 14,
    gap: 12,
  },
  courseCode: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
  courseTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  gradeBadge: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  gradeText: {
    fontSize: 23,
    fontWeight: "800",
  },
  sgpa: {
    color: colors.primary,
    fontSize: 25,
    fontWeight: "800",
  },
  distributionLabel: {
    width: 23,
    fontSize: 15,
    fontWeight: "800",
  },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.background,
    overflow: "hidden",
  },
  count: {
    width: 25,
    textAlign: "right",
    color: colors.text,
    fontWeight: "700",
  },
  input: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 14,
  },
  empty: {
    backgroundColor: colors.surface,
    borderRadius: 17,
    padding: 25,
    alignItems: "center",
    gap: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.paleBlue,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: 11,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  warningBox: {
    backgroundColor: colors.paleAmber,
    padding: 13,
    borderRadius: 12,
  },
  warning: {
    color: "#B91C1C",
    fontSize: 13,
    lineHeight: 20,
  },
});

