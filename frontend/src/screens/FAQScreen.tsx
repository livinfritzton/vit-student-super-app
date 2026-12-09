import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  FAQ_DATA,
  FAQ_CATEGORIES,
  FAQCategory,
} from "../data/faqData";
import { colors } from "../theme";

const ICONS: Record<
  FAQCategory,
  React.ComponentProps<typeof Feather>["name"]
> = {
  "Academics": "book-open",
  "Exams & Grading": "file-text",
  "Attendance": "check-square",
  "VTOP": "monitor",
  "Campus Facilities": "map-pin",
  "Transport": "truck",
  "Hostel & Mess": "home",
  "Clubs & Events": "users",
  "Library": "book",
  "Student Support": "help-circle",
};

export function FAQScreen({ onBack }: { onBack: () => void }) {
  const [category, setCategory] = useState<FAQCategory | null>(null);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const query = search.trim().toLowerCase();

  const results = FAQ_DATA.filter(item =>
    query
      ? `${item.category} ${item.question} ${item.answer}`
          .toLowerCase()
          .includes(query)
      : item.category === category
  );

  function goBack() {
    if (category || search) {
      setCategory(null);
      setSearch("");
      setExpanded(null);
    } else {
      onBack();
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          onPress={goBack}
          style={styles.back}
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={21} color={colors.primary} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {category || "FAQ"}
          </Text>
          <Text style={styles.subtitle}>
            VIT Chennai Student Help Centre
          </Text>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Feather name="search" size={19} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search questions..."
          placeholderTextColor={colors.muted}
          style={styles.input}
          autoCapitalize="none"
        />
        {!!search && (
          <Pressable
            onPress={() => setSearch("")}
            accessibilityLabel="Clear search"
          >
            <Feather name="x-circle" size={19} color={colors.muted} />
          </Pressable>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {!category && !query ? (
          <>
            <Text style={styles.heading}>Browse Categories</Text>
            <Text style={styles.subtitle}>
              {FAQ_DATA.length} frequently asked questions
            </Text>

            <View style={styles.grid}>
              {FAQ_CATEGORIES.map(item => (
                <Pressable
                  key={item}
                  style={styles.categoryCard}
                  onPress={() => {
                    setCategory(item);
                    setExpanded(null);
                  }}
                >
                  <View style={styles.iconBox}>
                    <Feather
                      name={ICONS[item]}
                      size={24}
                      color={colors.primary}
                    />
                  </View>

                  <Text style={styles.categoryTitle}>{item}</Text>

                  <Text style={styles.subtitle}>
                    {FAQ_DATA.filter(f => f.category === item).length} questions
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <>
            <Text style={styles.heading}>
              {query ? "Search Results" : category}
            </Text>

            <Text style={styles.subtitle}>
              {results.length} questions found
            </Text>

            {results.length === 0 && (
              <View style={styles.empty}>
                <Feather name="search" size={30} color={colors.muted} />
                <Text style={styles.subtitle}>No matching questions</Text>
              </View>
            )}

            {results.map(item => {
              const key = `${item.category}-${item.question}`;
              const isOpen = expanded === key;

              return (
                <View key={key} style={styles.questionCard}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isOpen }}
                    onPress={() => setExpanded(isOpen ? null : key)}
                    style={styles.questionRow}
                  >
                    <View style={{ flex: 1 }}>
                      {query && (
                        <Text style={styles.categoryLabel}>
                          {item.category}
                        </Text>
                      )}
                      <Text style={styles.question}>
                        {item.question}
                      </Text>
                    </View>

                    <Feather
                      name={isOpen ? "chevron-up" : "chevron-down"}
                      size={20}
                      color={colors.primary}
                    />
                  </Pressable>

                  {isOpen && (
                    <View style={styles.answerBox}>
                      <Text style={styles.answer}>{item.answer}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </>
        )}

        <View style={styles.notice}>
          <Feather name="info" size={17} color={colors.muted} />
          <Text style={styles.noticeText}>
            For official rules, deadlines and academic policies,
            refer to current university notices.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    gap: 12,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  searchBox: {
    marginHorizontal: 20,
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 13,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 10,
  },
  content: {
    padding: 20,
    paddingTop: 5,
    paddingBottom: 30,
    width: "100%",
    maxWidth: 1000,
    alignSelf: "center",
  },
  heading: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
    marginTop: 16,
  },
  categoryCard: {
    width: "48%",
    minHeight: 130,
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 7,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  questionCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    marginTop: 12,
    overflow: "hidden",
  },
  questionRow: {
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  question: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  categoryLabel: {
    fontSize: 11,
    color: colors.primary,
    marginBottom: 6,
  },
  answerBox: {
    borderTopWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  answer: {
    fontSize: 13,
    lineHeight: 21,
    color: colors.muted,
  },
  empty: {
    padding: 30,
    alignItems: "center",
    gap: 10,
  },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 22,
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    color: colors.muted,
  },
});
