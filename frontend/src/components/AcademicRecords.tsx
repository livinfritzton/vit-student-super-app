import { AcademicImport } from "./AttendanceImport";
import React, { useState } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";

import { colors } from "../theme";
import { useAcademicSnapshot } from "../hooks/useAcademicSnapshot";

type Module =
  | "overview"
  | "marks"
  | "grades"
  | "timetable"
  | "examinations"
  | "cgpa";

export function AcademicRecords({
  module = "overview",
}: {
  module?: Module;
}) {
  const [semester, setSemester] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");

  const {
    snapshot,
    loading,
    error,
    revision,
    refresh,
  } = useAcademicSnapshot(selectedSemester);

  const show = (name: Module) =>
    module === "overview" || module === name;

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Academic Records</Text>

      <Text style={styles.meta}>
        Student-imported records. Verify official data in VTOP.
      </Text>

      <TextInput
        value={semester}
        onChangeText={setSemester}
        placeholder="Enter semester ID"
        placeholderTextColor={colors.muted}
        style={styles.input}
      />

      <Pressable
        disabled={loading || !semester.trim()}
        style={styles.button}
        onPress={() => {
          if (selectedSemester === semester.trim()) {
            void refresh();
          } else {
            setSelectedSemester(semester.trim());
          }
        }}
      >
        <Text style={styles.buttonText}>
          {loading ? "Loading..." : "Load academic records"}
        </Text>
      </Pressable>

      {(module === "marks" || module === "grades") && (
        <AcademicImport
          key={semester.trim()}
          kind={module}
          semesterId={semester}
          onImported={() => {
            if (selectedSemester === semester.trim()) void refresh();
            else setSelectedSemester(semester.trim());
          }}
        />
      )}
      {loading && (
        <ActivityIndicator color={colors.primary} />
      )}

      {!!error && (
        <Text style={styles.meta}>{error}</Text>
      )}

      {!snapshot && !loading && !!selectedSemester && !error && (
        <Text style={styles.meta}>
          No imported records available for this semester.
        </Text>
      )}

      {snapshot && (
        <>
          <Text style={styles.meta}>
            Semester: {snapshot.semester_id}
          </Text>

          <Text style={styles.meta}>
            Revision {revision} | {snapshot.source}
          </Text>

          <Text style={styles.meta}>
            Last updated: {
              new Date(snapshot.synced_at).toLocaleString()
            }
          </Text>

          {(show("cgpa") || show("grades")) && snapshot.cgpa && (
            <View style={styles.card}>
              <Text style={styles.heading}>Reported CGPA</Text>

              <Text style={styles.score}>
                {snapshot.cgpa.cgpa?.toFixed(2) ?? "-"}
              </Text>

              <Text style={styles.meta}>
                Credits earned: {
                  snapshot.cgpa.credits_earned ?? "-"
                }
              </Text>
            </View>
          )}

          {module === "overview" && (
            <>
              <Text style={styles.heading}>
                Registered courses
              </Text>

              {(snapshot.registered_courses ?? []).map(
                (course, index) => (
                  <View key={index} style={styles.card}>
                    <Text style={styles.title}>
                      {course.course_code} - {course.course_name}
                    </Text>

                    <Text style={styles.meta}>
                      {course.slot} | {course.venue}
                    </Text>

                    <Text style={styles.meta}>
                      Credits: {course.credits ?? "-"}
                    </Text>
                  </View>
                )
              )}
            </>
          )}

          {show("marks") && (
            <>
              <Text style={styles.heading}>Assessment marks</Text>

              {(snapshot.marks ?? []).map((item, index) => (
                <View key={index} style={styles.card}>
                  <Text style={styles.title}>
                    {item.course.course_code} - {item.course.course_name} ({item.course.course_type})
                  </Text>

                  {item.assessments.map((mark, i) => (
                    <View key={i} style={styles.row}>
                      <Text style={styles.meta}>
                        {mark.title}
                      </Text>

                      <Text style={styles.title}>
                        {mark.scored_mark ?? "Pending"}
                        {" / "}
                        {mark.maximum_mark}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </>
          )}

          {show("grades") && (
            <>
              <Text style={styles.heading}>Imported grades</Text>
              <Text style={styles.meta}>
                {(snapshot.grades ?? []).length} courses | {(snapshot.grades ?? []).reduce((sum, g) => sum + g.credits, 0)} listed credits
              </Text>
              <Text style={styles.meta}>
                Results may be partial. Imported grades do not change your manual GPA tracker.
              </Text>

              {(snapshot.grades ?? []).map((grade, index) => (
                <View key={index} style={styles.card}>
                  <Text style={styles.title}>
                    {grade.course_name}
                  </Text>

                  <Text style={styles.score}>
                    {grade.grade}
                  </Text>

                  <Text style={styles.meta}>
                    {grade.course_code} | {grade.credits} credits
                  </Text>
                </View>
              ))}
            </>
          )}

          {show("timetable") && (
            <>
              <Text style={styles.heading}>Timetable</Text>

              {(snapshot.timetable ?? []).map((entry, index) => (
                <View key={index} style={styles.card}>
                  <Text style={styles.title}>
                    {entry.course.course_name}
                  </Text>

                  <Text style={styles.meta}>
                    {entry.day} | {entry.start_time} - {entry.end_time}
                  </Text>

                  <Text style={styles.meta}>
                    Venue: {entry.venue}
                  </Text>
                </View>
              ))}
            </>
          )}

          {show("examinations") && (
            <>
              <Text style={styles.heading}>Examinations</Text>

              {(snapshot.examinations ?? []).map((exam, index) => (
                <View key={index} style={styles.card}>
                  <Text style={styles.title}>
                    {exam.course_name} - {exam.exam_type}
                  </Text>

                  <Text style={styles.meta}>
                    {exam.exam_date} | {exam.exam_time}
                  </Text>

                  <Text style={styles.meta}>
                    Venue: {exam.venue || "-"}
                  </Text>

                  <Text style={styles.meta}>
                    Seat: {exam.seat_number || "-"}
                  </Text>
                </View>
              ))}
            </>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    margin: 8,
    gap: 12,
  },
  heading: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  meta: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 19,
  },
  score: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.primary,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    color: colors.text,
  },
  button: {
    backgroundColor: colors.primary,
    padding: 13,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  card: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 13,
    gap: 6,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
});
