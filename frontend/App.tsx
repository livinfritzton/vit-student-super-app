import {SemesterProvider} from "./src/components/Semester";
import { GradeViewScreen } from "./src/screens/GradeViewScreen";
import { MarkViewScreen } from "./src/screens/MarkViewScreen";
import { ExamScheduleScreen } from "./src/screens/ExamScheduleScreen";
import { ExaminationScreen, ExaminationPage } from "./src/screens/ExaminationScreen";
import { Pressable, Text } from "react-native";
import { TimetableScreen } from "./src/screens/TimetableScreen";

import React, { useEffect, useState } from "react";
import { StatusBar, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { StudentLoginScreen } from "./src/screens/StudentLoginScreen";
import {
  AuthSession,
  getSession,
  subscribeToSession,
  logout,
} from "./src/services/authApi";
import { cancelAllExamReminders } from "./src/services/examinationNotifications";
import { AppState, ActivityIndicator } from "react-native";
import { DashboardScreen } from "./src/screens/DashboardScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { PlaceholderScreen } from "./src/screens/PlaceholderScreen";
import { CampusScreen } from "./src/screens/CampusScreen";
import { AcademicsScreen } from "./src/screens/AcademicsScreen";
import { AcademicBlocksScreen } from "./src/screens/AcademicBlocksScreen";
import { AttendanceScreen } from "./src/screens/AttendanceScreen";
import { CGPAScreen } from "./src/screens/CGPAScreen";

import { BottomNavigation, TabName } from "./src/components/BottomNavigation";
import { colors } from "./src/theme";

export default function App() {
  const [user, setUser] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [activeTab, setActiveTab] = useState<TabName>("Home");

  const [examinationPage, setExaminationPage] =
    useState<ExaminationPage>("home");

  const backFromExamination = () => {
    setExaminationPage("home");
  };

  const [academicPage, setAcademicPage] =
    useState<"home" | "attendance" | "timetable" | "cgpa" | "academicBlocks">("home");

  const [academicOrigin, setAcademicOrigin] =
    useState<"Home" | "Academics">("Academics");

  const openAcademic = (
    page: "home" | "attendance" | "timetable" | "cgpa" | "academicBlocks",
    origin: "Home" | "Academics" = "Academics"
  ) => {
    setAcademicPage(page);
    setAcademicOrigin(origin);
    setActiveTab("Academics");
  };

  const backFromAcademic = () => {
    setAcademicPage("home");
    setActiveTab(academicOrigin);
  };

  const changeTab = (tab: TabName) => {
    setExaminationPage("home");
    setAcademicPage("home");
    setActiveTab(tab);
  };

  useEffect(() => {
    let mounted = true;
    let cleanupGeneration = 0;

    function synchronizeSession() {
      const current = getSession();

      if (!mounted) return;

      if (current) {
        setUser(current);
        return;
      }

      const generation = ++cleanupGeneration;

      setUser(null);
      setActiveTab("Home");
      setAcademicPage("home");
      setAcademicOrigin("Academics");
      setExaminationPage("home");
      setCleaning(true);

      void cancelAllExamReminders()
        .catch((error) => {
          console.warn("Reminder cleanup failed:", error);
        })
        .finally(() => {
          if (mounted && generation === cleanupGeneration) {
            setCleaning(false);
            setReady(true);
          }
        });
    }

    const unsubscribe =
      subscribeToSession(synchronizeSession);

    synchronizeSession();

    function checkExpiry() {
      if (!getSession()) {
        setUser((previous) => {
          return previous;
        });

        // Expired sessions are cleared by the expiry timer.
      }
    }

    const appState = AppState.addEventListener(
      "change",
      (state) => {
        if (state === "active") checkExpiry();
      }
    );

    return () => {
      mounted = false;
      unsubscribe();
      appState.remove();
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    function expireIfNeeded() {
      if (!getSession()) {
        void logout().catch(() => undefined);
      }
    }

    const timeout = setTimeout(
      expireIfNeeded,
      Math.max(0, user.expiresAt - Date.now())
    );

    const appState = AppState.addEventListener(
      "change",
      (state) => {
        if (state === "active") expireIfNeeded();
      }
    );

    return () => {
      clearTimeout(timeout);
      appState.remove();
    };
  }, [user]);

  const handleLogout = () => {
    void logout().catch((error) => {
      console.warn("Server logout failed:", error);
    });
  };

  return (
    <SafeAreaProvider>
    <SafeAreaView style={styles.safe}>
      <StatusBar
        barStyle="dark-content"
      />

      <View style={styles.container}>
        {!ready || cleaning ? (
          <View style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}>
            <ActivityIndicator
              size="large"
              color={colors.primary}
            />
            <Text style={{
              marginTop: 12,
              color: colors.muted,
            }}>
              Preparing secure session...
            </Text>
          </View>
        ) : !user ? (
          <StudentLoginScreen
            onLoginSuccess={() => {
              setUser(getSession());
            }}
          />
        ) : (
<SemesterProvider key={user.student.id} student={String(user.student.id)}>
            {activeTab === "Home" && (
              <DashboardScreen
                onMarks={()=>{changeTab("Exams");setExaminationPage("marks");}}
                onGrades={()=>{changeTab("Exams");setExaminationPage("grades");}}
                student={user.student}
                onOpenProfile={() => setActiveTab("Profile")}
                onOpenServices={() => setActiveTab("Services")}
                onOpenAcademics={() => openAcademic("home")}
                onOpenAttendance={() => openAcademic("attendance", "Home")}
                onOpenCGPA={() => openAcademic("cgpa", "Home")}
                onOpenTimetable={() => openAcademic("timetable", "Home")}
                onOpenExamination={() => changeTab("Exams")}
              />
            )}

            {activeTab === "Services" && <CampusScreen key={user.student.id} student={user.student} />}

            {activeTab === "Profile" && (
              <ProfileScreen student={user.student} onLogout={handleLogout} />
            )}

            {activeTab === "Academics" && (
              <>
                {academicPage === "home" && (
                  <AcademicsScreen
                    onOpenAttendance={() => openAcademic("attendance")}
                    onOpenCGPA={() => openAcademic("cgpa")}
                    onOpenTimetable={() => openAcademic("timetable")}
                    onOpenAcademicBlocks={() => openAcademic("academicBlocks")}
                  />
                )}
                {academicPage === "attendance" && (
                  <AttendanceScreen onBack={backFromAcademic} />
                )}
                {academicPage === "cgpa" && (
                  <CGPAScreen onBack={backFromAcademic} />
                )}
                {academicPage === "academicBlocks" && (
                  <AcademicBlocksScreen onBack={backFromAcademic} />
                )}

                {academicPage === "timetable" && (
                  <TimetableScreen onBack={backFromAcademic} />
                )}
              </>
            )}

            {activeTab === "Exams" && (
              <>
                {examinationPage === "home" && (
                  <ExaminationScreen
                    onOpenGrades={() => setExaminationPage("grades")}
                    onOpenCGPA={() => setExaminationPage("cgpa")}
                    onOpenMarks={() => setExaminationPage("marks")}
                    onOpenSchedule={() => setExaminationPage("schedule")}
                  />
                )}

                {examinationPage === "cgpa" && (
                  <CGPAScreen onBack={backFromExamination} />
                )}

                {examinationPage === "schedule" && (
                  <ExamScheduleScreen onBack={backFromExamination} />
                )}

                {examinationPage === "marks" && (
                  <MarkViewScreen onBack={backFromExamination} />
                )}

                {examinationPage === "grades" && (
                  <GradeViewScreen
                    onBack={backFromExamination}
                  />
                )}
              </>
            )}

            <BottomNavigation
              activeTab={activeTab}
              onChange={changeTab}
            />
</SemesterProvider>
        )}
      </View>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
});


