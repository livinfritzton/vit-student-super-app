import { StudentProfile } from "../services/authApi";
import { ForumScreen } from "./ForumScreen";
import { getFoodTiming, getFoodTimingLabel } from "../data/foodTimings";
import React, { useEffect, useMemo, useState } from "react";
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

import { EbookLibraryScreen } from "./EbookLibraryScreen";
import { SportsScreen } from "./SportsScreen";
import { CampusMapScreen } from "./CampusMapScreen";
import { ClubFinderScreen } from "./ClubFinderScreen";
import { FAQScreen } from "./FAQScreen";
import { ScreenHeader } from "../components/ScreenHeader";
import {
  CampusRecord,
  TransportRoute,
  getCampusRecords,
  getTransportRoutes,
} from "../services/api";
import { colors } from "../theme";
import { findBusRouteDetail, BusRouteDetail, BUS_ROUTE_DETAILS } from "../data/busRouteDetails";

type Section = "home" | "transport" | "hostels" | "food" | "facilities" | "faq" | "forum" | "ebooks" | "sports" | "campusMap" | "clubs";

const FOOD_PATTERN =
  /cafe|canteen|restaurant|food|dairy|aavin|ice cream|beverage|menu counter|shawarma|juice|snack|hunger|parlour/i;

const HOSTEL_PATTERN =
  /hostel|mess|laundry|counselling room|hostel shop/i;

const EXCLUDED_PATTERN = /fitness|sports facility|gymnasium|hostel gym/i;

function rawData(record: CampusRecord): Record<string, any> {
  return record.raw_record && typeof record.raw_record === "object"
    ? record.raw_record
    : {};
}

function getOpeningHours(record: CampusRecord): unknown {
  if (record.opening_hours) return record.opening_hours;
  const raw = rawData(record);
  return raw.opening_hours ?? raw.timings ?? raw.operating_hours ??
    raw.business_hours ?? null;
}

function getDisplayName(record: CampusRecord): string {
  return record.name
    .replace(/\s*\(Unit of.*$/i, "")
    .replace(/\s*\(operated under.*$/i, "")
    .trim();
}

function isExcluded(record: CampusRecord): boolean {
  return EXCLUDED_PATTERN.test(`${record.category ?? ""} ${record.name}`);
}

function isTransportRecord(record: CampusRecord): boolean {
  return /transport|bus routes directory/i.test(
    `${record.category ?? ""} ${record.name}`
  );
}

function isFoodRecord(record: CampusRecord): boolean {
  if (isExcluded(record) || isTransportRecord(record)) return false;
  if (/mess|hostel shop/i.test(record.name)) return false;
  return FOOD_PATTERN.test(`${record.category ?? ""} ${record.name}`);
}

function isHostelRecord(record: CampusRecord): boolean {
  if (isExcluded(record) || isTransportRecord(record)) return false;
  return HOSTEL_PATTERN.test(`${record.category ?? ""} ${record.name}`) ||
    /^CAMPUS-(00[1-9]|010|012|013)$/.test(record.record_id);
}

function getMenuData(record: CampusRecord): unknown {
  const raw = rawData(record);
  const menuKeys = [
    "price_information", "menu", "menu_items", "food_menu",
    "food_items", "menu_details", "price_list", "items",
  ];
  for (const key of menuKeys) {
    if (raw[key] !== undefined && raw[key] !== null) return raw[key];
  }
  return null;
}

function formatLabel(value: string): string {
  return value.replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatText(value: string): string {
  return value.replace(/â¹|â‚¹/g, "₹");
}

function ValueRows({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (value === null || value === undefined || value === "") return null;

  if (Array.isArray(value)) {
    return (
      <View style={{ gap: 7 }}>
        {value.map((item, index) => (
          <View key={index} style={styles.menuLine}>
            <Text style={styles.menuBullet}>•</Text>
            <View style={{ flex: 1 }}>
              {typeof item === "object" && item !== null
                ? <ValueRows value={item} depth={depth + 1} />
                : <Text style={styles.menuValue}>{formatText(String(item))}</Text>}
            </View>
          </View>
        ))}
      </View>
    );
  }

  if (typeof value === "object") {
    return (
      <View style={{ gap: 9 }}>
        {Object.entries(value as Record<string, unknown>).map(([key, child]) => {
          if (child === null || child === undefined || child === "") return null;
          return (
            <View key={key} style={styles.menuGroup}>
              <Text style={[
                styles.menuGroupTitle,
                depth > 0 && styles.nestedMenuTitle,
              ]}>
                {formatLabel(key)}
              </Text>
              <ValueRows value={child} depth={depth + 1} />
            </View>
          );
        })}
      </View>
    );
  }

  return <Text style={styles.menuValue}>{formatText(String(value))}</Text>;
}

function HoursDisplay({ value }: { value: unknown }) {
  if (!value) return <Text style={styles.mutedText}>Timings not available</Text>;
  if (typeof value === "object") return <ValueRows value={value} />;
  return <Text style={styles.detailText}>{String(value)}</Text>;
}

function SectionTile({
  title, subtitle, icon, color, onPress,
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.sectionTile, pressed && styles.pressed]}
    >
      <View style={[styles.tileIcon, { backgroundColor: `${color}15` }]}>
        <Feather name={icon} size={27} color={color} />
      </View>
      <View style={styles.tileTextContainer}>
        <Text style={styles.tileTitle}>{title}</Text>
        <Text style={styles.tileSubtitle}>{subtitle}</Text>
      </View>
      <Feather name="chevron-right" size={19} color={colors.muted} />
    </Pressable>
  );
}

function FoodGrid({ records, onSelect }: { records: CampusRecord[]; onSelect: (record: CampusRecord) => void }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 }}>
    {records.map(record => <Pressable key={record.record_id} onPress={() => onSelect(record)} style={({pressed}) => [styles.card, { width: "48%", alignItems: "center", justifyContent: "center", minHeight: 150, marginBottom: 0, gap: 10 }, pressed && styles.pressed]}>
      <View style={[styles.tileIcon, { backgroundColor: "#FFF0DF" }]}><Feather name="coffee" size={26} color="#EA580C" /></View>
      <Text style={[styles.cardTitle, { textAlign: "center", fontSize: 14 }]}>{getDisplayName(record)}</Text>
      <View style={{ alignItems: "center", gap: 4 }}>
  <Feather name="clock" size={14} color={colors.primary} />
  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "700", textAlign: "center" }}>
    {getFoodTimingLabel(record.name)}
  </Text>
  <Text style={{ color: colors.muted, fontSize: 10, textAlign: "center" }}>
    {getFoodTiming(record.name)?.note ?? ""}
  </Text>
</View>
      <Feather name="chevron-right" size={16} color={colors.primary} />
    </Pressable>)}
  </View>;
}

type MenuEntry = { name: string; value: string };
function menuGroups(value: unknown): { title: string; items: MenuEntry[] }[] {
  const groups: { title: string; items: MenuEntry[] }[] = [];
  function walk(node: unknown, path: string[]) {
    if (node == null || node === "") return;
    if (typeof node === "object") {
      if (Array.isArray(node)) {
        node.forEach(item => walk(item, path));
      } else {
        Object.entries(node).forEach(([key, child]) => walk(child, [...path, key]));
      }
      return;
    }
    const title = path.length > 1 ? path.slice(0, -1).map(formatLabel).join(" / ") : "Menu";
    let group = groups.find(g => g.title === title);
    if (!group) { group = { title, items: [] }; groups.push(group); }
    group.items.push({ name: path[path.length - 1] || "Item", value: formatText(String(node)) });
  }
  walk(value, []);
  return groups;
}

function FoodDetail({ record, onBack }: { record: CampusRecord; onBack: () => void }) {
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const groups = useMemo(() => menuGroups(getMenuData(record)), [record]);
  const term = query.trim().toLowerCase();
  const filtered = groups.map(group => ({ ...group, items: group.items.filter(item => !term || `${group.title} ${item.name} ${item.value}`.toLowerCase().includes(term)) })).filter(group => group.items.length);
  return <View style={styles.screen}>
    <View style={styles.sectionHeader}>
      <Pressable onPress={onBack} style={styles.backButton}><Feather name="arrow-left" size={21} color={colors.primary} /></Pressable>
      <View style={styles.sectionHeaderText}><Text style={styles.sectionTitle}>{getDisplayName(record)}</Text><Text style={styles.sectionSubtitle}>Menu & timings</Text></View>
    </View>
    <View style={styles.searchContainer}>
      <Feather name="search" size={18} color={colors.muted} />
      <TextInput style={styles.searchInput} placeholder="Search menu..." placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} />
      {!!query && <Pressable onPress={() => setQuery("")}><Feather name="x-circle" size={18} color={colors.muted} /></Pressable>}
    </View>
    <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
      <View style={styles.card}><View style={styles.infoHeading}><Feather name="clock" size={16} color={colors.primary} /><Text style={styles.infoHeadingText}>Opening hours</Text></View><View style={styles.infoContent}><HoursDisplay value={getFoodTiming(record.name) ? getFoodTimingLabel(record.name) : getOpeningHours(record)} />
<Text style={[styles.mutedText, { marginTop: 6 }]}>
  {getFoodTiming(record.name)?.note ?? ""}
</Text>
</View></View>
      {filtered.length === 0 && <Text style={styles.emptyText}>{term ? "No matching items." : "Menu information not available"}</Text>}
      {filtered.map(group => <View key={group.title} style={styles.card}>
        <Pressable onPress={() => setCollapsed(prev => ({ ...prev, [group.title]: !prev[group.title] }))} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={[styles.cardTitle, { flex: 1 }]}>{group.title}</Text><Feather name={!term && collapsed[group.title] ? "chevron-down" : "chevron-up"} size={18} color={colors.muted} />
        </Pressable>
        {(!!term || !collapsed[group.title]) && group.items.map((item, index) => <View key={index} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 12, borderTopWidth: 1, borderColor: colors.border, marginTop: index === 0 ? 10 : 0 }}>
          <Text style={[styles.detailText, { flex: 1 }]}>{item.name}</Text><Text style={{ color: colors.primary, fontSize: 13, fontWeight: "700", maxWidth: "45%", textAlign: "right" }}>{/^\d+(\.\d+)?$/.test(item.value) ? `₹${item.value}` : item.value}</Text>
        </View>)}
      </View>)}
    </ScrollView>
  </View>;
}

function GeneralCard({ record }: { record: CampusRecord }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{record.name}</Text>
      {!!record.description && (
        <Text style={styles.description}>{record.description}</Text>
      )}
      {!!record.location && (
        <View style={styles.detailRow}>
          <Feather name="map-pin" size={15} color={colors.primary} />
          <Text style={styles.detailText}>{record.location}</Text>
        </View>
      )}
      {!!getOpeningHours(record) && (
        <View style={styles.detailRow}>
          <Feather name="clock" size={15} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <HoursDisplay value={getOpeningHours(record)} />
          </View>
        </View>
      )}
    </View>
  );
}

function RouteCard({
  route,
  onPress,
}: {
  route: TransportRoute;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.routeCard, pressed && styles.pressed]}
    >
      <View style={styles.routeNumber}>
        <Text style={styles.routeNumberText}>{route.route_no}</Text>
      </View>
      <View style={styles.routeInfo}>
        <Text style={styles.routeName}>{route.route_name}</Text>
        <Text style={styles.routeStops}>{route.stops_count} stops</Text>
      </View>
      <View style={[
        styles.busBadge,
        route.bus_type?.toUpperCase() === "AC" ? styles.acBadge : styles.nonAcBadge,
      ]}>
        <Text style={[
          styles.busBadgeText,
          route.bus_type?.toUpperCase() === "AC" ? styles.acText : styles.nonAcText,
        ]}>
          {route.bus_type}
        </Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.muted} />
    </Pressable>
  );
}

function RouteDetailView({
  route,
  detail,
  onBack,
}: {
  route: TransportRoute;
  detail: BusRouteDetail | undefined;
  onBack: () => void;
}) {
  return (
    <View style={styles.screen}>
      <View style={styles.sectionHeader}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Feather name="arrow-left" size={21} color={colors.primary} />
        </Pressable>
        <View style={styles.sectionHeaderText}>
          <Text style={styles.sectionTitle}>Route {route.route_no}</Text>
          <Text style={styles.sectionSubtitle}>{route.route_name}</Text>
        </View>
      </View>

      <View style={styles.routeDetailSummary}>
        <View style={{ flex: 1 }}>
          <Text style={styles.routeDetailName}>{route.route_name}</Text>
          <Text style={styles.routeDetailMeta}>
            {detail ? `${detail.stops.length} boarding points` : "Stop details unavailable"}
          </Text>
        </View>
        <View style={[
          styles.busBadge,
          route.bus_type?.toUpperCase() === "AC" ? styles.acBadge : styles.nonAcBadge,
        ]}>
          <Text style={[
            styles.busBadgeText,
            route.bus_type?.toUpperCase() === "AC" ? styles.acText : styles.nonAcText,
          ]}>
            {route.bus_type}
          </Text>
        </View>
      </View>

      <View style={styles.stopHeading}>
        <Text style={styles.resultsTitle}>Boarding points</Text>
        <Text style={styles.resultsCount}>2026–27</Text>
      </View>

      {!detail ? (
        <View style={styles.centerState}>
          <Feather name="alert-circle" size={32} color={colors.amber} />
          <Text style={styles.errorTitle}>Stop details unavailable</Text>
          <Text style={styles.stateText}>
            No matching route details were found in the supplied 2026–27 data.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.stopList}
          showsVerticalScrollIndicator={false}
        >
          {detail.stops.map((stop, index) => (
            <View key={`${stop.stop_no}-${index}`} style={styles.stopRow}>
              <View style={styles.stopTimeline}>
                <View style={styles.stopNumberCircle}>
                  <Text style={styles.stopNumberText}>{stop.stop_no}</Text>
                </View>
                {index < detail.stops.length - 1 && <View style={styles.stopConnector} />}
              </View>
              <View style={styles.stopInfo}>
                <Text style={styles.stopName}>{stop.name}</Text>
                <Text style={styles.stopTime}>{stop.time}</Text>
              </View>
              <Feather name="clock" size={16} color={colors.primary} />
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

type HostelBlock = {
  block: string;
  gender: "Boys" | "Girls";
  rooms: string;
  attendance: string;
  amenities: string[];
  mess: string;
  laundry: string;
  nightMess?: string;
};

const HOSTELS: HostelBlock[] = [
  { block: "A", gender: "Boys", rooms: "2-bed, 3-bed, 4-bed", attendance: "Main gate in-time: 09:00 PM; Attendance: 09:15 PM–10:15 PM", amenities: ["Study rooms", "Indoor games", "Ground-floor mess", "Night canteen"], mess: "Veg, Non-Veg, Special & Paid Mess — Ground Floor", laundry: "Ground Floor", nightMess: "Ground Floor — 10:00 PM–12:00 AM" },
  { block: "B", gender: "Girls", rooms: "2-bed, 3-bed, 4-bed", attendance: "In-time: 08:00 PM; Attendance: 08:30 PM–09:30 PM", amenities: ["Study rooms", "Shuttle court access", "Night mess"], mess: "Veg, Non-Veg & Special Mess — Ground Floor", laundry: "In-hostel", nightMess: "Ground Floor — 10:00 PM–12:00 AM" },
  { block: "C", gender: "Girls", rooms: "2-bed, 4-bed", attendance: "In-time: 08:00 PM", amenities: ["Study rooms", "Gyms", "Vending machines", "Night mess", "Sports facilities"], mess: "Zenith / Food Exo / Shakthi — Veg, Non-Veg, Special & Food Park", laundry: "In-hostel", nightMess: "Ground Floor — 10:00 PM–12:00 AM" },
  { block: "D", gender: "Boys", rooms: "2-bed, 3-bed, 4-bed", attendance: "Main gate in-time: 09:00 PM; Attendance: 09:15 PM–10:15 PM", amenities: ["Apartment-style rooms", "Common study halls", "Night mess", "Sports amenities"], mess: "Veg, Non-Veg, Special & Food Park Mess — Ground Floor", laundry: "In-hostel", nightMess: "Ground Floor — 10:00 PM–12:00 AM" },
  { block: "E", gender: "Girls", rooms: "2-bed, 3-bed, 4-bed", attendance: "In-time: 08:00 PM", amenities: ["Study halls", "Indoor recreation", "Night mess", "In-house dining"], mess: "Veg, Non-Veg & Special Mess — Ground Floor", laundry: "In-hostel", nightMess: "Ground Floor — 10:00 PM–12:00 AM" },
  { block: "F", gender: "Boys", rooms: "2-bed, 3-bed, 4-bed", attendance: "09:15 PM–10:15 PM (students must be in their rooms)", amenities: ["In-house mess — Ground & First Floor", "Indoor gym — 2nd/3rd Floor", "Laundry", "Counselling"], mess: "PR Caterers — Ground Floor; SRRC Caterers — First Floor. Veg, Non-Veg & Special", laundry: "2nd Floor" },
];

function HostelDirectory({
  onBack,
  student,
}: {
  onBack: () => void;
  student: StudentProfile;
}) {
  const assignment = student.student_type === "hosteller"
    ? student.hostel_assignment
    : null;

  const assignedHostel = HOSTELS.find(
    hostel => hostel.block === assignment?.hostel_block
  );

  const [selected, setSelected] = useState<HostelBlock | null>(null);
  const details = selected ? [
    { title: "Rooms", value: `${selected.rooms} (AC & Non-AC)` },
    { title: "Attendance & In-time", value: selected.attendance },
    { title: "Facilities", value: selected.amenities },
    { title: "Mess", value: selected.mess },
    { title: "Working day mess timings", value: ["Breakfast: 07:00 AM–09:00 AM", "Lunch: 12:00 PM–02:00 PM", "Snacks: 05:00 PM–06:30 PM", "Dinner: 07:00 PM–09:00 PM"] },
    { title: "Weekend & holiday mess timings", value: ["Breakfast: 07:30 AM–09:30 AM", "Lunch: 12:30 PM–02:30 PM", "Snacks: 05:00 PM–06:30 PM", "Dinner: 07:00 PM–09:00 PM"] },
    ...(selected.nightMess ? [{ title: "Night mess / canteen", value: selected.nightMess }] : []),
    { title: "Hostel shop", value: ["Ground Floor", "Weekdays: 09:00 AM–08:00 PM", "Weekends: 10:00 AM–03:00 PM"] },
    { title: "Chota Dhobi laundry", value: [selected.laundry, "Bag giving: 09:00 AM–02:00 PM", "Bag receiving: 03:00 PM–06:00 PM", "Sunday holiday"] },
    { title: "Counselling room", value: ["Ground Floor", "Daily: 08:30 PM–10:30 PM"] },
    { title: "Outside food delivery", value: "Allowed until 08:00 PM" },
  ] : [];
  return (
    <View style={styles.screen}>
      <View style={styles.sectionHeader}>
        <Pressable accessibilityLabel="Go back" onPress={() => selected ? setSelected(null) : onBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={21} color={colors.primary} />
        </Pressable>
        <View style={styles.sectionHeaderText}>
          <Text style={styles.sectionTitle}>{selected ? `${selected.block} Block` : "Hostels"}</Text>
          <Text style={styles.sectionSubtitle}>{selected ? `${selected.gender}' Hostel` : "6 residential blocks"}</Text>
        </View>
      </View>
      <ScrollView key={selected?.block ?? "directory"} contentContainerStyle={styles.homeContent} showsVerticalScrollIndicator={false}>

        {!selected && assignment && (
          <View style={{
            backgroundColor: "#16845B",
            borderRadius: 20,
            padding: 20,
            marginBottom: 20,
            gap: 14,
          }}>
            <View style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}>
              <Text style={{
                color: "#D1FAE5",
                fontSize: 13,
                fontWeight: "800",
                letterSpacing: 1,
              }}>
                MY HOSTEL
              </Text>

              <Feather
                name="home"
                size={26}
                color="#FFFFFF"
              />
            </View>

            <Text style={{
              color: "#FFFFFF",
              fontSize: 30,
              fontWeight: "800",
            }}>
              {assignment.hostel_block} Block
            </Text>

            <Text style={{
              color: "#D1FAE5",
              fontSize: 13,
            }}>
              {student.name} | {student.registration_number}
            </Text>

            <View style={{
              height: 1,
              backgroundColor: "#57AD8D",
            }} />

            <View style={{
              flexDirection: "row",
              flexWrap: "wrap",
              rowGap: 18,
            }}>
              {[
                ["Room number", assignment.room_number],
                ["Floor", assignment.floor == null
                  ? null
                  : assignment.floor === 0
                    ? "Ground Floor"
                    : `Floor ${assignment.floor}`],
                ["Room type", assignment.room_type],
                ["Mess type", assignment.mess_type],
              ].map(([label, value]) => (
                <View key={label} style={{
                  width: "50%",
                  paddingRight: 10,
                  gap: 5,
                }}>
                  <Text style={{
                    color: "#D1FAE5",
                    fontSize: 12,
                  }}>
                    {label}
                  </Text>

                  <Text style={{
                    color: "#FFFFFF",
                    fontSize: 19,
                    fontWeight: "800",
                  }}>
                    {value ?? "Not assigned"}
                  </Text>
                </View>
              ))}
            </View>

            {assignedHostel && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelected(assignedHostel)}
                style={{
                  backgroundColor: "#FFFFFF",
                  borderRadius: 13,
                  padding: 14,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                }}
              >
                <Text style={{
                  color: "#106344",
                  fontSize: 14,
                  fontWeight: "800",
                }}>
                  View my hostel
                </Text>

                <Feather
                  name="arrow-right"
                  size={18}
                  color="#106344"
                />
              </Pressable>
            )}

            {student.is_demo && (
              <Text style={{
                color: "#D1FAE5",
                fontSize: 11,
              }}>
                Synthetic demo room and mess assignment.
                Not an official hostel allocation.
              </Text>
            )}
          </View>
        )}

        {!selected && (
          <Text style={[
            styles.resultsTitle,
            { marginBottom: 16 }
          ]}>
            Explore all hostel blocks
          </Text>
        )}

        {selected ? details.map(item => (
          <View key={item.title} style={styles.card}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <View style={styles.sectionDivider} />
            <ValueRows value={item.value} />
          </View>
        )) : (["Boys", "Girls"] as const).map(gender => (
          <View key={gender} style={{ marginBottom: 12 }}>
            <Text style={[styles.resultsTitle, { marginBottom: 12 }]}>{gender}' Hostels</Text>
            {HOSTELS.filter(hostel => hostel.gender === gender).map(hostel => (
              <SectionTile key={hostel.block} title={`${hostel.block} Block`} subtitle={`${hostel.rooms} · AC & Non-AC`} icon="home" color="#16A34A" onPress={() => setSelected(hostel)} />
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export function CampusScreen({ student }: { student: StudentProfile }) {
  const assignment = student.student_type === "college_bus"
    ? student.bus_assignment
    : null;

  const assignedRoutes = BUS_ROUTE_DETAILS.filter(
    route => route.route_no === assignment?.route_number
  );

  const assignedDetail = assignedRoutes.length === 1
    ? assignedRoutes[0]
    : assignedRoutes.find(route =>
        route.stops.some(stop =>
          stop.name === assignment?.boarding_point &&
          stop.time === assignment?.pickup_time
        )
      );

  const [section, setSection] = useState<Section>("home");
  const [records, setRecords] = useState<CampusRecord[]>([]);
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [selectedFood, setSelectedFood] = useState<CampusRecord | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<TransportRoute | null>(null);
  const [search, setSearch] = useState("");
  const [busType, setBusType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadRecords() {
      setLoading(true);
      setError("");
      try {
        const result = await getCampusRecords();
        if (active) setRecords(result.records);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Unable to load campus records.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadRecords();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (section !== "transport") return;
    let active = true;
    async function loadRoutes() {
      setLoading(true);
      setError("");
      try {
        const result = await getTransportRoutes(search, busType);
        if (active) {
          setRoutes(result.routes.filter((route) => route.route_no <= 110));
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Unable to load bus routes.");
      } finally {
        if (active) setLoading(false);
      }
    }
    const timer = setTimeout(loadRoutes, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [section, search, busType]);

  const visibleRecords = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter((record) => {
      if (isExcluded(record) || isTransportRecord(record)) return false;
      if (section === "food" && !isFoodRecord(record)) return false;
      if (section === "hostels" && !isHostelRecord(record)) return false;
      if (section === "facilities" && (isFoodRecord(record) || isHostelRecord(record))) return false;
      if (term && section !== "home") {
        return record.name.toLowerCase().includes(term) ||
          (record.category ?? "").toLowerCase().includes(term);
      }
      return true;
    });
  }, [records, section, search]);

  function openSection(next: Section) {
    setSelectedFood(null);
    setSelectedRoute(null);
    setSearch("");
    setBusType("");
    setError("");
    setSection(next);
  }

  function goHome() {
    setSelectedFood(null);
    setSelectedRoute(null);
    setSearch("");
    setBusType("");
    setError("");
    setSection("home");
  }

  const sectionTitles: Record<Section, string> = {
    home: "Campus Services",
    transport: "Transport",
    hostels: "Hostels",
    food: "Food Spots",
    facilities: "Facilities",
    faq: "FAQ",
    forum: "Campus Connect",
    ebooks: "E-Library",
    sports: "Sports & Recreation",
    campusMap: "Interactive Campus Map",
    clubs: "Clubs & Chapters",
  };


  if (section === "facilities") {
    return (
      <View style={styles.screen}>
        <View style={styles.sectionHeader}>
          <Pressable onPress={goHome} style={styles.backButton}>
            <Feather
              name="arrow-left"
              size={21}
              color={colors.primary}
            />
          </Pressable>

          <View style={styles.sectionHeaderText}>
            <Text style={styles.sectionTitle}>Facilities</Text>
            <Text style={styles.sectionSubtitle}>
              Explore campus facilities and resources
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.homeContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.welcomeTitle}>
            Campus Facilities
          </Text>

          <SectionTile
              title="E-Library"
              subtitle="Explore e-books and academic resources"
              icon="book-open"
              color="#4F46E5"
              onPress={() => openSection("ebooks")}
            />

          <SectionTile
              title="Sports & Recreation"
              subtitle="Explore sports and campus recreation facilities"
              icon="award"
              color="#059669"
              onPress={() => openSection("sports")}
            />

          <SectionTile
              title="Interactive Campus Map"
              subtitle="Explore buildings and campus locations"
              icon="map"
              color="#2563EB"
              onPress={() => openSection("campusMap")}
            />

          <SectionTile
              title="Clubs & Chapters"
              subtitle="Discover clubs and find your interests"
              icon="users"
              color="#9333EA"
              onPress={() => openSection("clubs")}
            />

          <Text style={[
            styles.resultsTitle,
            { marginTop: 20, marginBottom: 12 }
          ]}>
            Other campus facilities
          </Text>

          <View style={styles.searchContainer}>
            <Feather
              name="search"
              size={18}
              color={colors.muted}
            />

            <TextInput
              style={styles.searchInput}
              placeholder="Search other facilities..."
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
            />

            {!!search && (
              <Pressable onPress={() => setSearch("")}>
                <Feather
                  name="x-circle"
                  size={18}
                  color={colors.muted}
                />
              </Pressable>
            )}
          </View>

          {loading ? (
            <ActivityIndicator
              color={colors.primary}
              size="large"
            />
          ) : error ? (
            <Text style={styles.emptyText}>{error}</Text>
          ) : visibleRecords.length === 0 ? (
            <Text style={styles.emptyText}>
              No matching facilities.
            </Text>
          ) : (
            visibleRecords.map(record => (
              <GeneralCard
                key={record.record_id}
                record={record}
              />
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  if (section === "campusMap") {
    return <CampusMapScreen onBack={() => openSection("facilities")} />;
  }

  if (section === "clubs") {
    return <ClubFinderScreen onBack={() => openSection("facilities")} />;
  }

  if (section === "ebooks") {
    return <EbookLibraryScreen onBack={() => openSection("facilities")} />;
  }

  if (section === "sports") {
    return <SportsScreen onBack={() => openSection("facilities")} />;
  }

  if (section === "forum") {
    return <ForumScreen onBack={goHome} />;
  }

  if (section === "faq") {
    return <FAQScreen onBack={goHome} />;
  }

  if (section === "hostels") {
    return <HostelDirectory onBack={goHome} student={student} />;
  }

  if (section === "food" && selectedFood) {
    return <FoodDetail record={selectedFood} onBack={() => setSelectedFood(null)} />;
  }

  if (selectedRoute) {
    return (
      <RouteDetailView
        route={selectedRoute}
        detail={findBusRouteDetail(selectedRoute.route_no, selectedRoute.route_name)}
        onBack={() => setSelectedRoute(null)}
      />
    );
  }

  return (
    <View style={styles.screen}>
      {section === "home" ? (
        <>
          <ScreenHeader title="Campus Services" subtitle="Explore services at VIT Chennai" />
          <ScrollView contentContainerStyle={styles.homeContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.welcomeTitle}>Explore Services</Text>

            <Pressable
              onPress={() => setSection("forum")}
              style={{
                backgroundColor: colors.primary,
                borderRadius: 18,
                padding: 18,
                marginVertical: 10,
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
              }}
            >
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: "#FFFFFF25",
                alignItems: "center",
                justifyContent: "center",
              }}>
                <Feather
                  name="message-circle"
                  size={25}
                  color="#FFFFFF"
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={{
                  color: "#FFFFFF",
                  fontSize: 18,
                  fontWeight: "800",
                }}>
                  Campus Connect
                </Text>

                <Text style={{
                  color: "#DCEAFF",
                  fontSize: 12,
                  marginTop: 5,
                }}>
                  Student Discussion Forum
                </Text>
              </View>

              <Feather
                name="chevron-right"
                size={23}
                color="#FFFFFF"
              />
            </Pressable>
            <Text style={styles.welcomeSubtitle}>
              Choose a category to browse the campus directory.
            </Text>
            <SectionTile
              title="Transport"
              subtitle="Bus routes and AC / Non-AC details"
              icon="truck"
              color="#2563EB"
              onPress={() => openSection("transport")}
            />
            <SectionTile
              title="Hostels"
              subtitle="Hostel blocks and related services"
              icon="home"
              color="#16A34A"
              onPress={() => openSection("hostels")}
            />
            <SectionTile
              title="Food Spots"
              subtitle="Shops, timings and menus"
              icon="coffee"
              color="#EA580C"
              onPress={() => openSection("food")}
            />
            <SectionTile
              title="Facilities"
              subtitle="Other campus facilities"
              icon="map-pin"
              color="#9333EA"
              onPress={() => openSection("facilities")}
            />




            <SectionTile
              title="FAQ"
              subtitle="Frequently asked student questions"
              icon="help-circle"
              color="#0891B2"
              onPress={() => openSection("faq")}
            />
          </ScrollView>
        </>
      ) : (
        <>
          <View style={styles.sectionHeader}>
            <Pressable onPress={goHome} style={styles.backButton}>
              <Feather name="arrow-left" size={21} color={colors.primary} />
            </Pressable>
            <View style={styles.sectionHeaderText}>
              <Text style={styles.sectionTitle}>{sectionTitles[section]}</Text>
              <Text style={styles.sectionSubtitle}>VIT Chennai campus directory</Text>
            </View>
          </View>


          {section === "transport" && assignment && (
            <View style={{
              backgroundColor: colors.primary,
              borderRadius: 18,
              padding: 18,
              marginHorizontal: 16,
              marginBottom: 14,
              gap: 10,
            }}>
              <View style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}>
                <Text style={{
                  color: "#DCEAFF",
                  fontSize: 13,
                  fontWeight: "700",
                }}>MY ASSIGNED BUS</Text>
                <Feather name="truck" size={24} color="#FFFFFF" />
              </View>

              <Text style={{
                color: "#FFFFFF",
                fontSize: 28,
                fontWeight: "800",
              }}>
                Route {assignment.route_number}
              </Text>

              <Text style={{ color: "#DCEAFF", fontSize: 14 }}>
                {assignedDetail?.route_name ?? "College transport"}
                {assignedDetail ? ` - ${assignedDetail.bus_type}` : ""}
              </Text>

              {[
                ["Boarding point", assignment.boarding_point],
                ["Morning pickup", assignment.pickup_time],
                ["Evening dispersal", assignment.dispersal_time],
                ["Total stops", assignedDetail?.stops.length],
              ].map(([label, value]) => (
                <View key={label} style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  gap: 12,
                }}>
                  <Text style={{ color: "#DCEAFF", flex: 1 }}>
                    {label}
                  </Text>
                  <Text style={{
                    color: "#FFFFFF",
                    fontWeight: "700",
                    flex: 1,
                    textAlign: "right",
                  }}>
                    {value ?? "Not assigned"}
                  </Text>
                </View>
              ))}

              {assignedDetail && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSelectedRoute({
                    route_no: assignedDetail.route_no,
                    route_name: assignedDetail.route_name,
                    bus_type: assignedDetail.bus_type,
                    stops_count: assignedDetail.stops.length,
                  })}
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: 12,
                    padding: 13,
                    alignItems: "center",
                    marginTop: 4,
                  }}
                >
                  <Text style={{
                    color: colors.primary,
                    fontWeight: "800",
                  }}>View my full route</Text>
                </Pressable>
              )}

              {student.is_demo && (
                <Text style={{
                  color: "#DCEAFF",
                  fontSize: 11,
                }}>
                  Demo assignment. Dispersal time is illustrative.
                  Confirm actual timings with the transport office.
                </Text>
              )}
            </View>
          )}

          <View style={styles.searchContainer}>
            <Feather name="search" size={18} color={colors.muted} />
            <TextInput
              style={styles.searchInput}
              placeholder={
                section === "transport" ? "Search route name or number..." :
                section === "food" ? "Search food spots..." : "Search..."
              }
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")}>
                <Feather name="x-circle" size={18} color={colors.muted} />
              </Pressable>
            )}
          </View>

          {section === "transport" && (
            <View style={styles.filterRow}>
              {[
                { label: "All", value: "" },
                { label: "AC", value: "AC" },
                { label: "Non-AC", value: "Non-AC" },
              ].map((filter) => (
                <Pressable
                  key={filter.value || "all"}
                  onPress={() => setBusType(filter.value)}
                  style={[styles.filterChip, busType === filter.value && styles.selectedFilter]}
                >
                  <Text style={[
                    styles.filterText,
                    busType === filter.value && styles.selectedFilterText,
                  ]}>
                    {filter.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          <View style={styles.resultsHeading}>
            <Text style={styles.resultsTitle}>
              {section === "transport" ? "Bus Routes" : sectionTitles[section]}
            </Text>
            <Text style={styles.resultsCount}>
              {section === "transport" ? `${routes.length} routes` : `${visibleRecords.length} places`}
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.stateText}>Loading...</Text>
            </View>
          ) : error ? (
            <View style={styles.centerState}>
              <Feather name="alert-circle" size={34} color={colors.amber} />
              <Text style={styles.errorTitle}>Couldn't load data</Text>
              <Text style={styles.stateText}>{error}</Text>
            </View>
          ) : section === "transport" ? (
            <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
              {routes.length === 0 ? (
                <Text style={styles.emptyText}>No routes found.</Text>
              ) : (
                routes.map((route, index) => (
                  <RouteCard
                    key={`${route.route_no}-${route.route_name}-${index}`}
                    route={route}
                    onPress={() => setSelectedRoute(route)}
                  />
                ))
              )}
            </ScrollView>
          ) : (
            <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
              {visibleRecords.length === 0 ? (
                <Text style={styles.emptyText}>No records found.</Text>
              ) : section === "food" ? (
                <FoodGrid records={visibleRecords} onSelect={setSelectedFood} />
              ) : (
                visibleRecords.map((record) => <GeneralCard key={record.record_id} record={record} />)
              )}
            </ScrollView>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  homeContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 30 },
  welcomeTitle: { fontSize: 21, fontWeight: "800", color: colors.text },
  welcomeSubtitle: { color: colors.muted, fontSize: 13, marginTop: 5, marginBottom: 20 },
  sectionTile: {
    backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1,
    borderColor: colors.border, padding: 16, marginBottom: 13,
    flexDirection: "row", alignItems: "center", gap: 13,
  },
  pressed: { opacity: 0.75 },
  tileIcon: { width: 53, height: 53, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  tileTextContainer: { flex: 1 },
  tileTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
  tileSubtitle: { color: colors.muted, fontSize: 11, marginTop: 4 },
  sectionHeader: { paddingHorizontal: 20, paddingTop: 13, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  backButton: { width: 39, height: 39, borderRadius: 12, backgroundColor: colors.paleBlue, alignItems: "center", justifyContent: "center" },
  sectionHeaderText: { flex: 1 },
  sectionTitle: { color: colors.text, fontSize: 21, fontWeight: "800" },
  sectionSubtitle: { color: colors.muted, fontSize: 11, marginTop: 3 },
  searchContainer: {
    marginHorizontal: 20, marginTop: 8, marginBottom: 12, paddingHorizontal: 13,
    height: 47, borderRadius: 12, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", gap: 10,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 14, outlineStyle: "none" } as any,
  filterRow: { flexDirection: "row", gap: 8, paddingHorizontal: 20, marginBottom: 8 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  selectedFilter: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  selectedFilterText: { color: "#FFFFFF" },
  resultsHeading: { marginHorizontal: 20, marginTop: 9, marginBottom: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  resultsTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
  resultsCount: { color: colors.muted, fontSize: 12 },
  listContent: { paddingHorizontal: 20, paddingBottom: 30 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 15, marginBottom: 12 },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
  sectionDivider: { height: 1, backgroundColor: colors.border, marginVertical: 13 },
  infoHeading: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoHeadingText: { color: colors.text, fontSize: 13, fontWeight: "800" },
  infoContent: { marginTop: 9, paddingLeft: 24 },
  menuContent: { marginTop: 12 },
  menuGroup: { marginBottom: 8 },
  menuGroupTitle: { color: colors.text, fontSize: 13, fontWeight: "800", marginBottom: 6 },
  nestedMenuTitle: { fontSize: 12, color: colors.primary },
  menuLine: { flexDirection: "row", alignItems: "flex-start", gap: 7, marginBottom: 4 },
  menuBullet: { color: colors.primary, fontSize: 14 },
  menuValue: { color: colors.muted, fontSize: 12, lineHeight: 19 },
  mutedText: { color: colors.muted, fontSize: 12, lineHeight: 19 },
  detailRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 9 },
  detailText: { flex: 1, color: colors.text, fontSize: 12, lineHeight: 18 },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 8 },
  routeCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 13, marginBottom: 9, flexDirection: "row", alignItems: "center", gap: 12 },
  routeNumber: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.paleBlue, alignItems: "center", justifyContent: "center" },
  routeNumberText: { color: colors.primary, fontSize: 16, fontWeight: "800" },
  routeInfo: { flex: 1 },
  routeName: { color: colors.text, fontSize: 13, fontWeight: "800" },
  routeStops: { color: colors.muted, fontSize: 11, marginTop: 4 },
  busBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  acBadge: { backgroundColor: "#DBEAFE" },
  nonAcBadge: { backgroundColor: "#F1F5F9" },
  busBadgeText: { fontSize: 10, fontWeight: "800" },
  acText: { color: "#1D4ED8" },
  nonAcText: { color: "#475569" },
  routeDetailSummary: {
    marginHorizontal: 20, marginTop: 8, marginBottom: 12, padding: 16,
    borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1,
    borderColor: colors.border, flexDirection: "row", alignItems: "center", gap: 10,
  },
  routeDetailName: { color: colors.text, fontSize: 16, fontWeight: "800" },
  routeDetailMeta: { color: colors.muted, fontSize: 12, marginTop: 5 },
  stopHeading: { marginHorizontal: 20, marginTop: 8, marginBottom: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  stopList: { paddingHorizontal: 20, paddingBottom: 35 },
  stopRow: { minHeight: 76, flexDirection: "row", alignItems: "center", gap: 13 },
  stopTimeline: { width: 34, alignItems: "center", alignSelf: "stretch" },
  stopNumberCircle: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.paleBlue, alignItems: "center", justifyContent: "center", zIndex: 1 },
  stopNumberText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  stopConnector: { position: "absolute", top: 30, bottom: -1, width: 2, backgroundColor: colors.border },
  stopInfo: { flex: 1, paddingVertical: 12 },
  stopName: { color: colors.text, fontSize: 13, fontWeight: "700" },
  stopTime: { color: colors.primary, fontSize: 12, fontWeight: "700", marginTop: 5 },
  centerState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  stateText: { color: colors.muted, fontSize: 13, textAlign: "center", lineHeight: 19, marginTop: 9 },
  errorTitle: { color: colors.text, fontSize: 17, fontWeight: "800", marginTop: 12 },
  emptyText: { color: colors.muted, textAlign: "center", paddingVertical: 35, fontSize: 13 },
});

