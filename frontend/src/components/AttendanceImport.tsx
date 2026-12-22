import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";

import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";

import { getSession } from "../services/authApi";
import { importAttendanceHTML, importMarksHTML, importGradesHTML } from "../services/academicApi";

interface Props {
  semesterId: string;
  onImported: () => void;
}

export function AcademicImport({
  kind,
  semesterId,
  onImported,
}: Props & { kind: "attendance" | "marks" | "grades" }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleImport() {
    if (!semesterId.trim()) {
      setMessage("Enter a semester ID first.");
      return;
    }

    const token = getSession()?.accessToken;
    if (!token) return setMessage("Sign in first.");
    setLoading(true);
    setMessage("");

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["text/html"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) return;

      const asset = result.assets[0];

      if (!/\.html?$/i.test(asset.name)) {
        throw new Error("Select an HTML file.");
      }

      if (asset.size && asset.size > 2_000_000) {
        throw new Error("File is too large.");
      }

      let html: string;

      if (Platform.OS === "web") {
        if (!asset.file) {
          throw new Error("Unable to read selected file.");
        }

        html = await asset.file.text();
      } else {
        const file = new File(asset.uri);
        html = await file.text();
      }

      if (html.length > 2_000_000) {
        throw new Error("File is too large.");
      }

      if (getSession()?.accessToken !== token) return;
      const id = semesterId.trim();
      const response = await (kind === "grades" ? importGradesHTML(id, html) : kind === "marks"
        ? importMarksHTML(id, html)
        : importAttendanceHTML(id, html));
      if (getSession()?.accessToken !== token) return;
      const extra = "assessments_imported" in response
        ? `, ${response.assessments_imported} assessments` : "";
      setMessage(`${id}: ${response.courses_imported} courses${extra} imported.`);
      onImported();

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Import failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.button,
          loading && { opacity: 0.5 },
        ]}
        disabled={loading}
        onPress={handleImport}
      >
        <Text style={styles.buttonText}>
          {loading
            ? "Importing..."
            : kind === "grades" ? "Import VTOP Grades" : kind === "marks" ? "Import VTOP Marks" : "Import VTOP Attendance"}
        </Text>
      </TouchableOpacity>

      <Text style={styles.hint}>
        Uploads {kind} HTML to the configured backend. {" "}{kind === "grades" ? "Check the semester first. Merges grades by course code" : `Replaces ${kind}`} for {semesterId.trim() || "the entered semester"}.
      </Text>

      {!!message && (
        <Text style={styles.message}>
          {message}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    gap: 8,
  },
  button: {
    backgroundColor: "#174EA6",
    padding: 13,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  hint: {
    fontSize: 12,
    color: "#64748B",
  },
  message: {
    fontSize: 13,
    color: "#334155",
  },
});


export function AttendanceImport(props: Props) {
  return <AcademicImport kind="attendance" {...props} />;
}
