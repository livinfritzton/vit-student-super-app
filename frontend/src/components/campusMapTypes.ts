import type { CampusPlace } from "../data/campusLocations";

export type MapStyleId = "street" | "satellite";

export interface UserLocation {
  latitude: number;
  longitude: number;
  /** Horizontal accuracy in metres, when the device reports it. */
  accuracy: number | null;
}

/** Ask the map to move. `seq` changes on every request so repeats still fire. */
export interface FocusRequest {
  seq: number;
  target: "place" | "user" | "fit";
  placeId?: string;
}

export interface CampusMapViewProps {
  places: CampusPlace[];
  selectedId: string | null;
  userLocation: UserLocation | null;
  mapStyle: MapStyleId;
  focus: FocusRequest | null;
  onSelect: (id: string | null) => void;
  onLongPress?: (latitude: number, longitude: number) => void;
  onMapError?: (message: string) => void;
}

/** Commands sent from React Native / the browser into the Leaflet page. */
export type MapCommand =
  | {
      type: "places";
      fit: boolean;
      places: {
        id: string;
        name: string;
        cat: string;
        lat: number;
        lng: number;
        approx: boolean;
      }[];
    }
  | { type: "select"; id: string | null }
  | { type: "user"; user: { lat: number; lng: number; acc: number | null } | null }
  | { type: "style"; style: MapStyleId }
  | { type: "focus"; target: "place" | "user" | "fit"; id?: string };

/** Events sent from the Leaflet page back out. */
export type MapEvent =
  | { type: "ready" }
  | { type: "select"; id: string | null }
  | { type: "longpress"; lat: number; lng: number }
  | { type: "error"; message: string };
