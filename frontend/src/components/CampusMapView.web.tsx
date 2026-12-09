import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { buildMapHtml } from "../map/mapHtml";
import { handleMapEvent, useMapSync } from "../map/useMapSync";
import type { CampusMapViewProps, MapCommand, MapEvent } from "./campusMapTypes";

/**
 * Web version of the campus map: the same Leaflet page, shown in an <iframe>.
 * (Android / iOS use CampusMapView.tsx, which renders a WebView.)
 */
export function CampusMapView(props: CampusMapViewProps) {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const [ready, setReady] = useState(false);
  const html = useMemo(() => buildMapHtml(), []);

  const post = useCallback((command: MapCommand) => {
    frameRef.current?.contentWindow?.postMessage({ __vitCmd: command }, "*");
  }, []);

  useMapSync(post, ready, props);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source !== frameRef.current?.contentWindow) return;
      const message = event.data && (event.data.__vitMap as MapEvent | undefined);
      if (message) handleMapEvent(message, props, setReady);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [props]);

  return (
    <View style={styles.fill}>
      {React.createElement("iframe", {
        ref: frameRef,
        srcDoc: html,
        title: "VIT Chennai campus map",
        style: { border: 0, width: "100%", height: "100%", display: "block" },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "#E9EEF5" },
});
