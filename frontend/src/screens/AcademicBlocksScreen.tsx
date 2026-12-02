
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";

import { colors } from "../theme";
import {
  AcademicBlock,
  getAcademicBlocks,
} from "../services/api";

export function AcademicBlocksScreen({
  onBack,
}: {
  onBack: () => void;
}) {
  const [blocks, setBlocks] = useState<AcademicBlock[]>([]);
  const [selectedBlock, setSelectedBlock] = useState("AB1");
  const [selectedFloor, setSelectedFloor] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBlocks = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAcademicBlocks();
      setBlocks(data.blocks);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load academic blocks"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBlocks();
  }, []);

  const activeBlock = blocks.find(
    (block) => block.id === selectedBlock
  );

  const query = search.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!query) return [];

    const results: {
      block: string;
      floor: string;
      room: string | null;
      name: string;
    }[] = [];

    for (const block of blocks) {
      for (const floor of block.floors) {
        for (const room of floor.rooms) {
          const searchable = [
            block.id,
            floor.floor,
            room.room ?? "",
            room.name,
            `${block.id}-${room.room ?? ""}`,
          ]
            .join(" ")
            .toLowerCase();

          if (searchable.includes(query)) {
            results.push({
              block: block.id,
              floor: floor.floor,
              room: room.room,
              name: room.name,
            });
          }
        }
      }

      for (const landmark of block.landmarks) {
        const searchable = [
          block.id,
          landmark.name,
          landmark.location ?? "",
        ]
          .join(" ")
          .toLowerCase();

        if (searchable.includes(query)) {
          results.push({
            block: block.id,
            floor: landmark.location ?? "Location not specified",
            room: null,
            name: landmark.name,
          });
        }
      }
    }

    return results;
  }, [blocks, query]);

  const visibleFloors =
    activeBlock?.floors.filter(
      (floor) =>
        selectedFloor === "All" ||
        floor.floor === selectedFloor
    ) ?? [];

  const renderRoom = (
    name: string,
    room: string | null,
    subtitle?: string
  ) => (
    <View style={styles.roomCard}>
      <View style={styles.roomIcon}>
        <Feather
          name="map-pin"
          size={18}
          color={colors.primary}
        />
      </View>

      <View style={styles.roomInfo}>
        <Text style={styles.roomName}>{name}</Text>

        {subtitle ? (
          <Text style={styles.roomSubtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {room ? (
        <View style={styles.roomBadge}>
          <Text style={styles.roomNumber}>
            {room}
          </Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backButton}
          accessibilityLabel="Back to Academics"
        >
          <Feather
            name="arrow-left"
            size={24}
            color={colors.primary}
          />
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>
            Academic Blocks
          </Text>
          <Text style={styles.headerSubtitle}>
            Find labs, rooms and facilities
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
          <Text style={styles.muted}>
            Loading academic blocks...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Feather
            name="alert-circle"
            size={36}
            color={colors.muted}
          />

          <Text style={styles.muted}>{error}</Text>

          <Pressable
            style={styles.retryButton}
            onPress={loadBlocks}
          >
            <Text style={styles.retryText}>
              Try Again
            </Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.searchBox}>
            <Feather
              name="search"
              size={20}
              color={colors.muted}
            />

            <TextInput
              style={styles.searchInput}
              placeholder="Search labs, rooms, AB1-205..."
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
              autoCapitalize="none"
            />

            {search.length > 0 && (
              <Pressable
                onPress={() => setSearch("")}
                accessibilityLabel="Clear search"
              >
                <Feather
                  name="x-circle"
                  size={20}
                  color={colors.muted}
                />
              </Pressable>
            )}
          </View>

          {query ? (
            <View>
              <Text style={styles.sectionTitle}>
                Search Results ({searchResults.length})
              </Text>

              {searchResults.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Feather
                    name="search"
                    size={30}
                    color={colors.muted}
                  />

                  <Text style={styles.muted}>
                    No matching rooms or facilities
                  </Text>
                </View>
              ) : (
                searchResults.map((result, index) => (
                  <View key={`search-${index}`}>
                    {renderRoom(
                      result.name,
                      result.room,
                      `${result.block} - ${result.floor}`
                    )}
                  </View>
                ))
              )}
            </View>
          ) : (
            <>
              <View style={styles.blockSelector}>
                {blocks.map((block) => (
                  <Pressable
                    key={block.id}
                    onPress={() => {
                      setSelectedBlock(block.id);
                      setSelectedFloor("All");
                    }}
                    style={[
                      styles.blockButton,
                      selectedBlock === block.id &&
                        styles.blockButtonActive,
                    ]}
                  >
                    <Feather
                      name="grid"
                      size={20}
                      color={
                        selectedBlock === block.id
                          ? "#FFFFFF"
                          : colors.primary
                      }
                    />

                    <Text
                      style={[
                        styles.blockText,
                        selectedBlock === block.id &&
                          styles.activeText,
                      ]}
                    >
                      {block.id}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {activeBlock && (
                <>
                  <View style={styles.blockHeading}>
                    <Text style={styles.blockTitle}>
                      {activeBlock.name}
                    </Text>

                    <Text style={styles.muted}>
                      {activeBlock.floors.reduce(
                        (total, floor) =>
                          total + floor.rooms.length,
                        0
                      )}{" "}
                      listed room entries
                    </Text>
                  </View>

                  {activeBlock.landmarks.length > 0 &&
                    selectedFloor === "All" && (
                      <View>
                        <Text style={styles.sectionTitle}>
                          Key Landmarks
                        </Text>

                        {activeBlock.landmarks.map(
                          (landmark, index) => (
                            <View key={`landmark-${index}`}>
                              {renderRoom(
                                landmark.name,
                                null,
                                landmark.location ??
                                  "Location not specified"
                              )}
                            </View>
                          )
                        )}
                      </View>
                    )}

                  <Text style={styles.sectionTitle}>
                    Browse by Floor
                  </Text>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.floorSelector}
                  >
                    {[
                      "All",
                      ...activeBlock.floors.map(
                        (floor) => floor.floor
                      ),
                    ].map((floor) => (
                      <Pressable
                        key={floor}
                        onPress={() =>
                          setSelectedFloor(floor)
                        }
                        style={[
                          styles.floorButton,
                          selectedFloor === floor &&
                            styles.floorButtonActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.floorText,
                            selectedFloor === floor &&
                              styles.activeText,
                          ]}
                        >
                          {floor}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>

                  {visibleFloors.map((floor) => (
                    <View
                      key={floor.floor}
                      style={styles.floorSection}
                    >
                      <View style={styles.floorHeading}>
                        <Feather
                          name="layers"
                          size={18}
                          color={colors.primary}
                        />

                        <Text style={styles.floorTitle}>
                          {floor.floor}
                        </Text>

                        <Text style={styles.floorCount}>
                          {floor.rooms.length} entries
                        </Text>
                      </View>

                      {floor.rooms.map((room, index) => (
                        <View
                          key={`${floor.floor}-${index}`}
                        >
                          {renderRoom(
                            room.name,
                            room.room,
                            room.room
                              ? undefined
                              : "Room number not specified"
                          )}
                        </View>
                      ))}
                    </View>
                  ))}

                  <View style={styles.notice}>
                    <Feather
                      name="info"
                      size={17}
                      color={colors.muted}
                    />

                    <Text style={styles.noticeText}>
                      Directory information is based on
                      available campus records. Some
                      locations may require verification.
                    </Text>
                  </View>
                </>
              )}
            </>
          )}
        </ScrollView>
      )}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },

  headerInfo: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: "700",
    color: colors.text,
  },

  headerSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },

  content: {
    padding: 20,
    paddingBottom: 30,
    gap: 18,
    width: "100%",
    maxWidth: 1000,
    alignSelf: "center",
  },

  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 50,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 12,
  },

  blockSelector: {
    flexDirection: "row",
    gap: 10,
  },

  blockButton: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 16,
    gap: 8,
  },

  blockButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  blockText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
  },

  activeText: {
    color: "#FFFFFF",
  },

  blockHeading: {
    gap: 5,
  },

  blockTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 10,
  },

  floorSelector: {
    gap: 8,
    paddingBottom: 4,
  },

  floorButton: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },

  floorButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  floorText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },

  floorSection: {
    gap: 2,
  },

  floorHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
    paddingVertical: 5,
  },

  floorTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },

  floorCount: {
    fontSize: 11,
    color: colors.muted,
  },

  roomCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },

  roomIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },

  roomInfo: {
    flex: 1,
    minWidth: 0,
  },

  roomName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },

  roomSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },

  roomBadge: {
    backgroundColor: colors.paleBlue,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    maxWidth: 100,
  },

  roomNumber: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 12,
  },

  muted: {
    fontSize: 13,
    color: colors.muted,
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 14,
  },

  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },

  retryText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },

  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
  },

  noticeText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    color: colors.muted,
  },
});
