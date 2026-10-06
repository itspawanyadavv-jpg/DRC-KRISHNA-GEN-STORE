import React from "react";
import { Text, StyleSheet, TouchableOpacity } from "react-native";

interface CategoryChipProps {
  label: string;
  isSelected: boolean;
  onPress: () => void;
  count?: number;
}

export const CategoryChip: React.FC<CategoryChipProps> = ({
  label,
  isSelected,
  onPress,
  count,
}) => {
  return (
    <TouchableOpacity
      style={[styles.chip, isSelected && styles.chipActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.text, isSelected && styles.textActive]}>
        {label}
        {typeof count === "number" ? ` (${count})` : ""}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: "#1769E0",
    borderColor: "#1769E0",
  },
  text: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  textActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
