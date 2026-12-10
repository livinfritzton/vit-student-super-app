import {
  AuthError,
  authenticatedRequest,
  requireSession,
} from "./authApi";

import {
  createStudentStorage,
} from "./studentStorage";

type CollectionName = "grades" | "marks" | "schedule";

interface CollectionResponse<T> {
  configured: boolean;
  revision: number;
  records: T[];
}

export function createAcademicCollection<T>(
  name: CollectionName
) {
  const owner = requireSession();
  const storage = createStudentStorage();

  const path = `/examination/${name}`;
  const cacheKey = `@vitss/remote/${name}/v1`;

  function assertOwner() {
    const current = requireSession();

    if (
      current.student.id !== owner.student.id ||
      current.accessToken !== owner.accessToken
    ) {
      throw new AuthError("Student session changed.", 401);
    }
  }

  function validate(
    data: CollectionResponse<T>
  ): CollectionResponse<T> {
    if (
      !data ||
      !Array.isArray(data.records) ||
      !Number.isInteger(data.revision) ||
      data.revision < 0 ||
      typeof data.configured !== "boolean"
    ) {
      throw new Error("Invalid academic API response.");
    }

    return data;
  }

  async function cache(
    data: CollectionResponse<T>
  ) {
    assertOwner();

    try {
      await storage.setItem(
        cacheKey,
        JSON.stringify(data)
      );
    } catch {
      // Cache failure must not invalidate a server response.
    }

    assertOwner();
  }

  async function readOnline():
    Promise<CollectionResponse<T>> {

    assertOwner();

    const data = validate(
      await authenticatedRequest<CollectionResponse<T>>(
        path,
        { method: "GET" }
      )
    );

    assertOwner();
    await cache(data);

    return data;
  }

  async function read():
    Promise<T[]> {

    try {
      return (await readOnline()).records;
    } catch (error) {
      assertOwner();

      if (error instanceof AuthError) {
        throw error;
      }

      const raw = await storage.getItem(cacheKey);

      assertOwner();

      if (raw === null) throw error;

      return validate(JSON.parse(raw)).records;
    }
  }

  async function save(
    records: T[],
    revision: number
  ): Promise<T[]> {

    assertOwner();

    const data = validate(
      await authenticatedRequest<CollectionResponse<T>>(
        path,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            records,
            revision,
          }),
        }
      )
    );

    assertOwner();
    await cache(data);

    return data.records;
  }

  return {
    read,
    readOnline,
    save,
  };
}
