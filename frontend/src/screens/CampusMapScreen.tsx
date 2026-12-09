import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";

import { CampusMapView } from "../components/CampusMapView";
import type { FocusRequest, MapStyleId } from "../components/campusMapTypes";
import {
  CAMPUS_CENTER,
  CAMPUS_PLACES,
  CATEGORY_BY_ID,
  CampusPlace,
  PLACE_CATEGORIES,
  PlaceCategoryId,
  directionsUrl,
  distanceMeters,
  formatDistance,
  matchesQuery,
  walkingMinutes,
} from "../data/campusLocations";
import { useUserLocation } from "../hooks/useUserLocation";
import { colors } from "../theme";

type ViewMode = "map" | "list";
type CategoryFilter = PlaceCategoryId | "all";

/** Further than this from the campus centre = "you are not on campus". */
const OFF_CAMPUS_METERS = 1500;

export function CampusMapScreen({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<ViewMode>("map");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyleId>("street");
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [pickedPoint, setPickedPoint] = useState<string | null>(null);
  const [mapError, setMapError] = useState("");

  const focusSeq = useRef(0);
  const pickedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gps = useUserLocation();

  const requestFocus = useCallback(
    (target: FocusRequest["target"], placeId?: string) => {
      focusSeq.current += 1;
      setFocus({ seq: focusSeq.current, target, placeId });
    },
    []
  );

  useEffect(
    () => () => {
      if (pickedTimer.current) clearTimeout(pickedTimer.current);
    },
    []
  );

  const filtered = useMemo(
    () =>
      CAMPUS_PLACES.filter(
        (place) =>
          (category === "all" || place.category === category) &&
          matchesQuery(place, query)
      ),
    [category, query]
  );

  // Keep the selection valid when the filters hide the selected place.
  useEffect(() => {
    if (selectedId && !filtered.some((place) => place.id === selectedId)) {
      setSelectedId(null);
    }
  }, [filtered, selectedId]);

  const selectedPlace = useMemo(
    () => CAMPUS_PLACES.find((place) => place.id === selectedId) ?? null,
    [selectedId]
  );

  const distances = useMemo(() => {
    const result: Record<string, number> = {};
    if (gps.location) {
      for (const place of CAMPUS_PLACES) result[place.id] = distanceMeters(gps.location, place);
    }
    return result;
  }, [gps.location]);

  const listPlaces = useMemo(() => {
    const copy = [...filtered];
    if (gps.location) {
      copy.sort((a, b) => distances[a.id] - distances[b.id]);
    } else {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    }
    return copy;
  }, [filtered, gps.location, distances]);

  const distanceToCampus = gps.location ? distanceMeters(gps.location, CAMPUS_CENTER) : null;
  const offCampus = distanceToCampus !== null && distanceToCampus > OFF_CAMPUS_METERS;

  const handleSelect = useCallback((id: string | null) => {
    setSelectedId(id);
  }, []);

  const handleLongPress = useCallback((latitude: number, longitude: number) => {
    setPickedPoint(`${latitude.toFixed(6)}, ${longitude.toFixed(6)}`);
    if (pickedTimer.current) clearTimeout(pickedTimer.current);
    pickedTimer.current = setTimeout(() => setPickedPoint(null), 8000);
  }, []);

  async function handleLocate() {
    if (gps.status === "active") {
      requestFocus("user");
      return;
    }
    const ok = await gps.start();
    if (ok) requestFocus("user");
  }

  function openPlaceOnMap(place: CampusPlace) {
    setMode("map");
    setSelectedId(place.id);
    requestFocus("place", place.id);
  }

  function openDirections(place: CampusPlace) {
    Linking.openURL(directionsUrl(place)).catch(() => {
      setMapError("Couldn't open the maps app for directions.");
    });
  }

  function openSettings() {
    if (Platform.OS === "web") return;
    Linking.openSettings().catch(() => {});
  }

  const accuracyLow = gps.status === "active" && (gps.location?.accuracy ?? 0) > 80;

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable accessibilityLabel="Go back" onPress={onBack} style={styles.backButton}>
          <Feather name="arrow-left" size={21} color={colors.primary} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>Campus Map</Text>
          <Text style={styles.subtitle}>
            VIT Chennai · {filtered.length} {filtered.length === 1 ? "place" : "places"}
          </Text>
        </View>
        <View style={styles.segment}>
          {(["map", "list"] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityLabel={value === "map" ? "Show map" : "Show list"}
              onPress={() => setMode(value)}
              style={[styles.segmentItem, mode === value && styles.segmentItemActive]}
            >
              <Feather
                name={value === "map" ? "map" : "list"}
                size={16}
                color={mode === value ? "#FFFFFF" : colors.muted}
              />
            </Pressable>
          ))}
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Feather name="search" size={18} color={colors.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search blocks, hostels, canteens, sports..."
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          returnKeyType="search"
        />
        {query.length > 0 && (
          <Pressable accessibilityLabel="Clear search" onPress={() => setQuery("")}>
            <Feather name="x-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>

      {/* Category chips */}
      <View style={styles.chipsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <Chip label="All" active={category === "all"} onPress={() => setCategory("all")} />
          {PLACE_CATEGORIES.map((item) => (
            <Chip
              key={item.id}
              label={`${item.emoji} ${item.chip}`}
              active={category === item.id}
              onPress={() => setCategory(item.id)}
            />
          ))}
        </ScrollView>
      </View>

      {/* GPS / info banners */}
      {gps.status === "requesting" && (
        <View style={[styles.banner, styles.bannerInfo]}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.bannerText}>Finding your location…</Text>
        </View>
      )}
      {(gps.status === "denied" || gps.status === "unavailable" || gps.status === "error") && (
        <View style={[styles.banner, styles.bannerWarn]}>
          <Feather name="alert-triangle" size={16} color={colors.amber} />
          <Text style={styles.bannerText}>
            {gps.message}
            {gps.status === "denied" && Platform.OS === "web"
              ? " Allow location for this site in your browser settings, then tap the locate button."
              : ""}
          </Text>
          {gps.status === "denied" && Platform.OS !== "web" ? (
            <Pressable onPress={openSettings} style={styles.bannerAction}>
              <Text style={styles.bannerActionText}>Settings</Text>
            </Pressable>
          ) : (
            <Pressable onPress={handleLocate} style={styles.bannerAction}>
              <Text style={styles.bannerActionText}>Retry</Text>
            </Pressable>
          )}
        </View>
      )}
      {gps.status === "active" && offCampus && distanceToCampus !== null && (
        <View style={[styles.banner, styles.bannerInfo]}>
          <Feather name="info" size={16} color={colors.primary} />
          <Text style={styles.bannerText}>
            You're about {formatDistance(distanceToCampus)} from campus. Distances are straight-line.
          </Text>
        </View>
      )}
      {accuracyLow && !offCampus && (
        <View style={[styles.banner, styles.bannerInfo]}>
          <Feather name="info" size={16} color={colors.primary} />
          <Text style={styles.bannerText}>
            GPS accuracy is about ±{Math.round(gps.location?.accuracy ?? 0)} m. Step outdoors for a better fix.
          </Text>
        </View>
      )}
      {!!mapError && (
        <View style={[styles.banner, styles.bannerWarn]}>
          <Feather name="alert-triangle" size={16} color={colors.amber} />
          <Text style={styles.bannerText}>{mapError}</Text>
          <Pressable onPress={() => setMapError("")} style={styles.bannerAction}>
            <Text style={styles.bannerActionText}>OK</Text>
          </Pressable>
        </View>
      )}

      {/* Map (stays mounted so it keeps its position when you switch to the list) */}
      <View style={styles.body}>
        <View style={styles.mapFrame}>
          <CampusMapView
            places={filtered}
            selectedId={selectedId}
            userLocation={gps.location}
            mapStyle={mapStyle}
            focus={focus}
            onSelect={handleSelect}
            onLongPress={handleLongPress}
            onMapError={setMapError}
          />

          {/* Map buttons */}
          <View style={styles.mapButtons} pointerEvents="box-none">
            <MapButton
              icon="layers"
              label={mapStyle === "street" ? "Switch to satellite" : "Switch to street map"}
              active={mapStyle === "satellite"}
              onPress={() => setMapStyle((current) => (current === "street" ? "satellite" : "street"))}
            />
            <MapButton icon="maximize" label="Show all places" onPress={() => requestFocus("fit")} />
            <MapButton
              icon="crosshair"
              label="Show my location"
              active={gps.status === "active"}
              busy={gps.status === "requesting"}
              onPress={handleLocate}
            />
          </View>

          {pickedPoint && (
            <View style={styles.pickedPoint}>
              <Feather name="map-pin" size={14} color="#FFFFFF" />
              <Text style={styles.pickedPointText}>{pickedPoint}</Text>
            </View>
          )}

          {/* Selected place card */}
          {selectedPlace && mode === "map" && (
            <PlaceCard
              place={selectedPlace}
              distance={distances[selectedPlace.id]}
              onClose={() => setSelectedId(null)}
              onDirections={() => openDirections(selectedPlace)}
            />
          )}
        </View>

        {/* List view (drawn over the map) */}
        {mode === "list" && (
          <View style={styles.listOverlay}>
            <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.listHint}>
                {gps.status === "active"
                  ? "Sorted by distance from you"
                  : "Sorted A–Z · tap the locate button on the map to sort by distance"}
              </Text>
              {listPlaces.length === 0 ? (
                <Text style={styles.emptyText}>No places match your search.</Text>
              ) : (
                listPlaces.map((place) => (
                  <PlaceRow
                    key={place.id}
                    place={place}
                    distance={distances[place.id]}
                    onPress={() => openPlaceOnMap(place)}
                  />
                ))
              )}
            </ScrollView>
          </View>
        )}

        {mode === "map" && filtered.length === 0 && (
          <View style={styles.emptyOverlay} pointerEvents="none">
            <Text style={styles.emptyOverlayText}>No places match your search.</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function MapButton({
  icon,
  label,
  onPress,
  active,
  busy,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  onPress: () => void;
  active?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.mapButton, pressed && styles.pressed]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <Feather name={icon} size={20} color={active ? "#1A73E8" : colors.text} />
      )}
    </Pressable>
  );
}

function DistanceText({ meters }: { meters: number | undefined }) {
  if (meters === undefined) return null;
  const minutes = walkingMinutes(meters);
  return (
    <Text style={styles.distance}>
      {formatDistance(meters)}
      {minutes !== null ? ` · ${minutes} min walk` : ""}
    </Text>
  );
}

function PlaceRow({
  place,
  distance,
  onPress,
}: {
  place: CampusPlace;
  distance: number | undefined;
  onPress: () => void;
}) {
  const category = CATEGORY_BY_ID[place.category];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={[styles.rowIcon, { backgroundColor: `${category.color}22` }]}>
        <Text style={styles.rowEmoji}>{category.emoji}</Text>
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{place.name}</Text>
        <Text style={styles.rowSubtitle}>{category.label}</Text>
        <DistanceText meters={distance} />
      </View>
      <Feather name="chevron-right" size={18} color={colors.muted} />
    </Pressable>
  );
}

function PlaceCard({
  place,
  distance,
  onClose,
  onDirections,
}: {
  place: CampusPlace;
  distance: number | undefined;
  onClose: () => void;
  onDirections: () => void;
}) {
  const category = CATEGORY_BY_ID[place.category];
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={[styles.rowIcon, { backgroundColor: `${category.color}22` }]}>
          <Text style={styles.rowEmoji}>{category.emoji}</Text>
        </View>
        <View style={styles.rowText}>
          <Text style={styles.cardTitle}>{place.name}</Text>
          <Text style={[styles.cardCategory, { color: category.color }]}>{category.label}</Text>
        </View>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.cardClose}>
          <Feather name="x" size={18} color={colors.muted} />
        </Pressable>
      </View>

      <Text style={styles.cardDescription}>{place.description}</Text>
      <DistanceText meters={distance} />

      {place.approximate && (
        <View style={styles.approxNote}>
          <Feather name="alert-circle" size={13} color={colors.amber} />
          <Text style={styles.approxText}>
            Approximate location — the pin may be a little off.
          </Text>
        </View>
      )}

      <Pressable
        onPress={onDirections}
        style={({ pressed }) => [styles.directionsButton, pressed && styles.pressed]}
      >
        <Feather name="navigation" size={16} color="#FFFFFF" />
        <Text style={styles.directionsText}>Get directions</Text>
      </Pressable>
    </View>
  );
}

const FILL = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.75 },

  header: {
    paddingHorizontal: 20, paddingTop: 13, paddingBottom: 6,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  backButton: {
    width: 39, height: 39, borderRadius: 12, backgroundColor: colors.paleBlue,
    alignItems: "center", justifyContent: "center",
  },
  headerText: { flex: 1 },
  title: { color: colors.text, fontSize: 21, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 11, marginTop: 3 },
  segment: {
    flexDirection: "row", backgroundColor: colors.surface, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border, padding: 3, gap: 3,
  },
  segmentItem: {
    width: 36, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center",
  },
  segmentItemActive: { backgroundColor: colors.primary },

  searchContainer: {
    marginHorizontal: 20, marginTop: 8, marginBottom: 10, paddingHorizontal: 13,
    height: 47, borderRadius: 12, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", gap: 10,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 14, outlineStyle: "none" } as any,

  chipsWrapper: { height: 44 },
  chips: { paddingHorizontal: 20, gap: 8, alignItems: "center" },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  chipTextActive: { color: "#FFFFFF" },

  banner: {
    marginHorizontal: 20, marginBottom: 8, paddingHorizontal: 12, paddingVertical: 9,
    borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 9,
  },
  bannerInfo: { backgroundColor: colors.paleBlue },
  bannerWarn: { backgroundColor: colors.paleAmber },
  bannerText: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 17 },
  bannerAction: {
    paddingHorizontal: 11, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.surface,
  },
  bannerActionText: { color: colors.primary, fontSize: 12, fontWeight: "800" },

  body: { flex: 1 },
  mapFrame: {
    flex: 1, marginHorizontal: 12, marginBottom: 10, borderRadius: 16,
    overflow: "hidden", borderWidth: 1, borderColor: colors.border, backgroundColor: "#E9EEF5",
  },
  mapButtons: { position: "absolute", top: 10, right: 10, gap: 8 },
  mapButton: {
    width: 42, height: 42, borderRadius: 12, backgroundColor: colors.surface,
    alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border,
    shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  pickedPoint: {
    position: "absolute", top: 10, left: 56, right: 62, paddingHorizontal: 11, paddingVertical: 8,
    borderRadius: 12, backgroundColor: "rgba(23,36,58,0.9)", flexDirection: "row",
    alignItems: "center", gap: 7,
  },
  pickedPointText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700", flexShrink: 1 },

  card: {
    position: "absolute", left: 10, right: 10, bottom: 10, padding: 14, borderRadius: 16,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
  cardCategory: { fontSize: 11, fontWeight: "700", marginTop: 3 },
  cardClose: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: colors.background,
    alignItems: "center", justifyContent: "center",
  },
  cardDescription: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 10 },
  distance: { color: colors.primary, fontSize: 12, fontWeight: "700", marginTop: 6 },
  approxNote: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  approxText: { flex: 1, color: colors.amber, fontSize: 11, lineHeight: 15 },
  directionsButton: {
    marginTop: 12, height: 44, borderRadius: 12, backgroundColor: colors.primary,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  directionsText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },

  listOverlay: { ...FILL, backgroundColor: colors.background },
  listContent: { paddingHorizontal: 20, paddingBottom: 30 },
  listHint: { color: colors.muted, fontSize: 11, marginBottom: 10 },
  row: {
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border,
    padding: 12, marginBottom: 9, flexDirection: "row", alignItems: "center", gap: 12,
  },
  rowIcon: { width: 44, height: 44, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  rowEmoji: { fontSize: 20 },
  rowText: { flex: 1 },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: "800" },
  rowSubtitle: { color: colors.muted, fontSize: 11, marginTop: 3 },
  emptyText: { color: colors.muted, textAlign: "center", paddingVertical: 35, fontSize: 13 },
  emptyOverlay: {
    ...FILL, alignItems: "center", justifyContent: "center",
  },
  emptyOverlayText: {
    backgroundColor: "rgba(255,255,255,0.92)", color: colors.muted, fontSize: 13,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, overflow: "hidden",
  },
});
