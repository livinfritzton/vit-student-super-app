import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import clubsData from "../data/clubs.json";
import { colors } from "../theme";

type Club = { id: number; name: string; type: "Club" | "Chapter"; tags: string[] };
const CLUBS = clubsData as Club[];
const TAGS = ["DESIGN", "PERFORMANCE", "PHYSICAL", "THINKING", "CODING", "MACHINES", "SCIENCE", "CULTURE", "SOCIAL", "LEADERSHIP", "BUSINESS"];

const QUESTIONS = [
  { title: "What do you enjoy most in your free time?", answers: [
    ["Drawing, designing or taking photos", "DESIGN"], ["Singing, dancing or acting", "PERFORMANCE"], ["Sports, trekking or working out", "PHYSICAL"], ["Solving puzzles, quizzes or debating", "THINKING"], ["Coding, making apps or playing with data", "CODING"]] },
  { title: "What do you want to gain from joining a club?", answers: [
    ["Leadership skills and the chance to run events", "LEADERSHIP"], ["The satisfaction of helping people and society", "SOCIAL"], ["A closer link to my language, tradition and heritage", "CULTURE"], ["Deeper knowledge of science and research", "SCIENCE"], ["Hands-on experience building real machines", "MACHINES"]] },
  { title: "Which activity sounds the most fun to you?", answers: [
    ["Making posters, concepts or creative visuals", "DESIGN"], ["Performing on stage in front of a crowd", "PERFORMANCE"], ["Joining a marathon, sports meet or yoga session", "PHYSICAL"], ["Winning a quiz or a debate competition", "THINKING"], ["Building a robot, drone or race vehicle", "MACHINES"]] },
  { title: "Which type of event would you sign up for first?", answers: [
    ["A 24-hour hackathon", "CODING"], ["A cultural fest or Pongal celebration", "CULTURE"], ["A forest trek or fitness challenge", "PHYSICAL"], ["A general knowledge quiz or literary contest", "THINKING"], ["A startup pitch or business plan contest", "BUSINESS"]] },
  { title: "Which role suits you best in a team?", answers: [
    ["The organiser who plans and leads everything", "LEADERSHIP"], ["The volunteer who reaches out to people", "SOCIAL"], ["The maker who builds and fixes things", "MACHINES"], ["The artist who gives everything a great look", "DESIGN"], ["The researcher who experiments and finds answers", "SCIENCE"]] },
  { title: "Which area of study excites you the most?", answers: [
    ["Mathematics and programming", "CODING"], ["Physics, light and energy", "SCIENCE"], ["Mechanical, electrical and electronics", "MACHINES"], ["Literature, languages and the arts", "CULTURE"], ["Management, marketing and entrepreneurship", "BUSINESS"]] },
] as const;

type Mode = "survey" | "catalog";
export function ClubFinderScreen({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<Mode>("survey");
  const [answers, setAnswers] = useState<string[]>(Array(6).fill(""));
  const [step, setStep] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");

  const ranked = useMemo(() => {
    const counts = new Map<string, number>();
    answers.forEach(tag => counts.set(tag, (counts.get(tag) ?? 0) + 1));
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const matchedTags = top.map(([tag]) => tag);
    const clubs = CLUBS.map(club => ({ ...club, matches: club.tags.filter(tag => matchedTags.includes(tag)).length }));
    return { matchedTags, clubs: clubs.filter(club => club.matches > 0).sort((a, b) => b.matches - a.matches || matchedTags.indexOf(a.tags[0]) - matchedTags.indexOf(b.tags[0]) || a.id - b.id) };
  }, [answers]);

  const filteredClubs = useMemo(() => CLUBS.filter(club =>
    (!query.trim() || `${club.name} ${club.type} ${club.tags.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase())) &&
    (!tagFilter || club.tags.includes(tagFilter))
  ), [query, tagFilter]);

  function choose(tag: string) {
    setAnswers(current => current.map((value, index) => index === step ? tag : value));
  }
  function resetSurvey() {
    setAnswers(Array(6).fill("")); setStep(0); setShowResults(false);
  }

  return <View style={styles.screen}>
    <View style={styles.header}>
      <Pressable accessibilityLabel="Go back" onPress={onBack} style={styles.back}><Feather name="arrow-left" size={21} color={colors.primary} /></Pressable>
      <View style={{ flex: 1 }}><Text style={styles.title}>Clubs & Events</Text><Text style={styles.subtitle}>Find your place at VIT Chennai</Text></View>
    </View>
    <View style={styles.tabs}>
      {(["survey", "catalog"] as const).map(value => <Pressable key={value} onPress={() => setMode(value)} style={[styles.tab, mode === value && styles.activeTab]}>
        <Text style={[styles.tabText, mode === value && styles.activeTabText]}>{value === "survey" ? "Club Survey" : `Catalog (${CLUBS.length})`}</Text>
      </Pressable>)}
    </View>

    {mode === "survey" ? showResults ? <>
      <View style={styles.resultIntro}><Text style={styles.resultTitle}>Clubs picked for you</Text><Text style={styles.body}>Your strongest interests: {ranked.matchedTags.join(" · ")}</Text></View>
      <ScrollView contentContainerStyle={styles.content}>
        {ranked.clubs.map(club => <ClubCard key={club.id} club={club} match={club.matches} />)}
        <Pressable onPress={resetSurvey} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Retake survey</Text></Pressable>
      </ScrollView>
    </> : <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.progress}>QUESTION {step + 1} OF 6</Text>
      <Text style={styles.question}>{QUESTIONS[step].title}</Text>
      {QUESTIONS[step].answers.map(([label, tag]) => <Pressable key={tag} onPress={() => choose(tag)} style={[styles.answer, answers[step] === tag && styles.answerSelected]}>
        <View style={[styles.radio, answers[step] === tag && styles.radioSelected]} />
        <Text style={[styles.answerText, answers[step] === tag && styles.answerTextSelected]}>{label}</Text>
      </Pressable>)}
      <View style={styles.navRow}>
        <Pressable onPress={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0} style={[styles.navButton, step === 0 && styles.disabled]}><Text style={styles.navText}>Back</Text></Pressable>
        <Pressable onPress={() => step < 5 ? setStep(s => s + 1) : setShowResults(true)} disabled={!answers[step]} style={[styles.navButton, styles.primaryButton, !answers[step] && styles.disabled]}><Text style={[styles.navText, styles.primaryText]}>{step < 5 ? "Next" : "See my matches"}</Text></Pressable>
      </View>
      <Text style={styles.hint}>Choose one answer. Your top three interest tags will be matched against the club list.</Text>
    </ScrollView> : <>
      <View style={styles.searchBox}><Feather name="search" size={17} color={colors.muted} /><TextInput value={query} onChangeText={setQuery} placeholder="Search clubs, chapters or interests" placeholderTextColor={colors.muted} style={styles.searchInput} />{!!query && <Pressable onPress={() => setQuery("")}><Feather name="x-circle" size={17} color={colors.muted} /></Pressable>}</View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {["", ...TAGS].map(tag => <Pressable key={tag || "all"} onPress={() => setTagFilter(tag)} style={[styles.filter, tagFilter === tag && styles.filterActive]}><Text style={[styles.filterText, tagFilter === tag && styles.filterTextActive]}>{tag || "All"}</Text></Pressable>)}
      </ScrollView>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.body}>{filteredClubs.length} of {CLUBS.length} clubs and chapters</Text>
        {filteredClubs.map(club => <ClubCard key={club.id} club={club} />)}
      </ScrollView>
    </>}
  </View>;
}

function ClubCard({ club, match }: { club: Club & { matches?: number }; match?: number }) {
  return <View style={styles.card}>
    <View style={styles.cardTop}><Text style={styles.clubName}>{club.name}</Text><Text style={styles.type}>{club.type}</Text></View>
    {!!match && <Text style={styles.match}>{match} matching {match === 1 ? "interest" : "interests"}</Text>}
    <View style={styles.tagRow}>{club.tags.map(tag => <Text key={tag} style={styles.tag}>{tag}</Text>)}</View>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingVertical: 14 }, back: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }, title: { fontSize: 21, fontWeight: "800", color: colors.text }, subtitle: { color: colors.muted, fontSize: 13, marginTop: 3 },
  tabs: { flexDirection: "row", marginHorizontal: 20, marginBottom: 10, borderRadius: 13, padding: 4, backgroundColor: "#E8EDF5" }, tab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 10 }, activeTab: { backgroundColor: colors.primary }, tabText: { color: colors.muted, fontWeight: "700", fontSize: 13 }, activeTabText: { color: "#FFF" },
  content: { padding: 20, paddingTop: 12, paddingBottom: 32 }, progress: { color: colors.primary, fontSize: 12, fontWeight: "800", letterSpacing: 1, marginBottom: 10 }, question: { fontSize: 21, lineHeight: 28, color: colors.text, fontWeight: "800", marginBottom: 18 }, answer: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 14, marginBottom: 9 }, answerSelected: { borderColor: colors.primary, backgroundColor: "#EAF2FF" }, radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 2, borderColor: "#A8B2C1" }, radioSelected: { borderColor: colors.primary, backgroundColor: colors.primary }, answerText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20 }, answerTextSelected: { color: colors.primary, fontWeight: "700" }, navRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 12, gap: 10 }, navButton: { minWidth: 90, paddingHorizontal: 18, paddingVertical: 13, borderRadius: 12, backgroundColor: "#E8EDF5", alignItems: "center" }, primaryButton: { backgroundColor: colors.primary, flex: 1 }, navText: { color: colors.primary, fontWeight: "700" }, primaryText: { color: "#FFF" }, disabled: { opacity: 0.4 }, hint: { marginTop: 16, color: colors.muted, fontSize: 12, lineHeight: 18 },
  resultIntro: { paddingHorizontal: 20, paddingVertical: 8 }, resultTitle: { fontSize: 21, color: colors.text, fontWeight: "800" }, body: { fontSize: 13, lineHeight: 19, color: colors.muted, marginBottom: 10 }, secondaryButton: { alignItems: "center", padding: 14, borderRadius: 12, backgroundColor: "#E8EDF5", marginVertical: 10 }, secondaryButtonText: { color: colors.primary, fontWeight: "700" },
  searchBox: { marginHorizontal: 20, marginBottom: 9, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13, height: 46, flexDirection: "row", gap: 9, alignItems: "center", paddingHorizontal: 12 }, searchInput: { flex: 1, color: colors.text, fontSize: 14 }, filters: { paddingHorizontal: 20, paddingBottom: 8, gap: 7 }, filter: { borderRadius: 15, paddingVertical: 7, paddingHorizontal: 11, backgroundColor: "#E8EDF5" }, filterActive: { backgroundColor: colors.primary }, filterText: { fontSize: 11, color: colors.muted, fontWeight: "700" }, filterTextActive: { color: "#FFF" },
  card: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 10 }, cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 8 }, clubName: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: "700" }, type: { color: colors.primary, fontSize: 10, fontWeight: "800", backgroundColor: "#EAF2FF", overflow: "hidden", borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4 }, match: { fontSize: 11, color: colors.green, fontWeight: "700", marginTop: 7 }, tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 9 }, tag: { color: "#53637B", fontSize: 10, fontWeight: "700", backgroundColor: "#F0F3F8", borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4 },
});
