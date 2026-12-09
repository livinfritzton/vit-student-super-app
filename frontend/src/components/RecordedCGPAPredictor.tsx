import React, {
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";

import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";

import {
  RecordedCGPABaseline,
  LocalPredictionResult,
  getRecordedCGPABaseline,
  predictFromRecordedGrades,
} from "../services/gradeCGPABridge";

export function RecordedCGPAPredictor() {
  const [baseline, setBaseline] =
    useState<RecordedCGPABaseline | null>(null);

  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");

  const [credits, setCredits] = useState("");
  const [expected, setExpected] = useState("");
  const [target, setTarget] = useState("9");

  const [result, setResult] =
    useState<LocalPredictionResult | null>(null);

  async function refresh() {
    setLoading(true);
    setError("");
    setResult(null);
    setBaseline(null);

    try {
      const data = await getRecordedCGPABaseline();
      setBaseline(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load recorded grades."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  function calculate() {
    setError("");
    setResult(null);

    try {
      if (!baseline) {
        throw new Error(
          "Recorded grades are unavailable."
        );
      }

      if (
        !credits.trim() ||
        !expected.trim() ||
        !target.trim()
      ) {
        throw new Error(
          "Complete all prediction fields."
        );
      }

      setResult(
        predictFromRecordedGrades(baseline, {
          upcomingCredits: Number(credits),
          expectedSGPA: Number(expected),
          targetCGPA: Number(target),
        })
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to calculate prediction."
      );
    }
  }

  function field(
    label: string,
    value: string,
    setter: (value: string) => void,
    placeholder: string
  ) {
    return (
      <View style={{ gap: 7 }}>
        <Text style={styles.label}>{label}</Text>

        <TextInput
          value={value}
          onChangeText={text => {
            setter(text);
            setResult(null);
            setError("");
          }}
          keyboardType="decimal-pad"
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
      </View>
    );
  }

  function metric(label: string, value: string) {
    return (
      <View style={styles.metric}>
        <Text style={styles.meta}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setExpanded(value => !value)}
        accessibilityState={{ expanded }}
        style={styles.row}
      >
        <Feather
          name="trending-up"
          size={24}
          color={colors.primary}
        />

        <View style={{ flex: 1, gap: 5 }}>
          <Text style={styles.heading}>
            Recorded CGPA predictor
          </Text>

          <Text style={styles.meta}>
            Predict using saved course grades
          </Text>
        </View>

        <Feather
          name={expanded
            ? "chevron-up"
            : "chevron-down"}
          size={20}
          color={colors.primary}
        />
      </Pressable>

      {expanded && (
        <>
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Pressable
                onPress={() => { void refresh(); }}
                style={styles.refresh}
              >
                <Feather
                  name="refresh-cw"
                  size={15}
                  color={colors.primary}
                />

                <Text style={styles.link}>
                  Refresh recorded grades
                </Text>
              </Pressable>

              {!!error && (
                <Text style={styles.warning}>
                  {error}
                </Text>
              )}

              {baseline && (
                <>
                  <View style={styles.metrics}>
                    {metric(
                      "Recorded CGPA",
                      baseline.cgpa === null
                        ? "-"
                        : baseline.cgpa.toFixed(2)
                    )}

                    {metric(
                      "Attempted credits",
                      String(baseline.attemptedCredits)
                    )}

                    {metric(
                      "Recorded courses",
                      String(baseline.courseCount)
                    )}

                    {metric(
                      "Semesters",
                      String(baseline.semesterCount)
                    )}
                  </View>

                  {!baseline.eligible ? (
                    <Text style={styles.warning}>
                      {baseline.reason}
                    </Text>
                  ) : (
                    <>
                      <Text style={styles.meta}>
                        Ensure all published grades are
                        recorded before using this
                        prediction.
                      </Text>

                      {field(
                        "Upcoming semester credits",
                        credits,
                        setCredits,
                        "Enter credits"
                      )}

                      {field(
                        "Expected SGPA",
                        expected,
                        setExpected,
                        "0 to 10"
                      )}

                      {field(
                        "Target CGPA",
                        target,
                        setTarget,
                        "0 to 10"
                      )}

                      <Pressable
                        onPress={calculate}
                        style={styles.button}
                      >
                        <Text style={styles.buttonText}>
                          Calculate projection
                        </Text>
                      </Pressable>

                      {result && (
                        <View style={styles.results}>
                          <Text style={styles.meta}>
                            PROJECTED CGPA
                          </Text>

                          <Text style={styles.hero}>
                            {result.projectedCGPA.toFixed(2)}
                          </Text>

                          <View style={styles.metrics}>
                            {metric(
                              "Required SGPA",
                              result.requiredSGPA.toFixed(2)
                            )}

                            {metric(
                              "Maximum CGPA",
                              result.maximumPossibleCGPA.toFixed(2)
                            )}

                            {metric(
                              "Total credits",
                              String(result.totalCredits)
                            )}
                          </View>

                          <Text style={{
                            color: result.targetAchievable
                              ? colors.green
                              : "#B91C1C",
                            fontWeight: "700",
                            lineHeight: 21,
                          }}>
                            {result.targetAchievable
                              ? "Target is mathematically achievable."
                              : "Target exceeds the maximum possible CGPA."}
                          </Text>
                        </View>
                      )}
                    </>
                  )}
                </>
              )}
            </>
          )}

          <Text style={styles.meta}>
            Unofficial prediction. Calculations stay
            on this device and do not modify your
            existing CGPA profile.
          </Text>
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
    borderRadius: 16,
    padding: 16,
    gap: 15,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  heading: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  input: {
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.background,
    color: colors.text,
    fontSize: 15,
  },
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  metric: {
    width: "46%",
    gap: 6,
  },
  value: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.primary,
  },
  refresh: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  link: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  warning: {
    backgroundColor: colors.paleAmber,
    padding: 12,
    borderRadius: 10,
    color: "#92400E",
    fontSize: 13,
    lineHeight: 20,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  results: {
    backgroundColor: colors.paleBlue,
    borderRadius: 14,
    padding: 16,
    gap: 14,
  },
  hero: {
    fontSize: 37,
    fontWeight: "800",
    color: colors.primary,
  },
});
