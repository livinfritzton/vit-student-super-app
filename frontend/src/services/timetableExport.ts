import { Platform } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import {
  DAYS,
  THEORY_GRID,
  LAB_GRID,
  THEORY_TIMES,
  LAB_TIMES,
  TimetableCourse,
  generateTimetable,
} from "../data/ffcsSlots";

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeColor(color: string): string {
  return /^#[0-9a-f]{6}$/i.test(color)
    ? color
    : "#174EA6";
}

export function buildTimetableHtml(
  courses: TimetableCourse[]
): string {
  const sessions = generateTimetable(courses);

  function renderRow(
    dayIndex: number,
    type: "Theory" | "Lab"
  ): string {
    const slots = type === "Theory"
      ? THEORY_GRID[dayIndex]
      : LAB_GRID[dayIndex];

    const times = type === "Theory"
      ? THEORY_TIMES
      : LAB_TIMES;

    const daily = sessions.filter(
      s => s.day === DAYS[dayIndex] && s.type === type
    );

    let html = "";

    for (let i = 0; i < 12; i++) {
      const slot = slots[i];
      const matches = daily.filter(s => s.slot === slot);
      const session = matches[0];

      let span = 1;

      if (
        session &&
        matches.length === 1 &&
        type === "Lab"
      ) {
        while (i + span < 12) {
          const nextMatches = daily.filter(
            s => s.slot === slots[i + span]
          );

          const next = nextMatches[0];

          if (
            nextMatches.length !== 1 ||
            !next ||
            next.course.id !== session.course.id ||
            next.course.room !== session.course.room ||
            times[i + span - 1][1] !== times[i + span][0]
          ) break;

          span++;
        }
      }

      const slotLabel = slots
        .slice(i, i + span)
        .filter(Boolean)
        .join(" + ");

      if (session) {
        const color = safeColor(session.course.color);

        html += `
          <td colspan="${span}" class="occupied"
            style="background:${color}18;border-color:${color}">
            <strong style="color:${color}">
              ${escapeHtml(session.course.code || session.course.name)}
            </strong>
            <div>${escapeHtml(slotLabel)}</div>
            <div>${escapeHtml(session.course.room || "-")}</div>
            ${matches.length > 1
              ? '<div class="warning">Slot conflict</div>'
              : ""}
          </td>
        `;
      } else {
        html += `
          <td class="empty">
            ${escapeHtml(slot || "-")}
          </td>
        `;
      }

      i += span - 1;
    }

    return html;
  }

  const headers = THEORY_TIMES.map((time, i) => `
    <th>
      <strong>P${i + 1}</strong>
      <div>T: ${time.join("-")}</div>
      <div>L: ${LAB_TIMES[i].join("-")}</div>
    </th>
  `).join("");

  const rows = DAYS.map((day, index) => `
    <tr>
      <th rowspan="2" class="day">${day}</th>
      <th class="type">T</th>
      ${renderRow(index, "Theory")}
    </tr>
    <tr>
      <th class="type">L</th>
      ${renderRow(index, "Lab")}
    </tr>
  `).join("");

  const references = courses.map(course => `
    <tr>
      <td style="color:${safeColor(course.color)}">
        <strong>${escapeHtml(course.code || "-")}</strong>
      </td>
      <td>${escapeHtml(course.name)}</td>
      <td>${escapeHtml(course.type)}</td>
      <td>${escapeHtml(course.faculty || "-")}</td>
      <td>${escapeHtml(course.slots.join(" + "))}</td>
      <td>${escapeHtml(course.room || "-")}</td><td>${course.credits ?? "-"}</td>
    </tr>
  `).join("");

  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>VITSS Weekly Timetable</title>

<style>
  @page {
    size: A4 landscape;
    margin: 8mm;
  }

  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  body {
    margin: 0;
    font-family: Arial, sans-serif;
    color: #17243A;
    background: white;
    font-size: 10px;
  }

  header {
    text-align: center;
    margin-bottom: 14px;
  }

  .brand {
    color: #174EA6;
    font-size: 12px;
    font-weight: bold;
    letter-spacing: 2px;
  }

  h1 {
    margin: 5px 0;
    font-size: 22px;
  }

  h2 {
    font-size: 14px;
    margin: 15px 0 8px;
    color: #174EA6;
  }

  .subtitle {
    color: #64748B;
    font-size: 10px;
  }

  table {
    border-collapse: collapse;
    width: 100%;
  }

  .schedule {
    table-layout: fixed;
  }

  th, td {
    border: 1px solid #CBD5E1;
    padding: 4px;
    overflow-wrap: anywhere;
  }

  .schedule thead th {
    background: #174EA6;
    color: white;
    font-size: 8px;
    padding: 6px 1px;
  }

  .schedule td {
    height: 38px;
    text-align: center;
    font-size: 8px;
  }

  .schedule .day {
    background: #EAF2FF;
    font-size: 9px;
  }

  .schedule .type {
    background: #F1F5F9;
    font-size: 8px;
  }

  .occupied {
    line-height: 1.35;
  }

  .empty {
    color: #94A3B8;
    background: #F8FAFC;
  }

  .warning {
    color: #DC2626;
  }

  .reference th {
    background: #174EA6;
    color: white;
    text-align: left;
  }

  .reference td {
    font-size: 9px;
    padding: 5px;
  }

  .reference tbody tr:nth-child(even) {
    background: #F4F7FC;
  }

  tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  footer {
    margin-top: 12px;
    border-top: 1px solid #CBD5E1;
    padding-top: 7px;
    text-align: center;
    font-size: 8px;
    color: #64748B;
  }
</style>
</head>

<body>
<header>
  <div class="brand">VIT CHENNAI</div>
  <h1>Weekly Class Timetable</h1>
  <div class="subtitle">
    FFCS | Personal Schedule | Monday-Friday
  </div>
</header>

<table class="schedule">
  <colgroup>
    <col style="width:7%">
    <col style="width:2%">
    ${Array.from({length:12}, () => "<col>").join("")}
  </colgroup>

  <thead>
    <tr>
      <th>DAY</th>
      <th></th>
      ${headers}
    </tr>
  </thead>

  <tbody>
    ${rows}
  </tbody>
</table>

<h2>Course Reference</h2>
<p>
  Entered credits:
  <strong>
    ${Number(courses.reduce(
      (sum, course) => sum + (course.credits ?? 0), 0
    ).toFixed(2))}
  </strong>
  ${courses.some(c => c.credits == null)
    ? "(Incomplete: some credits are unspecified)"
    : ""}
</p>

<table class="reference">
  <thead>
    <tr>
      <th>Course Code</th>
      <th>Course Name</th>
      <th>Type</th>
      <th>Faculty</th>
      <th>Slots</th>
      <th>Venue</th><th>Credits</th>
    </tr>
  </thead>

  <tbody>
    ${references}
  </tbody>
</table>

<footer>
  Generated by VIT Student Super App.
  Personal timetable - verify against official VTOP schedule.
</footer>
</body>
</html>`;
}

function printWeb(html: string): void {
  const browser = globalThis as any;

  const popup = browser.window?.open(
    "",
    "_blank",
    "width=1200,height=850"
  );

  if (!popup) {
    throw new Error(
      "Allow browser pop-ups to export your timetable."
    );
  }

  popup.document.open();
  popup.document.write(html);
  popup.document.close();

  popup.focus();

  setTimeout(() => {
    popup.print();
  }, 500);
}

export async function downloadTimetable(
  courses: TimetableCourse[]
): Promise<void> {
  const html = buildTimetableHtml(courses);

  if (Platform.OS === "web") {
    printWeb(html);
    return;
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("PDF sharing is unavailable on this device.");
  }

  const { uri } = await Print.printToFileAsync({
    html,
    width: 842,
    height: 595,
  });

  await Sharing.shareAsync(uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
    dialogTitle: "Save or share weekly timetable",
  });
}

export async function printTimetable(
  courses: TimetableCourse[]
): Promise<void> {
  const html = buildTimetableHtml(courses);

  if (Platform.OS === "web") {
    printWeb(html);
    return;
  }

  await Print.printAsync({
    html,
    orientation: Print.Orientation.landscape,
  });
}
