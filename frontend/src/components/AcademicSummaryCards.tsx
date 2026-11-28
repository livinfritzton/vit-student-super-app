import React, { useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";

import {
  CGPAProfile,
  getCGPAProfile,
} from "../services/cgpaApi";

import {
  AttendanceCourse,
  getAttendanceCourses,
} from "../services/attendanceApi";

export function AcademicSummaryCards({
  onOpenCGPA,
  onOpenAttendance,
}: {
  onOpenCGPA: () => void;
  onOpenAttendance: () => void;
}) {
  const [profile, setProfile] =
    useState<CGPAProfile | null>(null);

  const [courses, setCourses] =
    useState<AttendanceCourse[]>([]);

  const [cgpaLoading, setCgpaLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] = useState(true);

  const [cgpaError, setCgpaError] = useState(false);
  const [attendanceError, setAttendanceError] = useState(false);

  useEffect(() => {
    let active = true;

    getCGPAProfile()
      .then(data => {
        if (active) setProfile(data);
      })
      .catch(() => {
        if (active) setCgpaError(true);
      })
      .finally(() => {
        if (active) setCgpaLoading(false);
      });

    getAttendanceCourses()
      .then(data => {
        if (active) setCourses(data);
      })
      .catch(() => {
        if (active) setAttendanceError(true);
      })
      .finally(() => {
        if (active) setAttendanceLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const attended = courses.reduce(
    (sum, course) => sum + course.attended,
    0
  );

  const total = courses.reduce(
    (sum, course) => sum + course.total,
    0
  );

  const percentage =
    total > 0 ? (attended / total) * 100 : null;

  const cgpaValue = cgpaLoading
    ? "..."
    : cgpaError
      ? "--"
      : profile?.current_cgpa?.toFixed(2) ?? "--";

  const attendanceValue = attendanceLoading
    ? "..."
    : attendanceError || percentage === null
      ? "--"
      : `${percentage.toFixed(2)}%`;

  return (
    <View style={styles.row}>
      <Pressable
        style={styles.card}
        onPress={onOpenCGPA}
        accessibilityRole="button"
        accessibilityLabel="Open CGPA Calculator"
      >
        <View style={styles.iconRow}>
          <Feather name="book-open" size={22} color="#FFFFFF" />
          <Feather name="chevron-right" size={16} color="#E4EDFF" />
        </View>

        <Text style={styles.label}>Current CGPA</Text>

        <Text
          style={styles.value}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {cgpaValue}
          <Text style={styles.unit}> / 10</Text>
        </Text>

        <Text style={styles.detail}>
          {cgpaLoading
            ? "Loading..."
            : cgpaError
              ? "Unable to load"
              : profile?.current_cgpa == null
                ? "Set up your CGPA"
                : `${profile.completed_credits} completed credits`}
        </Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={onOpenAttendance}
        accessibilityRole="button"
        accessibilityLabel="Open Attendance Tracker"
      >
        <View style={styles.iconRow}>
          <Feather name="check-square" size={22} color="#FFFFFF" />
          <Feather name="chevron-right" size={16} color="#E4EDFF" />
        </View>

        <Text style={styles.label}>Overall Attendance</Text>

        <Text
          style={styles.value}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {attendanceValue}
        </Text>

        <Text style={styles.detail}>
          {attendanceLoading
            ? "Loading..."
            : attendanceError
              ? "Unable to load"
              : total === 0
                ? "No classes recorded"
                : `${attended} / ${total} classes`}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginBottom: 22,
    gap: 12,
  },
  card: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 14,
    gap: 9,
  },
  iconRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    color: "#E4EDFF",
    fontSize: 12,
    fontWeight: "600",
  },
  value: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
  },
  unit: {
    color: "#E4EDFF",
    fontSize: 13,
    fontWeight: "500",
  },
  detail: {
    color: "#E4EDFF",
    fontSize: 11,
    lineHeight: 16,
  },
});
