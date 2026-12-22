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
import { authenticatedRequest } from "../services/authApi";

export function ScheduleImport({semester,onImported}:{semester:string;onImported:()=>void}) {
  const [loading,setLoading] = useState(false);
  const [message,setMessage] = useState("");
  async function handleImport() {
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
      if (!/\bvtopTimetable\b/.test(html)) throw new Error("Choose the exported timetable table.");
      await authenticatedRequest<unknown>("/academic/import-timetable-html", {method:"POST", body:JSON.stringify({semester_id:semester,html})});
      if (getSession()?.accessToken !== token) return;
      setMessage("Timetable imported.");
      onImported();
    } catch {
      setMessage("Import failed. Check the timetable export and your connection.");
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
            : "Import VTOP timetable"}
        </Text>
      </TouchableOpacity>
      <Text style={styles.hint}>Only select the exported timetable.html table. It is sent to your configured backend.</Text>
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
