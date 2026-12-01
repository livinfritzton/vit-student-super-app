import React from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";

type IconName = React.ComponentProps<typeof Feather>["name"];

export function FeatureCard({
  title,
  icon,
  onPress,
}: {
  title: string;
  icon: IconName;
  onPress: () => void;
}) {
  const { width } = useWindowDimensions();
  const columns = width >= 1000 ? 6 : width >= 600 ? 4 : 3;
  const cardWidth = (width - 40 - (columns - 1) * 12) / columns;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { width: cardWidth },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.iconBox}>
        <Feather name={icon} size={22} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 108,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  pressed: {
    opacity: 0.75,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.paleBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 12,
    color: colors.text,
    fontWeight: "700",
    textAlign: "center",
  },
});
