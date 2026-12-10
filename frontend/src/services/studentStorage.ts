import AsyncStorage from "@react-native-async-storage/async-storage";
import { requireSession } from "./authApi";

const PREFIX = "@vitss/student";

export interface StudentStorageScope {
  readonly studentId: string;
  readonly getItem: (key: string) => Promise<string | null>;
  readonly setItem: (key: string, value: string) => Promise<void>;
  readonly removeItem: (key: string) => Promise<void>;
  readonly getAllKeys: () => Promise<string[]>;
}

function validateKey(key: string): string {
  const normalized = key.trim();

  if (!normalized) {
    throw new Error("Storage key cannot be empty.");
  }

  return normalized;
}

export function createStudentStorage(): StudentStorageScope {
  const owner = requireSession();
  const studentId = owner.student.id;
  const accessToken = owner.accessToken;

  const prefix =
    `${PREFIX}/${encodeURIComponent(studentId)}/`;

  function assertOwner(): void {
    const current = requireSession();

    if (
      current.student.id !== studentId ||
      current.accessToken !== accessToken
    ) {
      throw new Error(
        "Storage access blocked: active student session changed."
      );
    }
  }

  function scopedKey(key: string): string {
    return prefix + encodeURIComponent(validateKey(key));
  }

  return {
    studentId,

    async getItem(key: string): Promise<string | null> {
      assertOwner();

      const value = await AsyncStorage.getItem(
        scopedKey(key)
      );

      assertOwner();

      return value;
    },

    async setItem(
      key: string,
      value: string
    ): Promise<void> {
      assertOwner();

      await AsyncStorage.setItem(
        scopedKey(key),
        value
      );

      assertOwner();
    },

    async removeItem(key: string): Promise<void> {
      assertOwner();

      await AsyncStorage.removeItem(
        scopedKey(key)
      );

      assertOwner();
    },

    async getAllKeys(): Promise<string[]> {
      assertOwner();

      const keys = await AsyncStorage.getAllKeys();

      assertOwner();

      return keys
        .filter((key) => key.startsWith(prefix))
        .map((key) =>
          decodeURIComponent(key.slice(prefix.length))
        );
    },
  };
}

export async function readStudentJSON<T>(
  key: string,
  fallback: T
): Promise<T> {
  const storage = createStudentStorage();

  const raw = await storage.getItem(key);

  if (raw === null) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(
      "Stored student data is invalid."
    );
  }
}

export async function writeStudentJSON<T>(
  key: string,
  value: T
): Promise<void> {
  const storage = createStudentStorage();

  const serialized = JSON.stringify(value);

  if (serialized === undefined) {
    throw new Error("Value cannot be serialized.");
  }

  await storage.setItem(key, serialized);
}
