import { CAMPUS_CENTER, PLACE_CATEGORIES } from "../data/campusLocations";
import { CAMPUS_BOUNDARY_LATLNG } from "../data/campusBoundary";

/**
 * Builds the self-contained HTML page that draws the campus map with Leaflet.
 *
 * The same page runs inside a react-native-webview on Android / iOS and inside
 * an <iframe> on web. It needs internet for the Leaflet library and the map
 * tiles (OpenStreetMap-based street map / Esri satellite imagery).
 *
 * Talking to the page
 *   in : window.__vitCmd(jsonString)   (WebView)   or   postMessage({__vitCmd})   (iframe)
 *   out: ReactNativeWebView.postMessage(jsonString) or parent.postMessage({__vitMap})
 * The command / event shapes are declared in components/campusMapTypes.ts.
 */
export function buildMapHtml(): string {
  const init = {
    center: [CAMPUS_CENTER.latitude, CAMPUS_CENTER.longitude],
    boundary: CAMPUS_BOUNDARY_LATLNG,
    categories: PLACE_CATEGORIES.reduce<Record<string, { color: string; emoji: string }>>(
      (acc, category) => {
        acc[category.id] = { color: category.color, emoji: category.emoji };
        return acc;
      },
      {}
    ),
  };

  // "<" is escaped so a place name can never close the <script> tag.
  const initJson = JSON.stringify(init).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; }
  body { background: #E9EEF5; font-family: -apple-system, Roboto, "Segoe UI", Arial, sans-serif;
         -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; overflow: hidden; }
  .leaflet-container { background: #E9EEF5; font-family: inherit; }
  .leaflet-control-attribution { font-size: 9px; }

  .pin-wrap { background: none; border: none; }
  .pin { width: 34px; height: 34px; border-radius: 50%; box-sizing: border-box;
         display: flex; align-items: center; justify-content: center;
         border: 3px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,.38);
         font-size: 15px; line-height: 1; transition: transform .12s ease; }
  .pin.approx { border-style: dashed; }
  .pin.sel { transform: scale(1.32); box-shadow: 0 0 0 4px rgba(23,78,166,.38), 0 3px 9px rgba(0,0,0,.45); }

  .pin-label { background: rgba(255,255,255,.94); border: none; border-radius: 6px; color: #17243A;
               font-size: 11px; font-weight: 700; padding: 2px 6px; box-shadow: 0 1px 3px rgba(0,0,0,.25);
               pointer-events: none; opacity: 0; transition: opacity .15s ease; white-space: nowrap; }
  .pin-label:before { display: none; }
  .show-labels .pin-label { opacity: 1; }

  .me-wrap { background: none; border: none; }
  .me { width: 18px; height: 18px; border-radius: 50%; background: #1A73E8; box-sizing: border-box;
        border: 3px solid #fff; box-shadow: 0 0 0 2px rgba(26,115,232,.35), 0 2px 6px rgba(0,0,0,.4); }

  #notice { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 1000;
            background: rgba(23,36,58,.88); color: #fff; font-size: 12px; padding: 7px 12px; border-radius: 16px;
            max-width: 86%; text-align: center; display: none; }
  #fatal { position: absolute; inset: 0; z-index: 2000; display: none; align-items: center; justify-content: center;
           text-align: center; padding: 24px; color: #17243A; font-size: 14px; line-height: 20px; background: #F4F7FC; }
</style>
</head>
<body>
<div id="map"></div>
<div id="notice"></div>
<div id="fatal">The map could not load.<br/>Please check your internet connection and reopen the map.</div>
<script>
(function () {
  var INIT = ${initJson};

  function send(message) {
    try {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(message));
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage({ __vitMap: message }, "*");
      }
    } catch (e) {}
  }

  function showNotice(text) {
    var el = document.getElementById("notice");
    el.textContent = text;
    el.style.display = "block";
    clearTimeout(showNotice.t);
    showNotice.t = setTimeout(function () { el.style.display = "none"; }, 6000);
  }

  function loadScript(urls, onLoad, onFail) {
    var i = 0;
    (function next() {
      if (i >= urls.length) { onFail(); return; }
      var s = document.createElement("script");
      s.src = urls[i++];
      s.onload = onLoad;
      s.onerror = next;
      document.head.appendChild(s);
    })();
  }

  function start() {
    var map = L.map("map", {
      zoomControl: false, zoomSnap: 0.5, minZoom: 14, maxZoom: 20, tapHold: true
    }).setView(INIT.center, 17);
    L.control.zoom({ position: "topleft" }).addTo(map);

    var tiles = {
      street: L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 20, maxNativeZoom: 19,
        attribution: "&copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap contributors</a>"
      }),
      satellite: L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 20, maxNativeZoom: 18, attribution: "Imagery &copy; Esri"
      })
    };
    var currentStyle = "street";
    tiles.street.addTo(map);

    // VIT Chennai's campus outline remains visible when the remote map tiles
    // are slow or unavailable. The coordinates come from OSM way 336095563.
    L.polygon(INIT.boundary, {
      color: "#4F8A4D",
      weight: 2.5,
      opacity: 0.95,
      fillColor: "#76B96E",
      fillOpacity: 0.68,
      attribution: "VIT Chennai campus boundary &copy; <a href='https://www.openstreetmap.org/copyright'>OpenStreetMap contributors</a>"
    }).addTo(map);

    var tileErrors = 0;
    function onTileError() {
      tileErrors++;
      if (tileErrors === 4) showNotice("Map imagery needs an internet connection. Pins still work.");
    }
    tiles.street.on("tileerror", onTileError);
    tiles.satellite.on("tileerror", onTileError);

    var pinLayer = L.layerGroup().addTo(map);
    var markers = {};
    var data = {};
    var selectedId = null;
    var userMarker = null, userCircle = null, userLatLng = null, line = null;

    function pinIcon(place, selected) {
      var c = INIT.categories[place.cat] || { color: "#174EA6", emoji: "📍" };
      var cls = "pin" + (place.approx ? " approx" : "") + (selected ? " sel" : "");
      return L.divIcon({
        className: "pin-wrap",
        html: '<div class="' + cls + '" style="background:' + c.color + '"><span>' + c.emoji + '</span></div>',
        iconSize: [34, 34], iconAnchor: [17, 17]
      });
    }

    function refreshLabels() {
      map.getContainer().classList.toggle("show-labels", map.getZoom() >= 17.5);
    }
    map.on("zoomend", refreshLabels);

    function refreshLine() {
      if (line) { map.removeLayer(line); line = null; }
      var place = selectedId && data[selectedId];
      if (!userLatLng || !place) return;
      var target = L.latLng(place.lat, place.lng);
      if (userLatLng.distanceTo(target) > 3000) return;
      line = L.polyline([userLatLng, target], {
        color: "#1A73E8", weight: 3, opacity: 0.85, dashArray: "6 8", interactive: false
      }).addTo(map);
    }

    function paintSelection() {
      Object.keys(markers).forEach(function (id) {
        markers[id].setIcon(pinIcon(data[id], id === selectedId));
        markers[id].setZIndexOffset(id === selectedId ? 1000 : 0);
      });
      refreshLine();
    }

    function fitAll(animate) {
      var ids = Object.keys(data);
      if (!ids.length) return;
      if (ids.length === 1) {
        map.setView([data[ids[0]].lat, data[ids[0]].lng], 18, { animate: !!animate });
        return;
      }
      var bounds = L.latLngBounds(ids.map(function (id) { return [data[id].lat, data[id].lng]; }));
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 18, animate: !!animate });
    }

    function setPlaces(list, fit) {
      pinLayer.clearLayers();
      markers = {}; data = {};
      list.forEach(function (place) {
        data[place.id] = place;
        var marker = L.marker([place.lat, place.lng], { icon: pinIcon(place, false), keyboard: false });
        marker.bindTooltip(place.name, {
          permanent: true, direction: "bottom", offset: [0, 15], className: "pin-label", interactive: false
        });
        marker.on("click", function () {
          selectedId = place.id;
          paintSelection();
          send({ type: "select", id: place.id });
        });
        marker.addTo(pinLayer);
        markers[place.id] = marker;
      });
      if (selectedId && !data[selectedId]) selectedId = null;
      paintSelection();
      if (fit) fitAll(false);
      refreshLabels();
    }

    function setUser(user) {
      if (!user) {
        if (userMarker) { map.removeLayer(userMarker); userMarker = null; }
        if (userCircle) { map.removeLayer(userCircle); userCircle = null; }
        userLatLng = null; refreshLine();
        return;
      }
      userLatLng = L.latLng(user.lat, user.lng);
      var radius = Math.min(user.acc || 0, 2000);
      if (!userMarker) {
        userCircle = L.circle(userLatLng, { radius: radius, color: "#1A73E8", weight: 1, fillColor: "#1A73E8", fillOpacity: 0.12, interactive: false }).addTo(map);
        userMarker = L.marker(userLatLng, {
          icon: L.divIcon({ className: "me-wrap", html: '<div class="me"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }),
          zIndexOffset: 2000, interactive: false, keyboard: false
        }).addTo(map);
      } else {
        userMarker.setLatLng(userLatLng);
        userCircle.setLatLng(userLatLng);
        userCircle.setRadius(radius);
      }
      refreshLine();
    }

    function flyWithOffset(lat, lng, zoom, offsetY) {
      var z = Math.max(map.getZoom(), zoom);
      var point = map.project([lat, lng], z).add([0, offsetY || 0]);
      map.flyTo(map.unproject(point, z), z, { duration: 0.6 });
    }

    function setStyle(style) {
      if (style === currentStyle || !tiles[style]) return;
      map.removeLayer(tiles[currentStyle]);
      tiles[style].addTo(map);
      tiles[style].bringToBack();
      currentStyle = style;
    }

    function handle(cmd) {
      if (!cmd) return;
      switch (cmd.type) {
        case "places": setPlaces(cmd.places || [], !!cmd.fit); break;
        case "select": selectedId = cmd.id && data[cmd.id] ? cmd.id : null; paintSelection(); break;
        case "user": setUser(cmd.user); break;
        case "style": setStyle(cmd.style); break;
        case "focus":
          if (cmd.target === "place" && cmd.id && data[cmd.id]) {
            flyWithOffset(data[cmd.id].lat, data[cmd.id].lng, 18, 90);
          } else if (cmd.target === "user" && userLatLng) {
            flyWithOffset(userLatLng.lat, userLatLng.lng, 18, 0);
          } else if (cmd.target === "fit") {
            fitAll(true);
          }
          break;
      }
    }

    window.__vitCmd = function (json) {
      try { handle(typeof json === "string" ? JSON.parse(json) : json); }
      catch (e) { send({ type: "error", message: String(e && e.message || e) }); }
    };
    window.addEventListener("message", function (event) {
      var cmd = event && event.data && event.data.__vitCmd;
      if (cmd) window.__vitCmd(cmd);
    });

    map.on("click", function () {
      if (selectedId) { selectedId = null; paintSelection(); }
      send({ type: "select", id: null });
    });
    map.on("contextmenu", function (e) {
      send({ type: "longpress", lat: e.latlng.lat, lng: e.latlng.lng });
    });

    refreshLabels();
    send({ type: "ready" });
  }

  loadScript(
    ["https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js",
     "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"],
    function () { try { start(); } catch (e) { fail(String(e && e.message || e)); } },
    function () { fail("Map library could not be downloaded"); }
  );

  function fail(message) {
    document.getElementById("fatal").style.display = "flex";
    send({ type: "error", message: message });
  }
})();
</script>
</body>
</html>`;
}
