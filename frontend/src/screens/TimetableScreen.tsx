import { Schedule } from "../components/Schedule";
import { FullTimetableScreen } from "./FullTimetableScreen";
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";
import {
  DAYS,
  Day,
  CourseType,
  TimetableCourse,
  TimetableSession,
  THEORY_SLOTS,
  LAB_SLOTS,
  COURSE_COLORS,
  generateTimetable,
  getDaySessions,
  getToday,
  formatTime,
  detectClashes,
  getSlotSessions,
  mergeLabSessions,
} from "../data/ffcsSlots";
import {
  loadTimetable,
  isTimetableOnline,
  saveTimetable,
} from "../services/timetableStorage";

type Tab = "Today" | "Weekly" | "Courses";
type CourseMode = CourseType | "Both";

function groupKey(course: TimetableCourse) {
  return course.groupId ?? course.id;
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function TimetableScreen({ onBack }: { onBack: () => void }) {
  const [manual,showManual]=useState(false);
  const [courses, setCourses] = useState<TimetableCourse[]>([]);
  const [fullTimetable, setFullTimetable] = useState(false);
  const [tab, setTab] = useState<Tab>("Today");
  const [day, setDay] = useState<Day>(getToday() || "Monday");
  const [loading, setLoading] = useState(true);
  const [synced, setSynced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState<CourseMode>("Theory");

  const [theoryRoom, setTheoryRoom] = useState("");
  const [theoryCredits, setTheoryCredits] = useState("");
  const [labCredits, setLabCredits] = useState("");
  const [theoryFaculty, setTheoryFaculty] = useState("");
  const [theorySlots, setTheorySlots] = useState<string[]>([]);

  const [labRoom, setLabRoom] = useState("");
  const [labFaculty, setLabFaculty] = useState("");
  const [labSlots, setLabSlots] = useState<string[]>([]);

  const [courseColor, setCourseColor] = useState(COURSE_COLORS[0]);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      setCourses(await loadTimetable());
      setSynced(isTimetableOnline());
    } catch {
      setSynced(false);
      setError("Unable to load saved timetable.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  const today = getToday();
  const allSessions = generateTimetable(courses);
  const sessions = tab === "Today"
    ? today ? getDaySessions(courses, today) : []
    : getDaySessions(courses, day);

  const clashes = detectClashes(courses);

  const groupedCourses = Array.from(
    new Set(courses.map(groupKey))
  ).map(key => ({
    key,
    components: courses.filter(c => groupKey(c) === key),
  }));

  function openEditor(course?: TimetableCourse) {
    if (!isTimetableOnline()) {
      setError("Reconnect and refresh before editing.");
      return;
    }
    setError("");
    setDeleteId(null);

    const components = course
      ? courses.filter(c => groupKey(c) === groupKey(course))
      : [];

    const theory = components.find(c => c.type === "Theory");
    const lab = components.find(c => c.type === "Lab");

    setEditId(course ? groupKey(course) : null);
    setName(course?.name ?? "");
    setCode(course?.code ?? "");

    setType(theory && lab ? "Both" : lab ? "Lab" : "Theory");

    setTheoryRoom(theory?.room ?? "");
    setTheoryCredits(theory?.credits?.toString() ?? "");
    setLabCredits(lab?.credits?.toString() ?? "");
    setTheoryFaculty(theory?.faculty ?? "");
    setTheorySlots(theory?.slots ?? []);

    setLabRoom(lab?.room ?? "");
    setLabFaculty(lab?.faculty ?? "");
    setLabSlots(lab?.slots ?? []);

    setCourseColor(
      course?.color ??
      COURSE_COLORS[groupedCourses.length % COURSE_COLORS.length]
    );

    setEditing(true);
  }

  function toggleSlot(slot: string, component: CourseType) {
    const setter = component === "Theory"
      ? setTheorySlots
      : setLabSlots;

    setter(old =>
      old.includes(slot)
        ? old.filter(s => s !== slot)
        : [...old, slot]
    );
  }

  async function persist(next: TimetableCourse[]) {
    setSaving(true);
    setError("");
    try {
      await saveTimetable(next);
      setCourses(next);
      return true;
    } catch {
      setSynced(isTimetableOnline());
      setError("Unable to save. Refresh the timetable before trying again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function submitCourse() {
    if (saving) return;

    if (!name.trim()) {
      setError("Enter a course name.");
      return;
    }

    if (type !== "Lab" && theorySlots.length === 0) {
      setError("Select at least one theory slot.");
      return;
    }

    if (type !== "Theory" && labSlots.length === 0) {
      setError("Select at least one lab slot.");
      return;
    }

    const validCredits = (value: string) =>
      !value.trim() ||
      (/^\d+(\.\d+)?$/.test(value.trim()) &&
        Number(value) >= 0 &&
        Number(value) <= 30);

    if (
      (type !== "Lab" && !validCredits(theoryCredits)) ||
      (type !== "Theory" && !validCredits(labCredits))
    ) {
      setError("Enter valid credits between 0 and 30.");
      return;
    }

    const groupId = editId ?? newId();

    const existing = courses.filter(
      c => groupKey(c) === groupId
    );

    const common = {
      groupId,
      name: name.trim(),
      code: code.trim().toUpperCase(),
      color: courseColor,
    };

    const components: TimetableCourse[] = [];

    if (type !== "Lab") {
      components.push({
        ...common,
        id: existing.find(c => c.type === "Theory")?.id ?? newId(),
        type: "Theory",
        room: theoryRoom.trim().toUpperCase(),
        credits: theoryCredits.trim()
          ? Number(theoryCredits)
          : undefined,
        faculty: theoryFaculty.trim(),
        slots: theorySlots,
      });
    }

    if (type !== "Theory") {
      components.push({
        ...common,
        id: existing.find(c => c.type === "Lab")?.id ?? newId(),
        type: "Lab",
        room: labRoom.trim().toUpperCase(),
        credits: labCredits.trim()
          ? Number(labCredits)
          : undefined,
        faculty: labFaculty.trim(),
        slots: labSlots,
      });
    }

    const next = [
      ...courses.filter(c => groupKey(c) !== groupId),
      ...components,
    ];

    const conflicts = detectClashes(next).filter(
      c => groupKey(c.first.course) === groupId ||
           groupKey(c.second.course) === groupId
    );

    if (conflicts.length) {
      const c = conflicts[0];
      setError(
        `Slot clash on ${c.first.day}: ` +
        `${c.first.course.name} (${c.first.slot}) overlaps with ` +
        `${c.second.course.name} (${c.second.slot}).`
      );
      return;
    }

    if (await persist(next)) {
      setEditing(false);
      setTab("Courses");
    }
  }

  async function removeCourse(id: string) {
    if (saving) return;

    if (await persist(
      courses.filter(c => groupKey(c) !== id)
    )) {
      setDeleteId(null);
    }
  }

  function goBack() {
    if (fullTimetable) {
      setFullTimetable(false);
      return;
    }
    if (saving) return;
    if (editing) {
      setEditing(false);
      setError("");
    } else {
      onBack();
    }
  }

  function renderSession(session: TimetableSession) {
    return (
      <View
        key={`${session.course.id}-${session.day}-${session.slot}`}
        style={styles.sessionRow}
      >
        <View style={styles.timeColumn}>
          <Text style={styles.time}>
            {formatTime(session.start)}
          </Text>
          <Text style={styles.muted}>
            {formatTime(session.end)}
          </Text>
        </View>

        <View style={[
          styles.sessionCard,
          { borderLeftColor: session.course.color }
        ]}>
          <Text style={styles.courseTitle}>
            {session.course.name}
          </Text>

          <Text style={styles.muted}>
            {session.slot} | {session.type}
            {session.course.code ? ` | ${session.course.code}` : ""}
          </Text>

          {!!session.course.room && (
            <View style={styles.inline}>
              <Feather name="map-pin" size={14} color={colors.primary} />
              <Text style={styles.detail}>{session.course.room}</Text>
            </View>
          )}

          {!!session.course.faculty && (
            <View style={styles.inline}>
              <Feather name="user" size={14} color={colors.muted} />
              <Text style={styles.detail}>{session.course.faculty}</Text>
            </View>
          )}
        </View>
      </View>
    );
  }

  if (fullTimetable) {
    return (
      <FullTimetableScreen
        courses={courses}
        onBack={() => setFullTimetable(false)}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={goBack} style={styles.back}>
          <Feather name="arrow-left" size={21} color={colors.primary} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {editing
              ? editId ? "Edit Course" : "Add Course"
              : "My Timetable"}
          </Text>
          <Text style={styles.muted}>VIT Chennai | FFCS</Text>
          <Text style={{
            fontSize: 11,
            fontWeight: "700",
            color: synced ? "#16A34A" : "#D97706",
          }}>
            {!manual ? "Imported schedule" : loading
              ? "Synchronizing..."
              : synced
                ? "Server connected"
                : "Offline - cached timetable"}
          </Text>
        </View>

        {manual && !editing && !loading && (
          <Pressable
            style={styles.back}
            disabled={saving}
            onPress={refresh}
          >
            <Feather name="refresh-cw" size={19} color={colors.primary} />
          </Pressable>
        )}

        {manual && !editing && !loading && (
          <Pressable
            style={styles.addButton}
            disabled={saving}
            onPress={() => openEditor()}
          >
            <Feather name="plus" size={21} color="#FFFFFF" />
          </Pressable>
        )}
      </View>

      {manual && loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.muted}>Loading timetable...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        {!editing && <View style={styles.tabs}>
          {["VTOP","Manual FFCS"].map((name,i)=>
            <Pressable key={name} style={[styles.tab,manual===(i===1)&&styles.activeTab]} onPress={()=>showManual(i===1)}>
              <Text style={[styles.tabText,manual===(i===1)&&styles.activeText]}>{name}</Text>
            </Pressable>)}
        </View>}
        {!manual ? <Schedule/> : <>
          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {editing ? (
            <>
              <Text style={styles.label}>Course name *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Applied Chemistry"
                placeholderTextColor={colors.muted}
              />

              <Text style={styles.label}>Course code</Text>
              <TextInput
                style={styles.input}
                value={code}
                onChangeText={setCode}
                placeholder="BACHY105"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
              />

              <Text style={styles.label}>Course type</Text>

              <View style={styles.tabs}>
                {(["Theory", "Lab", "Both"] as CourseMode[]).map(item => (
                  <Pressable
                    key={item}
                    style={[
                      styles.tab,
                      type === item && styles.activeTab
                    ]}
                    onPress={() => {
                      setType(item);
                      setError("");
                    }}
                  >
                    <Text style={[
                      styles.tabText,
                      type === item && styles.activeText
                    ]}>
                      {item === "Both" ? "Theory + Lab" : item}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {(["Theory", "Lab"] as CourseType[])
                .filter(component => type === "Both" || type === component)
                .map(component => {
                  const isTheory = component === "Theory";

                  const selected = isTheory
                    ? theorySlots : labSlots;

                  return (
                    <View key={component} style={styles.courseCard}>
                      <Text style={styles.heading}>
                        {component} Details
                      </Text>

                      <Text style={styles.label}>
                        {isTheory ? "Theory classroom" : "Lab venue"}
                      </Text>

                      <TextInput
                        style={styles.input}
                        value={isTheory ? theoryRoom : labRoom}
                        onChangeText={isTheory ? setTheoryRoom : setLabRoom}
                        placeholder={isTheory ? "AB1-509" : "AB1-102L"}
                        placeholderTextColor={colors.muted}
                        autoCapitalize="characters"
                      />

                      <Text style={styles.label}>
                        {component} credits (optional)
                      </Text>

                      <TextInput
                        style={styles.input}
                        value={isTheory ? theoryCredits : labCredits}
                        onChangeText={
                          isTheory ? setTheoryCredits : setLabCredits
                        }
                        keyboardType="decimal-pad"
                        placeholder={isTheory ? "e.g. 3" : "e.g. 1"}
                        placeholderTextColor={colors.muted}
                        maxLength={5}
                      />

                      <Text style={styles.label}>
                        {component} faculty
                      </Text>

                      <TextInput
                        style={styles.input}
                        value={isTheory ? theoryFaculty : labFaculty}
                        onChangeText={
                          isTheory ? setTheoryFaculty : setLabFaculty
                        }
                        placeholder="Optional"
                        placeholderTextColor={colors.muted}
                      />

                      <Text style={styles.label}>
                        Select {component.toLowerCase()} slots *
                      </Text>

                      <View style={styles.slotGrid}>
                        {(isTheory ? THEORY_SLOTS : LAB_SLOTS).map(slot => (
                          <Pressable
                            key={slot}
                            onPress={() => toggleSlot(slot, component)}
                            style={[
                              styles.slot,
                              selected.includes(slot) && styles.activeTab
                            ]}
                          >
                            <Text style={[
                              styles.tabText,
                              selected.includes(slot) && styles.activeText
                            ]}>{slot}</Text>
                          </Pressable>
                        ))}
                      </View>

                      <Text style={styles.muted}>
                        Selected: {selected.join(" + ") || "None"}
                      </Text>
                    </View>
                  );
                })}

              <Text style={styles.label}>Course colour</Text>
              <View style={styles.slotGrid}>
                {COURSE_COLORS.map(color => (
                  <Pressable
                    key={color}
                    onPress={() => setCourseColor(color)}
                    style={[styles.colorCircle, { backgroundColor: color }]}
                  >
                    {courseColor === color && (
                      <Feather name="check" size={18} color="#FFFFFF" />
                    )}
                  </Pressable>
                ))}
              </View>

              <View style={{
                backgroundColor: colors.paleBlue,
                padding: 14,
                borderRadius: 12,
                gap: 5,
              }}>
                <Text style={styles.label}>
                  Entered course credits
                </Text>

                <Text style={{
                  fontSize: 24,
                  fontWeight: "800",
                  color: colors.primary,
                }}>
                  {Number((
                    (type !== "Lab"
                      ? Number(theoryCredits) || 0 : 0) +
                    (type !== "Theory"
                      ? Number(labCredits) || 0 : 0)
                  ).toFixed(2))}
                </Text>

                <Text style={styles.muted}>
                  Enter credits according to your VTOP registration.
                </Text>
              </View>

              <Text style={styles.label}>Weekly class preview</Text>

              {[
                ...(type !== "Lab"
                  ? getSlotSessions(theorySlots, "Theory") : []),
                ...(type !== "Theory"
                  ? getSlotSessions(labSlots, "Lab") : []),
              ].sort((a, b) =>
                DAYS.indexOf(a.day) - DAYS.indexOf(b.day) ||
                a.start.localeCompare(b.start)
              ).map(session => (
                <View
                  key={`${session.type}-${session.day}-${session.slot}`}
                  style={styles.previewRow}
                >
                  <Text style={styles.detail}>
                    {session.day} | {session.slot}
                  </Text>
                  <Text style={styles.muted}>
                    {formatTime(session.start)} - {formatTime(session.end)}
                  </Text>
                </View>
              ))}

              <Pressable
                style={styles.primaryButton}
                onPress={submitCourse}
                disabled={saving}
              >
                <Text style={styles.buttonText}>
                  {saving ? "Saving..." : "Save Course"}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={styles.tabs}>
                {(["Today", "Weekly", "Courses"] as Tab[]).map(item => (
                  <Pressable
                    key={item}
                    onPress={() => setTab(item)}
                    style={[
                      styles.tab,
                      tab === item && styles.activeTab
                    ]}
                  >
                    <Text style={[
                      styles.tabText,
                      tab === item && styles.activeText
                    ]}>{item}</Text>
                  </Pressable>
                ))}
              </View>



              <Pressable
                disabled={saving}
                onPress={() => setFullTimetable(true)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  padding: 15,
                  gap: 12,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 12,
                }}
              >
                <Feather
                  name="calendar"
                  size={23}
                  color={colors.primary}
                />

                <View style={{ flex: 1 }}>
                  <Text style={styles.heading}>
                    Full Weekly Timetable
                  </Text>
                  <Text style={styles.muted}>
                    View complete FFCS grid and course reference
                  </Text>
                </View>

                <Feather
                  name="chevron-right"
                  size={20}
                  color={colors.primary}
                />
              </Pressable>

              {clashes.length > 0 && (
                <Text style={styles.errorText}>
                  {clashes.length} overlapping class periods detected.
                </Text>
              )}

              {tab === "Courses" ? (
                <>
                  {groupedCourses.map(({ key, components }) => {
                    const course = components[0];
                    return (
                    <View key={key} style={styles.courseCard}>
                      <View style={styles.inline}>
                        <View style={[
                          styles.dot,
                          { backgroundColor: course.color }
                        ]} />
                        <Text style={[
                          styles.courseTitle,
                          { flex: 1 }
                        ]}>{course.name}</Text>

                        <Pressable
                          disabled={saving}
                          onPress={() => openEditor(course)}
                          style={styles.action}
                        >
                          <Feather name="edit-2" size={18} color={colors.primary} />
                        </Pressable>

                        <Pressable
                          disabled={saving}
                          onPress={() => setDeleteId(key)}
                          style={styles.action}
                        >
                          <Feather name="trash-2" size={18} color="#DC2626" />
                        </Pressable>
                      </View>

                      <Text style={styles.muted}>
                        {course.code} | {
                          components.length > 1
                            ? "Theory + Lab"
                            : course.type
                        }
                      </Text>

                      {components.map(component => (
                        <View key={component.id} style={styles.previewRow}>
                          <Text style={styles.label}>{component.type}</Text>

                          <Text style={styles.detail}>
                            {component.slots.join(" + ")}
                          </Text>

                          {!!component.room && (
                            <View style={styles.inline}>
                              <Feather name="map-pin" size={14} color={colors.primary} />
                              <Text style={styles.detail}>{component.room}</Text>
                            </View>
                          )}

                          {!!component.faculty && (
                            <Text style={styles.muted}>{component.faculty}</Text>
                          )}
                        </View>
                      ))}

                      {deleteId === key && (
                        <View style={styles.errorBox}>
                          <Text style={styles.errorText}>
                            Delete this course?
                          </Text>
                          <View style={styles.tabs}>
                            <Pressable
                              style={styles.tab}
                              onPress={() => setDeleteId(null)}
                            >
                              <Text style={styles.tabText}>Cancel</Text>
                            </Pressable>
                            <Pressable
                              style={[styles.tab, { backgroundColor: "#DC2626" }]}
                              disabled={saving}
                              onPress={() => removeCourse(key)}
                            >
                              <Text style={styles.activeText}>Delete</Text>
                            </Pressable>
                          </View>
                        </View>
                      )}
                    </View>
                    );
                  })}
                </>
              ) : (
                <>
                  {tab === "Weekly" && (
                    <View style={styles.tabs}>
                      {DAYS.map(item => (
                        <Pressable
                          key={item}
                          onPress={() => setDay(item)}
                          style={[
                            styles.tab,
                            day === item && styles.activeTab
                          ]}
                        >
                          <Text style={[
                            styles.tabText,
                            day === item && styles.activeText
                          ]}>{item.slice(0, 3)}</Text>
                        </Pressable>
                      ))}
                    </View>
                  )}

                  <Text style={styles.heading}>
                    {tab === "Today" ? today || "Weekend" : day}
                  </Text>

                  <Text style={styles.muted}>
                    {sessions.length} scheduled periods
                  </Text>

                  {mergeLabSessions(sessions).map(renderSession)}

                  {courses.length > 0 && sessions.length === 0 && (
                    <View style={styles.empty}>
                      <Feather name="calendar" size={32} color={colors.muted} />
                      <Text style={styles.muted}>No scheduled classes</Text>
                    </View>
                  )}
                </>
              )}

              {courses.length === 0 && (
                <View style={styles.empty}>
                  <Feather name="calendar" size={38} color={colors.primary} />
                  <Text style={styles.heading}>Set up your timetable</Text>
                  <Text style={styles.muted}>
                    Add courses and select your registered FFCS slots.
                  </Text>
                  <Pressable
                    style={styles.primaryButton}
                    onPress={() => openEditor()}
                  >
                    <Text style={styles.buttonText}>Add First Course</Text>
                  </Pressable>
                </View>
              )}

              <Text style={styles.notice}>
                Synced with the server when connected. Verify your slots against your official
                semester timetable. Holidays and special schedules are not
                automatically included.
              </Text>
            </>
          )}
        </>}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    gap: 12,
  },
  back: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: colors.paleBlue,
    alignItems: "center", justifyContent: "center",
  },
  addButton: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontSize: 21, fontWeight: "800", color: colors.text },
  content: {
    padding: 20, paddingTop: 0, paddingBottom: 35,
    width: "100%", maxWidth: 1000, alignSelf: "center",
    gap: 12,
  },
  tabs: { flexDirection: "row", gap: 6 },
  tab: {
    flex: 1, minWidth: 0, paddingVertical: 12,
    borderRadius: 10, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
    alignItems: "center",
  },
  activeTab: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  activeText: { color: "#FFFFFF", fontWeight: "700" },
  summary: {
    backgroundColor: colors.primary,
    borderRadius: 17, padding: 20, gap: 6,
  },
  summaryTitle: { fontSize: 26, color: "#FFFFFF", fontWeight: "800" },
  summaryLabel: { color: "#E4EDFF", fontSize: 12 },
  heading: { fontSize: 17, color: colors.text, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  detail: { color: colors.text, fontSize: 13 },
  time: { color: colors.text, fontSize: 12, fontWeight: "700" },
  timeColumn: { width: 76, gap: 5, paddingTop: 12 },
  sessionRow: { flexDirection: "row", gap: 10 },
  sessionCard: {
    flex: 1, minWidth: 0, padding: 14,
    borderRadius: 12, borderWidth: 1,
    borderLeftWidth: 5, borderColor: colors.border,
    backgroundColor: colors.surface, gap: 7,
  },
  courseCard: {
    padding: 15, borderRadius: 14, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.surface,
    gap: 8,
  },
  courseTitle: { fontSize: 15, fontWeight: "800", color: colors.text },
  inline: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 11, height: 11, borderRadius: 6 },
  action: { padding: 8 },
  label: { color: colors.text, fontSize: 13, fontWeight: "700" },
  input: {
    minHeight: 48, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, backgroundColor: colors.surface,
    paddingHorizontal: 13, color: colors.text, fontSize: 14,
  },
  slotGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  slot: {
    minWidth: 54, padding: 12, borderRadius: 9,
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
    alignItems: "center",
  },
  colorCircle: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: "center", justifyContent: "center",
  },
  previewRow: {
    padding: 12, backgroundColor: colors.surface,
    borderRadius: 10, gap: 4,
  },
  primaryButton: {
    backgroundColor: colors.primary, borderRadius: 12,
    padding: 15, alignItems: "center", marginTop: 8,
  },
  buttonText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
  empty: { padding: 24, alignItems: "center", gap: 12 },
  errorBox: {
    padding: 12, backgroundColor: "#FEE2E2",
    borderRadius: 10, gap: 8,
  },
  errorText: { color: "#B91C1C", fontSize: 13, lineHeight: 19 },
  notice: { color: colors.muted, fontSize: 11, lineHeight: 17 },
});
