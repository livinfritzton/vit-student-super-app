import { Platform } from "react-native";
import Constants from "expo-constants";

const hostUri = Constants.expoConfig?.hostUri;
const devHost = hostUri?.split(":")[0];

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === "web"
    ? "http://127.0.0.1:8000"
    : `http://${devHost || "127.0.0.1"}:8000`);

export interface CampusRecord {
  id: number;
  record_id: string;
  name: string;
  category?: string | null;
  description?: string | null;
  location?: string | null;
  opening_hours?: unknown;
  contact?: unknown;
  verification_status?: string | null;
  source?: unknown;
  raw_record: Record<string, unknown>;
}

export interface CampusRecordList {
  total: number;
  skip: number;
  limit: number;
  returned: number;
  records: CampusRecord[];
}

export interface TransportRoute {
  route_no: number;
  route_name: string;
  bus_type: string;
  stops_count: number;
}

export interface TransportRouteList {
  total: number;
  routes: TransportRoute[];
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`);

  if (!response.ok) {
    let message = `API request failed (${response.status})`;

    try {
      const body = await response.json();
      message = body.detail || message;
    } catch {
      // Keep the original error message.
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export async function getCampusRecords(
  search = ""
): Promise<CampusRecordList> {
  const params = new URLSearchParams();
  params.set("limit", "100");

  if (search.trim()) {
    params.set("search", search.trim());
  }

  return request<CampusRecordList>(
    `/campus/records?${params.toString()}`
  );
}

export async function getTransportRoutes(
  search = "",
  busType = ""
): Promise<TransportRouteList> {
  const params = new URLSearchParams();

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (busType) {
    params.set("bus_type", busType);
  }

  const query = params.toString();

  return request<TransportRouteList>(
    `/transport/routes${query ? `?${query}` : ""}`
  );
}

export interface AcademicRoom {
  room: string | null;
  name: string;
}

export interface AcademicFloor {
  floor: string;
  rooms: AcademicRoom[];
}

export interface AcademicLandmark {
  name: string;
  location: string | null;
}

export interface AcademicBlock {
  id: string;
  name: string;
  landmarks: AcademicLandmark[];
  floors: AcademicFloor[];
}

export interface AcademicBlocksResponse {
  campus: string;
  source: string;
  verification_status: string;
  blocks: AcademicBlock[];
}

export interface AcademicSearchResult {
  block: string;
  floor?: string;
  room?: string | null;
  name: string;
  location?: string | null;
  type: "room" | "landmark";
}

export interface AcademicSearchResponse {
  total: number;
  results: AcademicSearchResult[];
}

export async function getAcademicBlocks(): Promise<AcademicBlocksResponse> {
  return request<AcademicBlocksResponse>("/academic-blocks");
}

export async function getAcademicBlock(
  blockId: string
): Promise<AcademicBlock> {
  return request<AcademicBlock>(
    `/academic-blocks/${encodeURIComponent(blockId)}`
  );
}

export async function searchAcademicBlocks(
  query: string
): Promise<AcademicSearchResponse> {
  return request<AcademicSearchResponse>(
    `/academic-blocks/search?q=${encodeURIComponent(query)}`
  );
}
