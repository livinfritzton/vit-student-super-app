/**
 * VIT Chennai campus locations used by Services → Facilities → Campus Map.
 *
 * Only buildings / areas are listed here (academic blocks, hostels, offices,
 * food spots, sports, services, landmarks) — NOT the rooms inside a block.
 * Room-level search stays in Academics → Academic Blocks.
 *
 * Where do the coordinates come from?
 *   They are NOT an official VIT survey. Each pin is the average of the points
 *   published by several independent public campus-map datasets (OpenStreetMap
 *   based listings and student campus-map projects). Pins that only one source
 *   knew about, or where the sources disagreed by more than ~80 m, are marked
 *   `approximate: true` and show an "approximate location" note in the app.
 *
 * How to correct a pin:
 *   1. Open Campus Map and long-press (or right-click on web) exactly on the
 *      building — the app shows that point's latitude / longitude.
 *   2. Put those numbers into the matching entry below and remove
 *      `approximate: true`.
 *
 * To add a place, add a new object to CAMPUS_PLACES with a unique `id`.
 */

export type PlaceCategoryId =
  | "academic"
  | "hostel"
  | "office"
  | "food"
  | "sports"
  | "services"
  | "landmark";

export interface PlaceCategory {
  id: PlaceCategoryId;
  label: string;
  /** Short label used on the filter chips. */
  chip: string;
  emoji: string;
  color: string;
}

export interface CampusPlace {
  id: string;
  name: string;
  category: PlaceCategoryId;
  latitude: number;
  longitude: number;
  description: string;
  /** Extra words that make the search box find this place. */
  keywords: string;
  /** True when the coordinates come from a single source or sources disagree. */
  approximate?: boolean;
}

export const PLACE_CATEGORIES: PlaceCategory[] = [
  { id: "academic", label: "Academic Blocks & Library", chip: "Academic", emoji: "🎓", color: "#2563EB" },
  { id: "hostel", label: "Hostels", chip: "Hostels", emoji: "🏠", color: "#16A34A" },
  { id: "office", label: "Offices", chip: "Offices", emoji: "🏢", color: "#7C3AED" },
  { id: "food", label: "Canteens & Food", chip: "Food", emoji: "🍴", color: "#EA580C" },
  { id: "sports", label: "Sports", chip: "Sports", emoji: "⚽", color: "#DC2626" },
  { id: "services", label: "Campus Services", chip: "Services", emoji: "🏥", color: "#0891B2" },
  { id: "landmark", label: "Gates & Landmarks", chip: "Landmarks", emoji: "📍", color: "#B7791F" },
];

export const CATEGORY_BY_ID: Record<PlaceCategoryId, PlaceCategory> =
  PLACE_CATEGORIES.reduce((acc, category) => {
    acc[category.id] = category;
    return acc;
  }, {} as Record<PlaceCategoryId, PlaceCategory>);

/** Approximate centre of the campus (used to tell if you are on campus). */
export const CAMPUS_CENTER = { latitude: 12.8423, longitude: 80.1546 };

export const CAMPUS_PLACES: CampusPlace[] = [
  // ── academic ──────────────────────────────────────────────
  {
    id: "ab1",
    name: "Academic Block 1 (AB1)",
    category: "academic",
    latitude: 12.843652,
    longitude: 80.153435,
    description: "Lecture halls, labs and faculty rooms. Find rooms under Academics → Academic Blocks.",
    keywords: "AB1 academic block classes lecture nethaji",
  },
  {
    id: "ab2",
    name: "Academic Block 2 (AB2)",
    category: "academic",
    latitude: 12.842867,
    longitude: 80.156481,
    description: "Lecture halls, labs and faculty rooms. Find rooms under Academics → Academic Blocks.",
    keywords: "AB2 academic block classes lecture",
  },
  {
    id: "ab3",
    name: "Academic Block 3 (AB3)",
    category: "academic",
    latitude: 12.843510,
    longitude: 80.154725,
    description: "Lecture halls, labs and faculty rooms. Find rooms under Academics → Academic Blocks.",
    keywords: "AB3 academic block classes lecture kamaraj",
  },
  {
    id: "ab4",
    name: "Academic Block 4 (AB4)",
    category: "academic",
    latitude: 12.843449,
    longitude: 80.155940,
    description: "Lecture halls, labs and faculty rooms. Find rooms under Academics → Academic Blocks.",
    keywords: "AB4 academic block classes lecture",
  },
  {
    id: "ab5",
    name: "Academic Block 5 (AB5)",
    category: "academic",
    latitude: 12.841054,
    longitude: 80.156223,
    description: "Additional academic block (AB5).",
    keywords: "AB5 academic block classes",
  },
  {
    id: "delta",
    name: "Delta Block",
    category: "academic",
    latitude: 12.841206,
    longitude: 80.156013,
    description: "Academic building (Delta Block).",
    keywords: "delta block academic classes",
  },
  {
    id: "alpha",
    name: "Alpha Block",
    category: "academic",
    latitude: 12.841493,
    longitude: 80.156626,
    description: "Academic building (Alpha Block).",
    keywords: "alpha block academic classes",
    approximate: true,
  },
  {
    id: "library",
    name: "Central Library",
    category: "academic",
    latitude: 12.841009,
    longitude: 80.154017,
    description: "Central Library, close to the VIT pond and the Gazebo.",
    keywords: "library books reading study",
  },

  // ── hostel ──────────────────────────────────────────────
  {
    id: "hostel-a",
    name: "A Block Hostel",
    category: "hostel",
    latitude: 12.844515,
    longitude: 80.152501,
    description: "Boys' hostel. Mess, laundry and timings: Services → Hostels.",
    keywords: "hostel boys residence dorm a block",
  },
  {
    id: "hostel-b",
    name: "B Block Hostel",
    category: "hostel",
    latitude: 12.842055,
    longitude: 80.156845,
    description: "Girls' hostel. Mess, laundry and timings: Services → Hostels.",
    keywords: "hostel girls residence dorm b block",
    approximate: true,
  },
  {
    id: "hostel-c",
    name: "C Block Hostel",
    category: "hostel",
    latitude: 12.843071,
    longitude: 80.157439,
    description: "Girls' hostel. Mess, laundry and timings: Services → Hostels.",
    keywords: "hostel girls residence dorm c block",
  },
  {
    id: "hostel-d",
    name: "D Block Hostel (D1 & D2)",
    category: "hostel",
    latitude: 12.843785,
    longitude: 80.151816,
    description: "Boys' hostel (D1 and D2 wings). Mess, laundry and timings: Services → Hostels.",
    keywords: "hostel boys residence dorm d block d1 d2",
  },
  {
    id: "hostel-e",
    name: "E Block Hostel",
    category: "hostel",
    latitude: 12.845407,
    longitude: 80.158709,
    description: "Girls' hostel. Mess, laundry and timings: Services → Hostels.",
    keywords: "hostel girls residence dorm e block",
    approximate: true,
  },
  {
    id: "hostel-f",
    name: "F Block Hostel (Freshers)",
    category: "hostel",
    latitude: 12.844735,
    longitude: 80.160818,
    description: "Freshers' boys' hostel. Mess, laundry and timings: Services → Hostels.",
    keywords: "hostel boys freshers first year residence dorm f block",
    approximate: true,
  },

  // ── office ──────────────────────────────────────────────
  {
    id: "admin",
    name: "Administrative Block",
    category: "office",
    latitude: 12.840719,
    longitude: 80.153883,
    description: "Administrative offices. The V.O.C Auditorium is on the 5th floor.",
    keywords: "admin administration office registrar fees",
  },
  {
    id: "transport",
    name: "Transport Office",
    category: "office",
    latitude: 12.839277,
    longitude: 80.154324,
    description: "Campus bus service and transport queries.",
    keywords: "transport bus office pass",
    approximate: true,
  },

  // ── food ──────────────────────────────────────────────
  {
    id: "gazebo",
    name: "Gazebo Food Court",
    category: "food",
    latitude: 12.841553,
    longitude: 80.154717,
    description: "Open-air food court with several stalls. Menus: Services → Food Spots.",
    keywords: "gazebo food court canteen eat snacks juice shawarma",
  },
  {
    id: "northsq",
    name: "North Square",
    category: "food",
    latitude: 12.844144,
    longitude: 80.154128,
    description: "Food court and shops. Menus: Services → Food Spots.",
    keywords: "north square food court canteen eat shops",
  },
  {
    id: "gymkhaana",
    name: "Gym Khaana (SRRC)",
    category: "food",
    latitude: 12.843710,
    longitude: 80.152647,
    description: "SRRC Gym Khaana, the restaurant below the gymnasium.",
    keywords: "gym khaana gymkhana srrc restaurant canteen eat",
  },
  {
    id: "aavin",
    name: "EVA – Aavin Parlour",
    category: "food",
    latitude: 12.841982,
    longitude: 80.156105,
    description: "EVA – Aavin parlour: dairy, ice cream and beverages.",
    keywords: "aavin eva dairy ice cream milk shake",
    approximate: true,
  },
  {
    id: "hunger",
    name: "Hunger",
    category: "food",
    latitude: 12.844045,
    longitude: 80.152708,
    description: "Hunger – fast casual dining (an SRRC unit).",
    keywords: "hunger hungry cafe fast food canteen eat",
    approximate: true,
  },
  {
    id: "dominos",
    name: "Domino's",
    category: "food",
    latitude: 12.844190,
    longitude: 80.152860,
    description: "Domino's pizza, near Hunger.",
    keywords: "dominos domino's pizza food restaurant canteen",
    approximate: true,
  },

  // ── sports ──────────────────────────────────────────────
  {
    id: "cricket",
    name: "Cricket Ground",
    category: "sports",
    latitude: 12.842197,
    longitude: 80.154993,
    description: "Cricket ground.",
    keywords: "cricket ground sports play",
  },
  {
    id: "football",
    name: "Football Ground & Running Track",
    category: "sports",
    latitude: 12.842547,
    longitude: 80.153900,
    description: "Football ground with running track.",
    keywords: "football soccer running track jogging ground sports",
  },
  {
    id: "basketball",
    name: "Basketball Court",
    category: "sports",
    latitude: 12.842473,
    longitude: 80.153330,
    description: "Outdoor basketball court.",
    keywords: "basketball court sports play",
  },
  {
    id: "volleyball",
    name: "Volleyball Court",
    category: "sports",
    latitude: 12.842154,
    longitude: 80.153446,
    description: "Volleyball court.",
    keywords: "volleyball court sports play",
  },
  {
    id: "tennis",
    name: "Tennis Court",
    category: "sports",
    latitude: 12.843010,
    longitude: 80.153105,
    description: "Tennis court.",
    keywords: "tennis court sports play",
  },
  {
    id: "handball",
    name: "Handball Court",
    category: "sports",
    latitude: 12.842462,
    longitude: 80.153053,
    description: "Handball court.",
    keywords: "handball court sports play",
    approximate: true,
  },
  {
    id: "pool",
    name: "Swimming Pool",
    category: "sports",
    latitude: 12.840890,
    longitude: 80.156431,
    description: "Swimming pool.",
    keywords: "swimming pool swim sports",
  },
  {
    id: "gym",
    name: "VIT Gymnasium & Indoor Sports",
    category: "sports",
    latitude: 12.843580,
    longitude: 80.152587,
    description: "VIT Gymnasium and indoor sports complex.",
    keywords: "gym gymnasium fitness workout indoor sports table tennis",
  },

  // ── services ──────────────────────────────────────────────
  {
    id: "health",
    name: "Health Centre",
    category: "services",
    latitude: 12.841569,
    longitude: 80.156588,
    description: "Campus health centre.",
    keywords: "health centre center hospital doctor medical clinic emergency",
  },
  {
    id: "bank",
    name: "Indian Bank & ATM",
    category: "services",
    latitude: 12.844692,
    longitude: 80.153629,
    description: "Indian Bank branch and ATM, near North Square.",
    keywords: "bank atm cash money indian bank",
  },
  {
    id: "vmart",
    name: "V-Mart",
    category: "services",
    latitude: 12.844638,
    longitude: 80.153691,
    description: "Grocery and daily-needs store.",
    keywords: "v-mart vmart grocery store shop supermarket",
  },
  {
    id: "courier",
    name: "Courier Point",
    category: "services",
    latitude: 12.841207,
    longitude: 80.152993,
    description: "Courier pickup point.",
    keywords: "courier parcel post delivery",
    approximate: true,
  },
  {
    id: "guesthouse",
    name: "Guest House",
    category: "services",
    latitude: 12.842416,
    longitude: 80.152554,
    description: "Guest house for visitors.",
    keywords: "guest house visitors stay parents",
  },
  {
    id: "parking",
    name: "Student Parking",
    category: "services",
    latitude: 12.841331,
    longitude: 80.153069,
    description: "Student parking for bikes and cars.",
    keywords: "parking bike car vehicle",
  },

  // ── landmark ──────────────────────────────────────────────
  {
    id: "maingate",
    name: "Main Gate",
    category: "landmark",
    latitude: 12.840675,
    longitude: 80.153179,
    description: "Main entrance and security gate.",
    keywords: "main gate entrance exit security",
  },
  {
    id: "gate2",
    name: "2nd Gate",
    category: "landmark",
    latitude: 12.838775,
    longitude: 80.154452,
    description: "Second gate of the campus.",
    keywords: "second gate 2nd gate entrance exit",
    approximate: true,
  },
  {
    id: "mgaud",
    name: "Mahatma Gandhi Auditorium",
    category: "landmark",
    latitude: 12.839549,
    longitude: 80.155110,
    description: "Mahatma Gandhi Auditorium – seats about 2,500.",
    keywords: "mg auditorium mahatma gandhi events",
  },
  {
    id: "clock",
    name: "Clock Tower",
    category: "landmark",
    latitude: 12.841239,
    longitude: 80.154675,
    description: "Clock tower, a campus landmark near the Gazebo.",
    keywords: "clock tower landmark",
  },
  {
    id: "pond",
    name: "VIT Pond",
    category: "landmark",
    latitude: 12.840066,
    longitude: 80.153900,
    description: "VIT pond, near the Library and the Administrative Block.",
    keywords: "pond lake water landmark",
    approximate: true,
  },
];

// ─────────────────────────────── helpers ───────────────────────────────

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Straight-line distance in metres (haversine). */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.max(5, Math.round(meters / 5) * 5)} m`;
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km`;
}

/** Walking time at roughly 4.8 km/h. Returns null for long distances. */
export function walkingMinutes(meters: number): number | null {
  if (meters > 3000) return null;
  return Math.max(1, Math.round(meters / 80));
}

export function directionsUrl(place: Coordinates): string {
  return (
    "https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=" +
    `${place.latitude},${place.longitude}`
  );
}

export function matchesQuery(place: CampusPlace, query: string): boolean {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [
    place.name,
    place.description,
    place.keywords,
    CATEGORY_BY_ID[place.category].label,
  ]
    .join(" ")
    .toLowerCase();
  // Every typed word must match the START of a word (so "atm" finds "ATM"
  // but not "Mahatma"). A trailing "s" is optional: "hostels" finds "hostel".
  return words.every((word) => {
    const variants = word.length > 3 && word.endsWith("s") ? [word, word.slice(0, -1)] : [word];
    return variants.some((variant) => {
      const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(^|[^a-z0-9])${escaped}`).test(haystack);
    });
  });
}
