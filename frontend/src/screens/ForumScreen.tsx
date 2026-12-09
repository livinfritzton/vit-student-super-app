import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";
import {
  FORUM_CATEGORIES,
  ForumCategory,
  ForumPost,
  ForumReply,
  ForumSort,
  getForumPosts,
  getForumReplies,
} from "../services/forumApi";

const CATEGORY_INFO: Record<
  ForumCategory,
  {
    icon: React.ComponentProps<typeof Feather>["name"];
    color: string;
    description: string;
  }
> = {
  "Academic Doubts": {
    icon: "book-open",
    color: "#2563EB",
    description: "Ask and learn",
  },
  "Study Resources": {
    icon: "file-text",
    color: "#9333EA",
    description: "Notes and resources",
  },
  "Lost & Found": {
    icon: "search",
    color: "#EA580C",
    description: "Recover belongings",
  },
  "Borrow & Lend": {
    icon: "repeat",
    color: "#16845B",
    description: "Academic essentials",
  },
  "Campus Help": {
    icon: "map-pin",
    color: "#0891B2",
    description: "Campus questions",
  },
  "General Discussion": {
    icon: "message-circle",
    color: "#475569",
    description: "Student discussions",
  },
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function ForumScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const { width } = useWindowDimensions();

  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [category, setCategory] =
    useState<ForumCategory | "All">("All");

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<ForumSort>("latest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [selected, setSelected] =
    useState<ForumPost | null>(null);

  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState("");

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    getForumPosts({ limit: 50 })
      .then(data => {
        if (active) setPosts(data);
      })
      .catch(err => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load discussions."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (!selected) return;

    let active = true;

    setReplies([]);
    setReplyLoading(true);
    setReplyError("");

    getForumReplies(selected.id)
      .then(data => {
        if (active) setReplies(data);
      })
      .catch(err => {
        if (active) {
          setReplyError(
            err instanceof Error
              ? err.message
              : "Unable to load replies."
          );
        }
      })
      .finally(() => {
        if (active) setReplyLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selected]);

  const visiblePosts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return posts
      .filter(post => {
        if (
          category !== "All" &&
          post.category !== category
        ) {
          return false;
        }

        return (
          !term ||
          `${post.title} ${post.content} ${post.category}`
            .toLowerCase()
            .includes(term)
        );
      })
      .sort((a, b) => {
        if (sort === "popular") {
          return b.votes - a.votes || b.id - a.id;
        }

        return (
          new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime() ||
          b.id - a.id
        );
      });
  }, [posts, category, search, sort]);

  function goBack() {
    if (selected) {
      setSelected(null);
    } else {
      onBack();
    }
  }

  function renderPost(post: ForumPost) {
    const info = CATEGORY_INFO[post.category];

    return (
      <Pressable
        key={post.id}
        onPress={() => setSelected(post)}
        style={styles.postCard}
      >
        <View style={styles.row}>
          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: info.color + "15" },
            ]}
          >
            <Feather
              name={info.icon}
              size={13}
              color={info.color}
            />
            <Text
              style={[
                styles.badgeText,
                { color: info.color },
              ]}
            >
              {post.category}
            </Text>
          </View>

          <Text style={styles.demoLabel}>DEMO</Text>
        </View>

        <Text style={styles.postTitle}>
          {post.title}
        </Text>

        <Text
          style={styles.bodyText}
          numberOfLines={3}
        >
          {post.content}
        </Text>

        <Text style={styles.meta}>
          {post.author} | {formatDate(post.created_at)}
        </Text>

        <View style={styles.postFooter}>
          <View style={styles.stat}>
            <Feather
              name="arrow-up"
              size={17}
              color={colors.primary}
            />
            <Text style={styles.statText}>
              {post.votes}
            </Text>
          </View>

          <View style={styles.stat}>
            <Feather
              name="message-circle"
              size={17}
              color={colors.muted}
            />
            <Text style={styles.statText}>
              {post.reply_count} replies
            </Text>
          </View>

          <View style={{ flex: 1 }} />

          <Feather
            name="chevron-right"
            size={19}
            color={colors.muted}
          />
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Go back"
          onPress={goBack}
          style={styles.iconButton}
        >
          <Feather
            name="arrow-left"
            size={22}
            color={colors.primary}
          />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {selected ? "Discussion" : "Campus Connect"}
          </Text>
          <Text style={styles.meta}>
            VIT Chennai Student Community
          </Text>
        </View>

        {!selected && (
          <Pressable
            accessibilityLabel="Refresh discussions"
            style={styles.iconButton}
            onPress={() => setRefreshKey(v => v + 1)}
          >
            <Feather
              name="refresh-cw"
              size={20}
              color={colors.primary}
            />
          </Pressable>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.notice}>
          <Feather
            name="info"
            size={18}
            color={colors.primary}
          />
          <Text style={styles.noticeText}>
            Prototype mode. All discussions are sample
            content. Public posting is not enabled.
          </Text>
        </View>

        {selected ? (
          <>
            <View style={styles.postCard}>
              <Text style={styles.meta}>
                {selected.category}
              </Text>

              <Text style={styles.detailTitle}>
                {selected.title}
              </Text>

              <Text style={styles.meta}>
                {selected.author} |{" "}
                {formatDate(selected.created_at)}
              </Text>

              <Text style={styles.bodyText}>
                {selected.content}
              </Text>

              <View style={styles.postFooter}>
                <Feather
                  name="arrow-up"
                  size={18}
                  color={colors.primary}
                />
                <Text style={styles.statText}>
                  {selected.votes} votes
                </Text>
              </View>
            </View>

            <Text style={styles.heading}>
              Replies
            </Text>

            {replyLoading ? (
              <ActivityIndicator
                color={colors.primary}
              />
            ) : replyError ? (
              <Text style={styles.errorText}>
                {replyError}
              </Text>
            ) : replies.length === 0 ? (
              <View style={styles.postCard}>
                <Text style={styles.meta}>
                  No replies yet.
                </Text>
              </View>
            ) : (
              replies.map(reply => (
                <View
                  key={reply.id}
                  style={styles.postCard}
                >
                  <Text style={styles.author}>
                    {reply.author}
                  </Text>

                  <Text style={styles.meta}>
                    {formatDate(reply.created_at)}
                  </Text>

                  <Text style={styles.bodyText}>
                    {reply.content}
                  </Text>
                </View>
              ))
            )}
          </>
        ) : (
          <>
            <View style={styles.hero}>
              <Feather
                name="users"
                size={32}
                color="#FFFFFF"
              />

              <Text style={styles.heroTitle}>
                Your campus. Your community.
              </Text>

              <Text style={styles.heroSubtitle}>
                Learn, share and discover together.
              </Text>
            </View>

            <View style={styles.searchBox}>
              <Feather
                name="search"
                size={20}
                color={colors.muted}
              />

              <TextInput
                style={styles.searchInput}
                placeholder="Search discussions..."
                placeholderTextColor={colors.muted}
                value={search}
                onChangeText={setSearch}
                maxLength={150}
              />

              {!!search && (
                <Pressable
                  accessibilityLabel="Clear search"
                  onPress={() => setSearch("")}
                >
                  <Feather
                    name="x"
                    size={18}
                    color={colors.muted}
                  />
                </Pressable>
              )}
            </View>

            <View style={styles.row}>
              <Text style={styles.heading}>
                Explore Categories
              </Text>

              <Pressable
                onPress={() => setCategory("All")}
              >
                <Text style={styles.link}>
                  View all
                </Text>
              </Pressable>
            </View>

            <View style={styles.categoryGrid}>
              {FORUM_CATEGORIES.map(item => {
                const info = CATEGORY_INFO[item];
                const active = category === item;

                return (
                  <Pressable
                    key={item}
                    onPress={() =>
                      setCategory(active ? "All" : item)
                    }
                    style={[
                      styles.categoryCard,
                      {
                        width:
                          width >= 850 ? "32%" : "48%",
                        borderColor: active
                          ? info.color
                          : colors.border,
                        backgroundColor: active
                          ? info.color + "10"
                          : colors.surface,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.categoryIcon,
                        {
                          backgroundColor:
                            info.color + "15",
                        },
                      ]}
                    >
                      <Feather
                        name={info.icon}
                        size={23}
                        color={info.color}
                      />
                    </View>

                    <Text style={styles.categoryTitle}>
                      {item}
                    </Text>

                    <Text style={styles.meta}>
                      {info.description}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heading}>
                  {category === "All"
                    ? "Discussions"
                    : category}
                </Text>

                <Text style={styles.meta}>
                  {visiblePosts.length} discussions
                </Text>
              </View>

              <View style={styles.sortGroup}>
                {(["latest", "popular"] as ForumSort[])
                  .map(item => (
                    <Pressable
                      key={item}
                      onPress={() => setSort(item)}
                      style={[
                        styles.sortButton,
                        sort === item &&
                          styles.sortActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.sortText,
                          sort === item && {
                            color: "#FFFFFF",
                          },
                        ]}
                      >
                        {item === "latest"
                          ? "Latest"
                          : "Popular"}
                      </Text>
                    </Pressable>
                  ))}
              </View>
            </View>

            {loading ? (
              <ActivityIndicator
                size="large"
                color={colors.primary}
              />
            ) : error ? (
              <View style={styles.postCard}>
                <Text style={styles.errorText}>
                  {error}
                </Text>

                <Pressable
                  onPress={() =>
                    setRefreshKey(v => v + 1)
                  }
                >
                  <Text style={styles.link}>
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : visiblePosts.length === 0 ? (
              <View style={styles.empty}>
                <Feather
                  name="message-circle"
                  size={38}
                  color={colors.muted}
                />

                <Text style={styles.heading}>
                  No discussions found
                </Text>

                <Text style={styles.meta}>
                  Try another category or search.
                </Text>

                <Pressable
                  onPress={() => {
                    setSearch("");
                    setCategory("All");
                  }}
                >
                  <Text style={styles.link}>
                    Clear filters
                  </Text>
                </Pressable>
              </View>
            ) : (
              visiblePosts.map(renderPost)
            )}
          </>
        )}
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
    gap: 12,
    padding: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.text,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
    width: "100%",
    maxWidth: 1100,
    alignSelf: "center",
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.paleBlue,
    padding: 12,
    borderRadius: 12,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: colors.primary,
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 22,
    gap: 10,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  heroSubtitle: {
    color: "#DCEAFF",
    fontSize: 14,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    gap: 10,
    minHeight: 50,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    paddingVertical: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heading: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.text,
  },
  link: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  categoryCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 8,
    minHeight: 125,
  },
  categoryIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  sortGroup: {
    flexDirection: "row",
    backgroundColor: colors.paleBlue,
    borderRadius: 10,
    padding: 3,
  },
  sortButton: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
  },
  sortActive: {
    backgroundColor: colors.primary,
  },
  sortText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  postCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    padding: 16,
    gap: 11,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  demoLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: "700",
  },
  postTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 23,
  },
  detailTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 31,
  },
  bodyText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 22,
  },
  postFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: 12,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  statText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  author: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  empty: {
    padding: 30,
    alignItems: "center",
    gap: 12,
  },
  errorText: {
    color: "#B91C1C",
    fontSize: 14,
  },
});
