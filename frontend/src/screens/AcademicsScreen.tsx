import { AcademicRecords } from "../components/AcademicRecords";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { ScreenHeader } from "../components/ScreenHeader";
import { colors } from "../theme";

export function AcademicsScreen({
  onOpenAttendance,
  onOpenCGPA,
  onOpenTimetable,
  onOpenAcademicBlocks,
}: {
  onOpenAttendance: () => void;
  onOpenCGPA: () => void;
  onOpenTimetable: () => void;
  onOpenAcademicBlocks: () => void;
}) {
  return (
    <ScrollView style={styles.screen}>
        <AcademicRecords module="overview" />
      <ScreenHeader
        title="Academics"
        subtitle="Manage your academic activities"
      />

      <View style={styles.content}>
        <Pressable style={styles.card} onPress={onOpenCGPA}>
          <View style={styles.iconBox}>
            <Feather name="bar-chart-2" size={24} color={colors.primary} />
          </View>
          <View style={styles.info}>
            <Text style={styles.title}>CGPA Calculator</Text>
            <Text style={styles.subtitle}>
              Calculate SGPA and predict your CGPA
            </Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.muted} />
        </Pressable>
        <Pressable
          style={styles.card}
          onPress={onOpenAttendance}
        >
          <View style={styles.iconBox}>
            <Feather
              name="check-square"
              size={24}
              color={colors.primary}
            />
          </View>
          <View style={styles.info}>
            <Text style={styles.title}>
              Attendance Tracker
            </Text>
            <Text style={styles.subtitle}>
              Track attendance and manage your targets
            </Text>
          </View>
          <Feather
            name="chevron-right"
            size={20}
            color={colors.muted}
          />
        </Pressable>

        <Pressable
          style={styles.card}
          onPress={onOpenTimetable}
        >
          <View style={styles.iconBox}>
            <Feather
              name="calendar"
              size={24}
              color={colors.primary}
            />
          </View>
          <View style={styles.info}>
            <Text style={styles.title}>Timetable</Text>
            <Text style={styles.subtitle}>
              View your weekly class schedule
            </Text>
          </View>
          <Feather
            name="chevron-right"
            size={20}
            color={colors.muted}
          />
        </Pressable>
        <Pressable
          style={styles.card}
          onPress={onOpenAcademicBlocks}
        >
          <View style={styles.iconBox}>
            <Feather
              name="map"
              size={24}
              color={colors.primary}
            />
          </View>
          <View style={styles.info}>
            <Text style={styles.title}>
              Academic Blocks
            </Text>
            <Text style={styles.subtitle}>
              Find classrooms, labs and campus facilities
            </Text>
          </View>
          <Feather
            name="chevron-right"
            size={20}
            color={colors.muted}
          />
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    gap: 14,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1 },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 5,
  },
});


