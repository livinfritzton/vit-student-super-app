import { emptyForumState, loadForumState, saveForumState, toggleForumItem, createLocalId, REPORT_REASONS, ReportReason, ForumLocalState } from "../services/forumStorage";
import React, { useEffect, useMemo, useRef, useState } from "react";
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

  const [local, setLocal] = useState(emptyForumState);
  const localRef = useRef<ForumLocalState>(emptyForumState());
  const savingRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"All" | "Saved" | "My Posts">("All");
  const [composer, setComposer] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [draftCategory, setDraftCategory] =
    useState<ForumCategory>("Academic Doubts");
  const [replyDraft, setReplyDraft] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [settings, setSettings] = useState(false);

  useEffect(() => {
    let active = true;

    loadForumState()
      .then(data => {
        if (!active) return;
        localRef.current = data;
        setLocal(data);
        setReady(true);
      })
      .catch(() => {
        if (active) {
          setMessage("Unable to load local storage. Restart the screen.");
        }
      });

    return () => { active = false; };
  }, []);

  async function updateLocal(
    updater: (state: ForumLocalState) => ForumLocalState
  ): Promise<boolean> {
    if (!ready || savingRef.current) return false;

    savingRef.current = true;
    setSaving(true);

    try {
      const next = updater(localRef.current);
      await saveForumState(next);
      localRef.current = next;
      setLocal(next);
      setMessage("");
      return true;
    } catch {
      setMessage("Unable to save changes. Please try again.");
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function action(
    label: string,
    handler: () => void,
    active = false
  ) {
    return (
      <Pressable
        key={label}
        disabled={!ready || saving}
        onPress={handler}
        style={{
          padding: 10,
          borderRadius: 10,
          backgroundColor: active
            ? colors.primary : colors.paleBlue,
          opacity: !ready || saving ? 0.5 : 1,
        }}
      >
        <Text style={{
          fontSize: 12,
          fontWeight: "700",
          color: active ? "#FFFFFF" : colors.primary,
        }}>
          {label}
        </Text>
      </Pressable>
    );
  }

  async function createPost() {
    const title = draftTitle.trim();
    const content = draftContent.trim();

    if (title.length < 5 || content.length < 10) {
      setMessage("Enter a title of at least 5 characters and a description of at least 10.");
      return;
    }

    const post: ForumPost = {
      id: createLocalId(),
      title,
      content,
      category: draftCategory,
      author: "You (Local Demo)",
      created_at: new Date().toISOString(),
      votes: 0,
      reply_count: 0,
      is_demo: true,
    };

    const ok = await updateLocal(state => ({
      ...state,
      posts: [post, ...state.posts],
    }));

    if (ok) {
      setDraftTitle("");
      setDraftContent("");
      setComposer(false);
      setTab("My Posts");
      setCategory("All");
      setSearch("");
      setMessage("Discussion saved on this device only.");
    }
  }

  async function createReply(postId: number) {
    const content = replyDraft.trim();

    if (content.length < 2) {
      setMessage("Enter a reply of at least 2 characters.");
      return;
    }

    const reply: ForumReply = {
      id: createLocalId(),
      post_id: postId,
      author: "You (Local Demo)",
      content,
      created_at: new Date().toISOString(),
      is_demo: true,
    };

    const ok = await updateLocal(state => ({
      ...state,
      replies: [...state.replies, reply],
    }));

    if (ok) {
      setReplyDraft("");
      setMessage("Reply saved locally.");
    }
  }

  function voteCount(post: ForumPost) {
    return post.votes + (local.votes.includes(post.id) ? 1 : 0);
  }

  function replyCount(post: ForumPost) {
    return post.reply_count +
      local.replies.filter(r => r.post_id === post.id).length;
  }

  async function reportPost(id: number, reason: ReportReason) {
    const ok = await updateLocal(state => ({
      ...state,
      reports: [
        ...state.reports.filter(r => r.postId !== id),
        {
          postId: id,
          reason,
          createdAt: new Date().toISOString(),
        },
      ],
    }));

    if (ok) {
      setReportOpen(false);
      setMessage("Demo report recorded locally. No moderator has been notified.");
    }
  }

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

    (selected.id < 0 ? Promise.resolve([] as ForumReply[]) : getForumReplies(selected.id))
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

    return [...local.posts, ...posts]
      .filter(post => !local.blockedAuthors.includes(post.author))
      .filter(post => !local.reports.some(r => r.postId === post.id))
      .filter(post => tab !== "Saved" || local.bookmarks.includes(post.id))
      .filter(post => tab !== "My Posts" || post.id < 0)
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
          return voteCount(b) - voteCount(a) || b.id - a.id;
        }

        return (
          new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime() ||
          b.id - a.id
        );
      });
  }, [posts, category, search, sort, local, tab]);

  function goBack() {
    setMessage("");
    setReportOpen(false);
    setDeleteOpen(false);
    setReplyDraft("");

    if (composer || settings) {
      setComposer(false);
      setSettings(false);
      return;
    }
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
        onPress={() => {
          setSelected(post);
          setMessage("");
          setReportOpen(false);
          setDeleteOpen(false);
          setReplyDraft("");
        }}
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
              {voteCount(post)}
            </Text>
          </View>

          <View style={styles.stat}>
            <Feather
              name="message-circle"
              size={17}
              color={colors.muted}
            />
            <Text style={styles.statText}>
              {replyCount(post)} replies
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
            Local demo only. Use fictional information.
            Do not enter names, contact details or private student information.
          </Text>
        </View>

        {!!message && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{message}</Text>
          </View>
        )}

        {!ready && (
          <Text style={styles.meta}>
            Local interactions are unavailable until storage loads.
          </Text>
        )}

        {composer ? (
          <View style={styles.postCard}>
            <Text style={styles.heading}>Create discussion</Text>

            <Text style={styles.meta}>
              This discussion will remain on this device.
            </Text>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {FORUM_CATEGORIES.map(item =>
                action(item, () => setDraftCategory(item), draftCategory === item)
              )}
            </View>

            <TextInput
              style={styles.formInput}
              placeholder="Discussion title"
              value={draftTitle}
              onChangeText={setDraftTitle}
              maxLength={150}
            />

            <TextInput
              style={[styles.formInput, { minHeight: 130, textAlignVertical: "top" }]}
              placeholder="Write a sample discussion..."
              value={draftContent}
              onChangeText={setDraftContent}
              multiline
              maxLength={3000}
            />

            <Text style={styles.meta}>
              {draftContent.length}/3000 characters
            </Text>

            <View style={styles.actionRow}>
              {action("Save discussion", createPost, true)}
              {action("Cancel", () => setComposer(false))}
            </View>
          </View>
        ) : settings ? (
          <View style={styles.postCard}>
            <Text style={styles.heading}>Community settings</Text>

            <Text style={styles.bodyText}>
              Be respectful. Do not share personal information,
              harass other users or arrange private meetings.
              Use official campus channels for safety concerns.
            </Text>

            <Text style={styles.heading}>Blocked demo authors</Text>

            {local.blockedAuthors.length === 0 && (
              <Text style={styles.meta}>No blocked authors.</Text>
            )}

            {local.blockedAuthors.map(author => (
              <View key={author} style={styles.row}>
                <Text style={styles.bodyText}>{author}</Text>
                {action("Unblock", () => {
                  void updateLocal(state => ({
                    ...state,
                    blockedAuthors: state.blockedAuthors.filter(a => a !== author),
                  }));
                })}
              </View>
            ))}

            <Text style={styles.heading}>Local reports</Text>

            {local.reports.length === 0 && (
              <Text style={styles.meta}>No reports recorded.</Text>
            )}

            {local.reports.map(report => (
              <View key={report.postId} style={styles.postCard}>
                <Text style={styles.bodyText}>{report.reason}</Text>
                <Text style={styles.meta}>Demo report only</Text>
                {action("Restore discussion", () => {
                  void updateLocal(state => ({
                    ...state,
                    reports: state.reports.filter(r => r.postId !== report.postId),
                  }));
                })}
              </View>
            ))}

            {action("Back to discussions", () => setSettings(false))}
          </View>
        ) : selected ? (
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
                  {voteCount(selected)} votes
                </Text>
              </View>
            </View>

            <View style={styles.postCard}>
              <View style={styles.actionRow}>
                {action(
                  local.votes.includes(selected.id) ? "Upvoted" : "Upvote",
                  () => {
                    void updateLocal(state => ({
                      ...state,
                      votes: toggleForumItem(state.votes, selected.id),
                    }));
                  },
                  local.votes.includes(selected.id)
                )}

                {action(
                  local.bookmarks.includes(selected.id) ? "Saved" : "Bookmark",
                  () => {
                    void updateLocal(state => ({
                      ...state,
                      bookmarks: toggleForumItem(state.bookmarks, selected.id),
                    }));
                  },
                  local.bookmarks.includes(selected.id)
                )}

                {selected.id > 0 && action("Report", () => {
                  setReportOpen(v => !v);
                })}

                {selected.id > 0 && action("Block author", async () => {
                  const ok = await updateLocal(state => ({
                    ...state,
                    blockedAuthors: [...new Set([
                      ...state.blockedAuthors, selected.author
                    ])],
                  }));
                  if (ok) {
                    setSelected(null);
                    setMessage("Demo author blocked locally.");
                  }
                })}

                {selected.id < 0 && action("Delete post", () => {
                  setDeleteOpen(v => !v);
                })}
              </View>

              {deleteOpen && (
                <View style={styles.postCard}>
                  <Text style={styles.bodyText}>
                    Delete this local discussion and its replies?
                  </Text>
                  {action("Confirm deletion", async () => {
                    const id = selected.id;
                    const ok = await updateLocal(state => ({
                      ...state,
                      posts: state.posts.filter(p => p.id !== id),
                      replies: state.replies.filter(r => r.post_id !== id),
                      votes: state.votes.filter(v => v !== id),
                      bookmarks: state.bookmarks.filter(v => v !== id),
                      reports: state.reports.filter(r => r.postId !== id),
                    }));
                    if (ok) {
                      setSelected(null);
                      setDeleteOpen(false);
                    }
                  })}
                  {action("Cancel deletion", () => setDeleteOpen(false))}
                </View>
              )}

              {reportOpen && (
                <View style={{ gap: 8 }}>
                  <Text style={styles.heading}>Report reason</Text>
                  <Text style={styles.meta}>
                    Reports are local simulations only.
                  </Text>
                  {REPORT_REASONS.map(reason =>
                    action(reason, async () => {
                      await reportPost(selected.id, reason);
                      if (localRef.current.reports.some(r => r.postId === selected.id)) {
                        setSelected(null);
                      }
                    })
                  )}
                </View>
              )}
            </View>

            <Text style={styles.heading}>
              Replies
            </Text>

            <View style={styles.postCard}>
              <TextInput
                style={[styles.formInput, { minHeight: 80 }]}
                placeholder="Write a sample reply..."
                value={replyDraft}
                onChangeText={setReplyDraft}
                multiline
                maxLength={1500}
              />
              {action("Add local reply", () => {
                void createReply(selected.id);
              }, true)}
            </View>

            {replyLoading ? (
              <ActivityIndicator
                color={colors.primary}
              />
            ) : replyError ? (
              <Text style={styles.errorText}>
                {replyError}
              </Text>
            ) : [...replies, ...local.replies.filter(r => r.post_id === selected.id)].filter(r => !local.blockedAuthors.includes(r.author)).length === 0 ? (
              <View style={styles.postCard}>
                <Text style={styles.meta}>
                  No replies yet.
                </Text>
              </View>
            ) : (
              [...replies, ...local.replies.filter(r => r.post_id === selected.id)].filter(r => !local.blockedAuthors.includes(r.author)).map(reply => (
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

            <View style={styles.actionRow}>
              {action("+ New discussion", () => {
                setComposer(true);
                setMessage("");
              }, true)}

              {action("Community settings", () => {
                setSettings(true);
                setMessage("");
              })}
            </View>

            <View style={styles.actionRow}>
              {(["All", "Saved", "My Posts"] as const).map(item =>
                action(item, () => {
                  setTab(item);
                  setCategory("All");
                  setSearch("");
                }, tab === item)
              )}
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
  formInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.background,
    color: colors.text,
    padding: 12,
    fontSize: 14,
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
  },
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
