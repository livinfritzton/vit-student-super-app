import { Platform } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { CourseMarks } from "../types/examination";

import {
  calculateCoursePerformance,
  calculateSemesterPerformance,
  getWeightedMark,
  isPosted,
} from "./marksAnalytics";

function escapeHtml(value: unknown): string {
  return String(value ?? "-")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function number(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "-";
  }

  return String(Number(value.toFixed(2)));
}

export function buildMarksReportHtml(
  courses: CourseMarks[],
  semester: string
): string {
  const summary = calculateSemesterPerformance(courses);

  const generatedAt = new Date().toLocaleString(
    "en-IN",
    { timeZone: "Asia/Kolkata" }
  );

  const sections = [...courses]
    .sort((a, b) =>
      a.semester.localeCompare(b.semester) ||
      a.course_code.localeCompare(b.course_code) ||
      a.course_type.localeCompare(b.course_type)
    )
    .map(course => {
      const stats = calculateCoursePerformance(course);

      const rows = course.assessments.map(
        (mark, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHtml(mark.mark_title)}</td>
            <td>${number(mark.max_mark)}</td>
            <td>${number(mark.weightage_percent)}%</td>
            <td>${escapeHtml(mark.status || "-")}</td>
            <td>
              ${isPosted(mark)
                ? number(mark.scored_mark)
                : "Pending"}
            </td>
            <td>${number(getWeightedMark(mark))}</td>
            <td>${number(mark.class_average)}</td>
            <td>${number(mark.mark_posted_strength)}</td>
            <td>${escapeHtml(mark.remark || "-")}</td>
          </tr>
        `
      ).join("");

      return `
        <section class="course">
          <div class="course-header">
            <h2>
              ${escapeHtml(course.course_code)}
              -
              ${escapeHtml(course.course_title)}
            </h2>

            <div class="muted">
              ${escapeHtml(course.semester)}
              |
              ${escapeHtml(course.course_type)}
              |
              ${escapeHtml(course.course_system)}
            </div>
          </div>

          <table class="metadata">
            <tr>
              <td>
                <strong>Class number:</strong>
                ${escapeHtml(course.class_number || "-")}
              </td>
              <td>
                <strong>Faculty:</strong>
                ${escapeHtml(course.faculty || "-")}
              </td>
              <td>
                <strong>Slot:</strong>
                ${escapeHtml(course.slot || "-")}
              </td>
              <td>
                <strong>Mode:</strong>
                ${escapeHtml(course.course_mode || "-")}
              </td>
            </tr>
          </table>

          <table class="marks">
            <thead>
              <tr>
                <th>No.</th>
                <th>Assessment</th>
                <th>Max. Mark</th>
                <th>Weightage</th>
                <th>Status</th>
                <th>Scored Mark</th>
                <th>Weighted Mark</th>
                <th>Class Average</th>
                <th>Posted Strength</th>
                <th>Remark</th>
              </tr>
            </thead>

            <tbody>
              ${rows || `
                <tr>
                  <td colspan="10">
                    No assessments recorded.
                  </td>
                </tr>
              `}
            </tbody>
          </table>

          <table class="statistics">
            <tr>
              <td>
                <span>Weighted marks earned</span>
                <strong>
                  ${number(stats.weightedEarned)}
                  /
                  ${number(stats.postedWeightage)}
                </strong>
              </td>

              <td>
                <span>Posted performance</span>
                <strong>
                  ${stats.normalizedPercentage === null
                    ? "-"
                    : number(stats.normalizedPercentage) + "%"}
                </strong>
              </td>

              <td>
                <span>Configured weightage</span>
                <strong>
                  ${number(stats.totalWeightage)}%
                </strong>
              </td>

              <td>
                <span>Maximum possible score</span>
                <strong>
                  ${stats.projectedMaximum === null
                    ? "-"
                    : number(stats.projectedMaximum) + "/100"}
                </strong>
              </td>
            </tr>
          </table>

          ${stats.invalidWeightage ||
            stats.uncalculatedCount > 0
            ? `
              <p class="warning">
                Some assessment records are invalid.
                Review the course before relying on totals.
              </p>
            `
            : ""}

          ${stats.totalWeightage < 99.999999
            ? `
              <p class="muted">
                Assessment weightage is not fully configured.
              </p>
            `
            : ""}
        </section>
      `;
    }).join("");

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport"
        content="width=device-width, initial-scale=1.0">

      <title>VITSS Academic Performance Report</title>

      <style>
        @page {
          size: A4 landscape;
          margin: 13mm;
        }

        * {
          box-sizing: border-box;
        }

        body {
          font-family: Arial, sans-serif;
          color: #17243A;
          font-size: 10px;
          line-height: 1.5;
          margin: 0;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .header {
          background: #174EA6;
          color: white;
          padding: 20px;
          border-radius: 8px;
          margin-bottom: 18px;
        }

        .header h1 {
          margin: 0 0 5px;
          font-size: 23px;
        }

        .header p {
          margin: 0;
          font-size: 13px;
        }

        .report-info {
          margin-bottom: 16px;
        }

        .report-info h2 {
          font-size: 17px;
          margin: 0 0 5px;
        }

        .muted {
          color: #6F7D91;
          font-size: 10px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }

        td, th {
          overflow-wrap: anywhere;
        }

        .summary {
          background: #F4F7FC;
          margin-bottom: 22px;
        }

        .summary td {
          border: 1px solid #E2E8F0;
          padding: 13px;
        }

        .summary strong {
          display: block;
          font-size: 22px;
          color: #174EA6;
        }

        .course {
          margin-bottom: 23px;
        }

        .course-header {
          background: #EAF2FF;
          border-left: 4px solid #174EA6;
          padding: 11px;
          break-after: avoid;
          page-break-after: avoid;
        }

        .course-header h2 {
          margin: 0 0 4px;
          font-size: 15px;
          color: #174EA6;
        }

        .metadata td {
          padding: 9px 6px;
          font-size: 10px;
          border-bottom: 1px solid #E2E8F0;
        }

        .marks {
          margin-top: 9px;
        }

        .marks th {
          background: #174EA6;
          color: white;
          padding: 8px 5px;
          font-size: 9px;
          text-align: left;
          border: 1px solid #D5E0F0;
        }

        .marks td {
          border: 1px solid #E2E8F0;
          padding: 8px 5px;
          vertical-align: top;
          font-size: 10px;
        }

        .marks th:first-child {
          width: 4%;
        }

        .marks th:nth-child(2) {
          width: 16%;
        }

        .marks th:last-child {
          width: 17%;
        }

        .marks tr:nth-child(even) {
          background: #F4F7FC;
        }

        thead {
          display: table-header-group;
        }

        tr {
          break-inside: avoid;
          page-break-inside: avoid;
        }

        .statistics {
          margin-top: 10px;
          background: #EAF2FF;
        }

        .statistics td {
          padding: 11px;
          border: 1px solid #D5E0F0;
        }

        .statistics span {
          display: block;
          color: #6F7D91;
          font-size: 9px;
        }

        .statistics strong {
          display: block;
          color: #174EA6;
          font-size: 16px;
        }

        .warning {
          color: #B91C1C;
          font-size: 10px;
        }

        .footer {
          border-top: 1px solid #E2E8F0;
          margin-top: 20px;
          padding-top: 10px;
          font-size: 9px;
          color: #6F7D91;
        }
      </style>
    </head>

    <body>
      <header class="header">
        <h1>VIT STUDENT SUPER APP</h1>
        <p>Academic Performance Report</p>
      </header>

      <div class="report-info">
        <h2>${escapeHtml(
          semester === "All"
            ? "All recorded semesters"
            : semester
        )}</h2>

        <div class="muted">
          Generated: ${escapeHtml(generatedAt)} IST
        </div>

        <div class="muted">
          Unofficial personal academic record
        </div>
      </div>

      <table class="summary">
        <tr>
          <td>
            <span>Course components</span>
            <strong>${courses.length}</strong>
          </td>

          <td>
            <span>Posted performance</span>
            <strong>
              ${summary.normalizedPercentage === null
                ? "-"
                : number(summary.normalizedPercentage) + "%"}
            </strong>
          </td>

          <td>
            <span>Posted assessments</span>
            <strong>${summary.postedCount}</strong>
          </td>

          <td>
            <span>Pending assessments</span>
            <strong>${summary.pendingCount}</strong>
          </td>
        </tr>
      </table>

      ${summary.excludedCourseCount > 0
        ? `
          <p class="warning">
            ${summary.excludedCourseCount} course components
            excluded from aggregate performance due to
            invalid assessment records.
          </p>
        `
        : ""}

      ${sections}

      <footer class="footer">
        This report is generated from locally recorded
        academic data and is not an official VIT transcript.

        Posted performance represents weighted marks earned
        relative to posted assessment weightage, not CGPA.

        Pending marks are not treated as zero.

        Verify all records, assessment weightages,
        passing requirements and final grades through VTOP.

        Keep this report private unless you intend to share it.
      </footer>
    </body>
    </html>
  `;
}

export async function exportMarksReport(
  courses: CourseMarks[],
  semester: string
): Promise<void> {
  if (courses.length === 0) {
    throw new Error("No course records available to export.");
  }

  const html = buildMarksReportHtml(courses, semester);

  if (Platform.OS === "web") {
    const popup = window.open(
      "",
      "_blank",
      "width=1100,height=800"
    );

    if (!popup) {
      throw new Error(
        "Allow pop-ups to print or save the marks report."
      );
    }

    popup.opener = null;
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    popup.focus();
    popup.print();

    return;
  }

  const result = await Print.printToFileAsync({
    html,
    width: 842,
    height: 595,
  });

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error(
      "File sharing is unavailable on this device."
    );
  }

  await Sharing.shareAsync(result.uri, {
    mimeType: "application/pdf",
    dialogTitle: "Share academic performance report",
    UTI: "com.adobe.pdf",
  });
}
