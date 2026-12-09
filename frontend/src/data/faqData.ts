export const FAQ_CATEGORIES = [
  "Academics",
  "Exams & Grading",
  "Attendance",
  "VTOP",
  "Campus Facilities",
  "Transport",
  "Hostel & Mess",
  "Clubs & Events",
  "Library",
  "Student Support",
] as const;

export type FAQCategory = typeof FAQ_CATEGORIES[number];

export type FAQItem = {
  category: FAQCategory;
  question: string;
  answer: string;
};

export const FAQ_DATA: FAQItem[] = [
  {
    category: "Academics",
    question: "What is FFCS?",
    answer: "Fully Flexible Credit System allows students to select courses and available slots subject to academic regulations."
  },
  {
    category: "Academics",
    question: "What are course credits?",
    answer: "Credits represent the academic weight of a course and are used in calculating GPA."
  },
  {
    category: "Academics",
    question: "Who is my proctor?",
    answer: "Your proctor is your assigned faculty mentor. Check your proctor details on VTOP."
  },
  {
    category: "Exams & Grading",
    question: "What are CAT and FAT?",
    answer: "CAT means Continuous Assessment Test and FAT means Final Assessment Test."
  },
  {
    category: "Exams & Grading",
    question: "What is a Digital Assignment?",
    answer: "A Digital Assignment is an assessment assigned by your course faculty."
  },
  {
    category: "Exams & Grading",
    question: "How is CGPA calculated?",
    answer: "CGPA is calculated by dividing the sum of credit-weighted grade points by the applicable total credits."
  },
  {
    category: "Exams & Grading",
    question: "What is relative grading?",
    answer: "Relative grading determines grades using student performance distributions according to the applicable academic regulations."
  },
  {
    category: "Attendance",
    question: "How is attendance calculated?",
    answer: "Attendance percentage = attended classes / conducted classes x 100."
  },
  {
    category: "Attendance",
    question: "What is the minimum attendance requirement?",
    answer: "Check the current official academic regulations for attendance requirements and applicable exemptions."
  },
  {
    category: "Attendance",
    question: "How many classes can I miss?",
    answer: "Use the Attendance Tracker under Academics to calculate allowable absences based on your current attendance and target."
  },
  {
    category: "VTOP",
    question: "What is VTOP?",
    answer: "VTOP is the official university portal for academic records and student services."
  },
  {
    category: "VTOP",
    question: "Where can I check my marks and timetable?",
    answer: "Log in to VTOP to access your official academic records and timetable."
  },
  {
    category: "VTOP",
    question: "How do I reset my password?",
    answer: "Use the official VTOP password recovery option or contact authorised university support. Never share your password or OTP."
  },
  {
    category: "Campus Facilities",
    question: "How do I find a classroom or lab?",
    answer: "Open Academics > Academic Blocks and search by room number, block or laboratory name."
  },
  {
    category: "Campus Facilities",
    question: "Where can I find food menus and timings?",
    answer: "Open Services > Food Spots and select an outlet to view its available menu and reported opening hours."
  },
  {
    category: "Transport",
    question: "How do I find my bus route?",
    answer: "Open Services > Transport and search by route name or route number."
  },
  {
    category: "Transport",
    question: "How do I check boarding point timings?",
    answer: "Select your bus route to view the available boarding points and reported timings."
  },
  {
    category: "Transport",
    question: "How do I find AC buses?",
    answer: "Select the AC filter in the Transport section."
  },
  {
    category: "Hostel & Mess",
    question: "What hostel blocks are available?",
    answer: "Open Services > Hostels to browse the six listed residential blocks."
  },
  {
    category: "Hostel & Mess",
    question: "Where can I check mess and laundry timings?",
    answer: "Select your hostel block to view its available mess, laundry and facility information."
  },
  {
    category: "Clubs & Events",
    question: "How do I join a student club?",
    answer: "Follow official club recruitment announcements and complete the relevant application process."
  },
  {
    category: "Clubs & Events",
    question: "How do I participate in hackathons?",
    answer: "Check official event announcements and register according to the event eligibility and team requirements."
  },
  {
    category: "Library",
    question: "How do I borrow library books?",
    answer: "Visit the library circulation desk and follow the current borrowing procedure."
  },
  {
    category: "Library",
    question: "Where can I access e-books?",
    answer: "Use the university library's authorised digital resources and subscribed databases."
  },
  {
    category: "Student Support",
    question: "Whom should I contact for academic problems?",
    answer: "Contact your course faculty or proctor. For unresolved issues, approach the relevant academic office."
  }
];

FAQ_DATA.push(
  {
    category: "Exams & Grading",
    question: "What is the passing criteria for a theory course?",
    answer: "Under Academic Regulations 5.0, students must score at least 40 out of 100 in theory FAT and meet the applicable relative grading cutoff."
  },
  {
    category: "Exams & Grading",
    question: "What is the passing criteria for a lab course?",
    answer: "Students must secure at least 50% in the laboratory component. The lab continuous assessment requirements must also be satisfied."
  },
  {
    category: "Exams & Grading",
    question: "How do I pass a theory and lab embedded course?",
    answer: "Students must score at least 40% in theory FAT, clear the laboratory component and secure at least 50% in the combined credit-weighted course total."
  },
  {
    category: "Exams & Grading",
    question: "Is there a minimum passing mark in CAT or DA?",
    answer: "There is no individual minimum passing mark for theory continuous assessments such as CAT 1, CAT 2 and DA."
  },
  {
    category: "Exams & Grading",
    question: "Can I pass if I score below 40 in theory FAT?",
    answer: "No. Under Academic Regulations 5.0, the minimum theory FAT requirement must be satisfied even if your overall weighted marks are high."
  }
);
