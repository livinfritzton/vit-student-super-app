import React, { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { WebView as RNWebView, WebViewMessageEvent, WebViewProps } from "react-native-webview";

import { buildMapHtml } from "../map/mapHtml";
import { handleMapEvent, useMapSync } from "../map/useMapSync";
import type { CampusMapViewProps, MapCommand, MapEvent } from "./campusMapTypes";

/** The few WebView methods this file calls. */
interface WebViewHandle {
  injectJavaScript: (script: string) => void;
  reload: () => void;
}

// react-native-webview 14's bundled typings declare `WebView<P = undefined>` as a
// class whose props become `never` (WebViewProps & undefined), which makes every
// <WebView> show a TypeScript error in the editor. This re-types it correctly;
// it is the same component at runtime.
const MapWebView = RNWebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebViewHandle> }
>;

/**
 * Android / iOS version of the campus map: a Leaflet page inside a WebView.
 * (The web build uses CampusMapView.web.tsx, which renders an <iframe>.)
 */
export function CampusMapView(props: CampusMapViewProps) {
  const webViewRef = useRef<WebViewHandle>(null);
  const [ready, setReady] = useState(false);
  const html = useMemo(() => buildMapHtml(), []);

  const post = useCallback((command: MapCommand) => {
    const payload = JSON.stringify(JSON.stringify(command));
    webViewRef.current?.injectJavaScript(`window.__vitCmd(${payload}); true;`);
  }, []);

  useMapSync(post, ready, props);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const message = JSON.parse(event.nativeEvent.data) as MapEvent;
        handleMapEvent(message, props, setReady);
      } catch {
        // Ignore anything that is not one of our JSON messages.
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.onSelect, props.onLongPress, props.onMapError]
  );

  const reload = useCallback(() => {
    setReady(false);
    webViewRef.current?.reload();
  }, []);

  return (
    <View style={styles.fill}>
      <MapWebView
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://vit-super-app.local/" }}
        onMessage={onMessage}
        onContentProcessDidTerminate={reload}
        onRenderProcessGone={reload}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        setSupportMultipleWindows={false}
        style={styles.fill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "#E9EEF5" },
});
