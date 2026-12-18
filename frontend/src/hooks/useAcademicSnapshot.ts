import { useState, useEffect, useCallback, useRef } from "react";

import {
  AcademicSnapshot,
  AcademicSource,
  getAcademicSnapshot,
} from "../services/academicApi";

import {
  getSession,
  subscribeToSession,
} from "../services/authApi";

export function useAcademicSnapshot(
  semesterId: string,
  source: AcademicSource = "student_import"
) {
  const [snapshot, setSnapshot] =
    useState<AcademicSnapshot | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const generation = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++generation.current;
    const session = getSession();

    setSnapshot(null);
    setRevision(0);
    setError("");

    if (!session || !semesterId.trim()) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const result = await getAcademicSnapshot(
        semesterId,
        source
      );

      if (
        requestId !== generation.current ||
        getSession()?.accessToken !== session.accessToken
      ) {
        return;
      }

      setSnapshot(result?.snapshot ?? null);
      setRevision(result?.revision ?? 0);

    } catch {
      if (requestId === generation.current) {
        setError("Unable to load academic records.");
      }

    } finally {
      if (requestId === generation.current) {
        setLoading(false);
      }
    }
  }, [semesterId, source]);

  useEffect(() => {
    const unsubscribe = subscribeToSession(() => {
      generation.current++;
      setSnapshot(null);
      setRevision(0);
      setError("");
      setLoading(false);
    });

    void refresh();

    return () => {
      generation.current++;
      unsubscribe();
    };
  }, [refresh]);

  return {
    snapshot,
    loading,
    error,
    revision,
    refresh,
  };
}