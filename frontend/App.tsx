import { TimetableScreen } from "./src/screens/TimetableScreen";

import React, { useState } from "react";
import { StatusBar, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { LoginScreen } from "./src/screens/LoginScreen";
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
  const [user, setUser] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabName>("Home");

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
    setAcademicPage("home");
    setActiveTab(tab);
  };

  const handleLogout = () => {
    setUser(null);
    setActiveTab("Home");
  };

  return (
    <SafeAreaProvider>
    <SafeAreaView style={styles.safe}>
      <StatusBar
        barStyle="dark-content"
      />

      <View style={styles.container}>
        {!user ? (
          <LoginScreen onLoginSuccess={setUser} />
        ) : (
          <>
            {activeTab === "Home" && (
              <DashboardScreen
                onOpenProfile={() => setActiveTab("Profile")}
                onOpenServices={() => setActiveTab("Services")}
                onOpenAcademics={() => openAcademic("home")}
                onOpenAttendance={() => openAcademic("attendance", "Home")}
                onOpenCGPA={() => openAcademic("cgpa", "Home")}
                onOpenTimetable={() => openAcademic("timetable", "Home")}
              />
            )}

            {activeTab === "Services" && <CampusScreen />}

            {activeTab === "Profile" && (
              <ProfileScreen onLogout={handleLogout} />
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

            <BottomNavigation
              activeTab={activeTab}
              onChange={changeTab}
            />
          </>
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



