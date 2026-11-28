const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

// 75% Attendance Evaluation Utility
function evaluateAttendance(attended, total) {
  const currentPercentage = total > 0 ? (attended / total) * 100 : 100;
  if (currentPercentage >= 75) {
    const canSkip = Math.floor((attended - 0.75 * total) / 0.75);
    return {
      percentage: Number(currentPercentage.toFixed(2)),
      status: 'Safe',
      margin: canSkip,
      message: canSkip > 0 
        ? `You can safely miss ${canSkip} more class(es).` 
        : `At 75% edge. Do not miss the next class!`
    };
  } else {
    const needToAttend = Math.ceil((0.75 * total - attended) / 0.25);
    return {
      percentage: Number(currentPercentage.toFixed(2)),
      status: 'Debar Risk',
      requiredAttendance: needToAttend,
      message: `Attend the next ${needToAttend} consecutive class(es) to hit 75%.`
    };
  }
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'online', message: 'VIT Super App Backend is active' });
});

// Dashboard & Academic route
app.get('/api/dashboard', (req, res) => {
  const courses = [
    { code: 'BCSE101E', name: 'Computer Programming: Java', slot: 'A1+TA1', attended: 18, total: 20 },
    { code: 'BMAT101L', name: 'Calculus', slot: 'B1+TB1', attended: 13, total: 20 },
    { code: 'BPHY101L', name: 'Engineering Physics', slot: 'C1+TC1', attended: 19, total: 20 }
  ];

  const processedCourses = courses.map((course) => ({
    ...course,
    analytics: evaluateAttendance(course.attended, course.total)
  }));

  res.json({
    success: true,
    student: {
      name: "Livin Fritzton",
      regNo: "24BCE0001",
      campus: "VIT Chennai",
      overallAttendance: "83.33%",
      announcements: [
        { id: '1', title: 'FAT timetable update', category: 'Academics', desc: 'Check the official portal for latest schedule.' },
        { id: '2', title: 'Club registrations', category: 'Campus', desc: 'Look out for registration notices from student clubs.' },
        { id: '3', title: 'Library notice', category: 'Notice', desc: 'Check library portal for current availability and updates.' }
      ],
      courses: processedCourses
    }
  });
});

const PORT = 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});