import { AcademicGPA } from "../components/AcademicGPA";
import { RecordedCGPAPredictor } from "../components/RecordedCGPAPredictor";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";

import {
  Grade,
  CGPAProfile,
  SGPAResult,
  PredictionResult,
  getCGPAProfile,
  saveCGPAProfile,
  calculateSGPA,
  predictCGPA,
} from "../services/cgpaApi";

type Section = "profile" | "sgpa" | "predict";

type Subject = {
  name: string;
  credits: string;
  grade: Grade;
};

const grades: Grade[] = ["S", "A", "B", "C", "D", "E", "F"];

const emptySubject = (): Subject => ({
  name: "",
  credits: "4",
  grade: "A",
});

export function CGPAScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const [section, setSection] = useState<Section>("profile");
  const [profile, setProfile] = useState<CGPAProfile | null>(null);

  const [cgpa, setCgpa] = useState("");
  const [credits, setCredits] = useState("");
  const [target, setTarget] = useState("9.0");

  const [subjects, setSubjects] = useState<Subject[]>([
    emptySubject(),
  ]);

  const [upcomingCredits, setUpcomingCredits] = useState("");
  const [expectedSGPA, setExpectedSGPA] = useState("");
  const [predictionTarget, setPredictionTarget] = useState("9.0");

  const [sgpaResult, setSgpaResult] = useState<SGPAResult | null>(null);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function applyProfile(data: CGPAProfile) {
    setProfile(data);
    setCgpa(data.current_cgpa?.toString() ?? "");
    setCredits(data.completed_credits.toString());
    setTarget(data.target_cgpa.toString());
    setPredictionTarget(data.target_cgpa.toString());
  }

  async function loadProfile() {
    setLoading(true);
    setError("");

    try {
      applyProfile(await getCGPAProfile());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load profile");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  async function runAction(action: () => Promise<void>) {
    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  function validGPA(value: string) {
    const n = Number(value);
    return value.trim() !== "" &&
      Number.isFinite(n) && n >= 0 && n <= 10;
  }

  function validCredits(value: string, minimum = 1) {
    const n = Number(value);
    return value.trim() !== "" &&
      Number.isInteger(n) && n >= minimum;
  }

  function saveProfile() {
    runAction(async () => {
      if (
        !validGPA(cgpa) ||
        !validCredits(credits, 0) ||
        !validGPA(target)
      ) {
        throw new Error("Enter valid CGPA, credits and target.");
      }

      if (Number(credits) === 0 && Number(cgpa) !== 0) {
        throw new Error("CGPA must be zero when credits are zero.");
      }

      const result = await saveCGPAProfile({
        current_cgpa: Number(cgpa),
        completed_credits: Number(credits),
        target_cgpa: Number(target),
      });

      applyProfile(result);
      setPrediction(null);
      setMessage("Current CGPA saved successfully.");
    });
  }

  function updateSubject(index: number, update: Partial<Subject>) {
    setSubjects(previous =>
      previous.map((subject, i) =>
        i === index ? { ...subject, ...update } : subject
      )
    );

    setSgpaResult(null);
  }

  function calculate() {
    runAction(async () => {
      setSgpaResult(null);

      if (
        subjects.length === 0 ||
        subjects.some(
          s => !s.name.trim() || !validCredits(s.credits)
        )
      ) {
        throw new Error("Enter a subject name and valid credits for every subject.");
      }

      const result = await calculateSGPA(
        subjects.map(subject => ({
          name: subject.name.trim(),
          credits: Number(subject.credits),
          grade: subject.grade,
        }))
      );

      setSgpaResult(result);
    });
  }

  function predict() {
    runAction(async () => {
      setPrediction(null);

      if (!profile?.configured) {
        throw new Error("Save your current CGPA profile first.");
      }

      if (
        !validCredits(upcomingCredits) ||
        !validGPA(expectedSGPA) ||
        !validGPA(predictionTarget)
      ) {
        throw new Error("Enter valid upcoming credits, SGPA and target.");
      }

      const result = await predictCGPA({
        upcoming_credits: Number(upcomingCredits),
        expected_sgpa: Number(expectedSGPA),
        target_cgpa: Number(predictionTarget),
      });

      setPrediction(result);
    });
  }

  function switchSection(next: Section) {
    setSection(next);
    setError("");
    setMessage("");
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >

      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.iconButton}>
          <Feather name="arrow-left" size={24} color={colors.text} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.heading}>Academic performance</Text>
          <Text style={styles.subtitle}>Calculate and plan your GPA</Text>
        </View>

        <Pressable
          onPress={loadProfile}
          disabled={busy || loading}
          style={styles.iconButton}
        >
          <Feather name="refresh-cw" size={20} color={colors.primary} />
        </Pressable>
      </View>

      <AcademicGPA />
      <Text style={styles.title}>Manual calculator</Text>
      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Manual CGPA</Text>

        <Text style={styles.summaryValue}>
          {loading ? "..." : profile?.current_cgpa?.toFixed(2) ?? "--"} / 10
        </Text>

        <Text style={styles.summaryLabel}>
          {profile?.completed_credits ?? 0} completed credits
        </Text>
      </View>

      <View style={styles.tabs}>
        {([
          ["profile", "Current"],
          ["sgpa", "SGPA"],
          ["predict", "Predict"],
        ] as [Section, string][]).map(([key, label]) => (
          <Pressable
            key={key}
            disabled={busy}
            onPress={() => switchSection(key)}
            style={[
              styles.tab,
              section === key && styles.activeTab,
            ]}
          >
            <Text style={[
              styles.tabText,
              section === key && styles.activeTabText,
            ]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}
      {!!message && <Text style={styles.success}>{message}</Text>}

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : (
        <>
          {section === "profile" && (
            <View style={styles.card}>
              <Text style={styles.title}>Update Current CGPA</Text>

              <Text style={styles.label}>Actual CGPA (0 - 10)</Text>
              <TextInput
                style={styles.input}
                value={cgpa}
                onChangeText={setCgpa}
                keyboardType="decimal-pad"
                placeholder="Enter CGPA"
              />

              <Text style={styles.label}>Completed credits</Text>
              <TextInput
                style={styles.input}
                value={credits}
                onChangeText={setCredits}
                keyboardType="number-pad"
                placeholder="Enter completed credits"
              />

              <Text style={styles.label}>Target CGPA</Text>
              <TextInput
                style={styles.input}
                value={target}
                onChangeText={setTarget}
                keyboardType="decimal-pad"
                placeholder="Enter target CGPA"
              />

              <Pressable
                disabled={busy}
                onPress={saveProfile}
                style={styles.button}
              >
                <Text style={styles.buttonText}>Save Current CGPA</Text>
              </Pressable>

              <Text style={styles.note}>
                Enter your actual results from VTOP.
                Predictions will not change your saved CGPA.
              </Text>
            </View>
          )}

          {section === "sgpa" && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.title}>Semester Subjects</Text>

                <Pressable
                  disabled={busy}
                  onPress={() => {
                    setSubjects(previous => [
                      ...previous,
                      emptySubject(),
                    ]);
                    setSgpaResult(null);
                  }}
                >
                  <Text style={styles.link}>+ Add Subject</Text>
                </Pressable>
              </View>

              {subjects.map((subject, index) => (
                <View key={index} style={styles.card}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.title}>Subject {index + 1}</Text>

                    <Pressable
                      disabled={busy}
                      onPress={() => {
                        setSubjects(previous =>
                          previous.filter((_, i) => i !== index)
                        );
                        setSgpaResult(null);
                      }}
                    >
                      <Feather name="trash-2" size={18} color="#DC2626" />
                    </Pressable>
                  </View>

                  <TextInput
                    style={styles.input}
                    value={subject.name}
                    onChangeText={name =>
                      updateSubject(index, { name })
                    }
                    placeholder="Subject name"
                  />

                  <Text style={styles.label}>Credits</Text>

                  <TextInput
                    style={styles.input}
                    value={subject.credits}
                    onChangeText={credits =>
                      updateSubject(index, { credits })
                    }
                    keyboardType="number-pad"
                    placeholder="Credits"
                  />

                  <Text style={styles.label}>Grade</Text>

                  <View style={styles.gradeRow}>
                    {grades.map(grade => (
                      <Pressable
                        key={grade}
                        onPress={() =>
                          updateSubject(index, { grade })
                        }
                        style={[
                          styles.grade,
                          subject.grade === grade && styles.selectedGrade,
                        ]}
                      >
                        <Text style={[
                          styles.gradeText,
                          subject.grade === grade && styles.selectedGradeText,
                        ]}>
                          {grade}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}

              <Pressable
                disabled={busy}
                onPress={calculate}
                style={styles.button}
              >
                <Text style={styles.buttonText}>Calculate SGPA</Text>
              </Pressable>

              {sgpaResult && (
                <View style={styles.result}>
                  <Text style={styles.label}>Calculated SGPA</Text>
                  <Text style={styles.resultValue}>
                    {sgpaResult.sgpa.toFixed(2)} / 10
                  </Text>

                  <Text style={styles.subtitle}>
                    {sgpaResult.total_credits} credits
                    {" | "}
                    {sgpaResult.total_grade_points} grade points
                  </Text>

                  <Pressable
                    style={styles.button}
                    onPress={() => {
                      setUpcomingCredits(
                        sgpaResult.total_credits.toString()
                      );

                      setExpectedSGPA(
                        (
                          sgpaResult.total_grade_points /
                          sgpaResult.total_credits
                        ).toString()
                      );

                      setPrediction(null);
                      switchSection("predict");
                    }}
                  >
                    <Text style={styles.buttonText}>
                      Use in CGPA Predictor
                    </Text>
                  </Pressable>
                </View>
              )}
            </>
          )}

          {section === "predict" && (
            <>
              <View style={styles.card}>
                <Text style={styles.title}>CGPA Predictor</Text>

                <Text style={styles.label}>Upcoming semester credits</Text>
                <TextInput
                  style={styles.input}
                  value={upcomingCredits}
                  onChangeText={value => {
                    setUpcomingCredits(value);
                    setPrediction(null);
                  }}
                  keyboardType="number-pad"
                  placeholder="Enter credits"
                />

                <Text style={styles.label}>Expected SGPA</Text>
                <TextInput
                  style={styles.input}
                  value={expectedSGPA}
                  onChangeText={value => {
                    setExpectedSGPA(value);
                    setPrediction(null);
                  }}
                  keyboardType="decimal-pad"
                  placeholder="Enter expected SGPA"
                />

                <Text style={styles.label}>Target CGPA</Text>
                <TextInput
                  style={styles.input}
                  value={predictionTarget}
                  onChangeText={value => {
                    setPredictionTarget(value);
                    setPrediction(null);
                  }}
                  keyboardType="decimal-pad"
                  placeholder="Enter target CGPA"
                />

                <Pressable
                  disabled={busy}
                  onPress={predict}
                  style={styles.button}
                >
                  <Text style={styles.buttonText}>Predict CGPA</Text>
                </Pressable>
              </View>

              {prediction && (
                <View style={styles.result}>
                  <Text style={styles.label}>Projected CGPA</Text>

                  <Text style={styles.resultValue}>
                    {prediction.projected_cgpa.toFixed(2)} / 10
                  </Text>

                  <View style={styles.metric}>
                    <Text style={styles.label}>Required SGPA</Text>
                    <Text style={styles.metricValue}>
                      {prediction.required_sgpa.toFixed(4)}
                    </Text>
                  </View>

                  <View style={styles.metric}>
                    <Text style={styles.label}>Maximum possible CGPA</Text>
                    <Text style={styles.metricValue}>
                      {prediction.maximum_possible_cgpa.toFixed(2)}
                    </Text>
                  </View>

                  <View style={styles.metric}>
                    <Text style={styles.label}>Total credits</Text>
                    <Text style={styles.metricValue}>
                      {prediction.total_credits}
                    </Text>
                  </View>

                  <Text style={
                    prediction.target_achievable
                      ? styles.success
                      : styles.error
                  }>
                    {prediction.target_achievable
                      ? "Your target is mathematically achievable."
                      : "Your target cannot be reached with these credits alone."}
                  </Text>
                </View>
              )}
            </>
          )}
        </>
      )}

      {busy && (
        <ActivityIndicator color={colors.primary} size="small" />
      )}

      <Text style={styles.note}>
        Manual academic calculator. Predictions are estimates.
        Verify official results in VTOP.
      </Text>
      <RecordedCGPAPredictor />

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
    paddingBottom: 30,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconButton: {
    padding: 8,
  },
  heading: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  summary: {
    backgroundColor: colors.primary,
    borderRadius: 18,
    padding: 20,
    gap: 8,
  },
  summaryLabel: {
    color: "#E4EDFF",
    fontSize: 13,
  },
  summaryValue: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "800",
  },
  tabs: {
    flexDirection: "row",
    gap: 8,
  },
  tab: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.surface,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeTab: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    color: colors.text,
    fontWeight: "600",
  },
  activeTabText: {
    color: "#FFFFFF",
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: colors.text,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
    marginTop: 4,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  link: {
    color: colors.primary,
    fontWeight: "700",
  },
  gradeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  grade: {
    minWidth: 34,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  selectedGrade: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  gradeText: {
    color: colors.text,
    fontWeight: "700",
  },
  selectedGradeText: {
    color: "#FFFFFF",
  },
  result: {
    padding: 18,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  resultValue: {
    color: colors.primary,
    fontSize: 32,
    fontWeight: "800",
  },
  metric: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  metricValue: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  error: {
    color: "#DC2626",
    fontSize: 13,
    padding: 8,
  },
  success: {
    color: "#15803D",
    fontSize: 13,
    padding: 8,
  },
  note: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
  },
});