export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
] as const;

export type Day = typeof DAYS[number];

export type CourseType = "Theory" | "Lab";

export type TimetableCourse = {
  groupId?: string;
  credits?: number;
  id: string;
  name: string;
  code: string;
  faculty: string;
  room: string;
  type: CourseType;
  slots: string[];
  color: string;
};

export type SlotSession = {
  day: Day;
  slot: string;
  start: string;
  end: string;
  type: CourseType;
};

export type TimetableSession = SlotSession & {
  course: TimetableCourse;
};

export const THEORY_TIMES = [
  ["08:00", "08:50"],
  ["08:55", "09:45"],
  ["09:50", "10:40"],
  ["10:45", "11:35"],
  ["11:40", "12:30"],
  ["12:35", "13:25"],
  ["14:00", "14:50"],
  ["14:55", "15:45"],
  ["15:50", "16:40"],
  ["16:45", "17:35"],
  ["17:40", "18:30"],
  ["18:35", "19:25"],
];

export const LAB_TIMES = [
  ["08:00", "08:50"],
  ["08:50", "09:40"],
  ["09:50", "10:40"],
  ["10:40", "11:30"],
  ["11:40", "12:30"],
  ["12:30", "13:20"],
  ["14:00", "14:50"],
  ["14:50", "15:40"],
  ["15:50", "16:40"],
  ["16:40", "17:30"],
  ["17:40", "18:30"],
  ["18:30", "19:20"],
];

export const THEORY_GRID = [
  ["A1","F1","D1","TB1","TG1","S11",
   "A2","F2","D2","TB2","TG2","S3"],

  ["B1","G1","E1","TC1","TAA1","",
   "B2","G2","E2","TC2","TAA2","S1"],

  ["C1","A1","F1","TD1","TBB1","",
   "C2","A2","F2","TD2","TBB2","S4"],

  ["D1","B1","G1","TE1","TCC1","",
   "D2","B2","G2","TE2","TCC2","S2"],

  ["E1","C1","TA1","TF1","TDD1","S15",
   "E2","C2","TA2","TF2","TDD2",""],
];

export const LAB_GRID = DAYS.map((_, dayIndex) =>
  Array.from(
    { length: 12 },
    (_, period) => `L${dayIndex * 6 + (period % 6) + (period >= 6 ? 30 : 0) + 1}`
  )
);

export const ALL_SESSIONS: SlotSession[] = [];

DAYS.forEach((day, dayIndex) => {
  THEORY_GRID[dayIndex].forEach((slot, index) => {
    if (slot) {
      ALL_SESSIONS.push({
        day,
        slot,
        start: THEORY_TIMES[index][0],
        end: THEORY_TIMES[index][1],
        type: "Theory",
      });
    }
  });

  LAB_GRID[dayIndex].forEach((slot, index) => {
    ALL_SESSIONS.push({
      day,
      slot,
      start: LAB_TIMES[index][0],
      end: LAB_TIMES[index][1],
      type: "Lab",
    });
  });
});

export const THEORY_SLOTS = [
  ...new Set(
    ALL_SESSIONS
      .filter(s => s.type === "Theory")
      .map(s => s.slot)
  ),
].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

export const LAB_SLOTS = Array.from(
  { length: 60 },
  (_, index) => `L${index + 1}`
);

export const COURSE_COLORS = [
  "#2563EB",
  "#16A34A",
  "#9333EA",
  "#EA580C",
  "#0891B2",
  "#DB2777",
  "#4F46E5",
  "#CA8A04",
];

export function getSlotSessions(
  slots: string[],
  type: CourseType
): SlotSession[] {
  const selected = new Set(
    slots.map(slot => slot.trim().toUpperCase())
  );

  return ALL_SESSIONS.filter(
    session =>
      session.type === type &&
      selected.has(session.slot)
  );
}

export function generateTimetable(
  courses: TimetableCourse[]
): TimetableSession[] {
  return courses
    .flatMap(course =>
      getSlotSessions(course.slots, course.type)
        .map(session => ({
          ...session,
          course,
        }))
    )
    .sort((a, b) =>
      DAYS.indexOf(a.day) - DAYS.indexOf(b.day) ||
      a.start.localeCompare(b.start)
    );
}

export function getDaySessions(
  courses: TimetableCourse[],
  day: Day
): TimetableSession[] {
  return generateTimetable(courses)
    .filter(session => session.day === day);
}

export function detectClashes(
  courses: TimetableCourse[]
) {
  const sessions = generateTimetable(courses);

  const clashes: {
    first: TimetableSession;
    second: TimetableSession;
  }[] = [];

  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      const a = sessions[i];
      const b = sessions[j];

      if (
        a.day === b.day &&
        a.start < b.end &&
        b.start < a.end
      ) {
        clashes.push({
          first: a,
          second: b,
        });
      }
    }
  }

  return clashes;
}

export function formatTime(time: string): string {
  const [hour, minute] = time.split(":").map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

export function getToday(): Day | null {
  const day = new Date().getDay();

  return day >= 1 && day <= 5
    ? DAYS[day - 1]
    : null;
}

export function mergeLabSessions(
  sessions: TimetableSession[]
): TimetableSession[] {
  const merged: TimetableSession[] = [];

  const sorted = [...sessions].sort((a, b) =>
    DAYS.indexOf(a.day) - DAYS.indexOf(b.day) ||
    a.start.localeCompare(b.start)
  );

  for (const session of sorted) {
    const previous = merged[merged.length - 1];

    if (
      previous &&
      previous.type === "Lab" &&
      session.type === "Lab" &&
      previous.day === session.day &&
      previous.course.id === session.course.id &&
      previous.course.room === session.course.room &&
      previous.end === session.start
    ) {
      previous.end = session.end;
      previous.slot += " + " + session.slot;
    } else {
      merged.push({ ...session });
    }
  }

  return merged;
}