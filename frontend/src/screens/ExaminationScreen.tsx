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

export type ExaminationPage =
  | "home"
  | "grades"
  | "cgpa"
  | "marks"
  | "schedule";

type Props = {
  onOpenGrades: () => void;
  onOpenCGPA: () => void;
  onOpenMarks: () => void;
  onOpenSchedule: () => void;
};

export function ExaminationScreen({
  onOpenGrades,
  onOpenCGPA,
  onOpenMarks,
  onOpenSchedule,
}: Props) {

  const modules: {
    title: string;
    description: string;
    icon: React.ComponentProps<typeof Feather>["name"];
    color: string;
    onPress: () => void;
  }[] = [
    {
      title: "Grade View",
      description: "Semester-wise grades and course results",
      icon: "star",
      color: "#9333EA",
      onPress: onOpenGrades,
    },
    {
      title: "CGPA View",
      description: "CGPA, SGPA and grade predictions",
      icon: "award",
      color: "#16845B",
      onPress: onOpenCGPA,
    },
    {
      title: "Mark View",
      description: "CAT, FAT and internal assessment marks",
      icon: "clipboard",
      color: "#EA580C",
      onPress: onOpenMarks,
    },
    {
      title: "Exam Schedule",
      description: "Exam dates, timings, venues and countdown",
      icon: "calendar",
      color: "#2563EB",
      onPress: onOpenSchedule,
    },
  ];

  return (
    <ScrollView
      style={styles.screen}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title="Examination"
        subtitle="Manage examinations and academic results"
      />

      <View style={styles.content}>
        <View style={styles.hero}>
          <Feather
            name="book-open"
            size={32}
            color="#FFFFFF"
          />

          <Text style={styles.heroTitle}>
            Your academic performance
          </Text>

          <Text style={styles.heroSubtitle}>
            Track marks, grades and upcoming examinations.
          </Text>
        </View>

        <Text style={styles.heading}>
          Examination Services
        </Text>

        {modules.map(item => (
          <Pressable
            key={item.title}
            onPress={item.onPress}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.card,
              pressed && { opacity: 0.8 },
            ]}
          >
            <View style={[
              styles.iconBox,
              { backgroundColor: item.color + "15" },
            ]}>
              <Feather
                name={item.icon}
                size={24}
                color={item.color}
              />
            </View>

            <View style={styles.info}>
              <Text style={styles.title}>
                {item.title}
              </Text>

              <Text style={styles.subtitle}>
                {item.description}
              </Text>
            </View>

            <Feather
              name="chevron-right"
              size={20}
              color={colors.muted}
            />
          </Pressable>
        ))}

        <View style={styles.notice}>
          <Feather
            name="info"
            size={18}
            color={colors.primary}
          />

          <Text style={styles.noticeText}>
            Personal academic tracker. Verify official
            examination information using VTOP.
          </Text>
        </View>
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
    paddingBottom: 32,
    width: "100%",
    maxWidth: 1000,
    alignSelf: "center",
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 22,
    gap: 12,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: "#DCEAFF",
  },
  heading: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.text,
    marginTop: 6,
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
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.paleBlue,
    borderRadius: 12,
    padding: 14,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: colors.primary,
  },
});
