// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native";

type IconMapping = Record<SymbolViewProps["name"], ComponentProps<typeof MaterialIcons>["name"]>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * SF Symbols to Material Icons mappings for BillGuard
 */
const MAPPING = {
  // Navigation
  "house.fill": "home",
  "list.bullet": "list",
  "chart.bar.fill": "bar-chart",
  "gearshape.fill": "settings",
  // Bills
  "plus": "add",
  "plus.circle.fill": "add-circle",
  "checkmark.circle.fill": "check-circle",
  "xmark.circle.fill": "cancel",
  "pencil": "edit",
  "trash": "delete",
  "trash.fill": "delete",
  "bell.fill": "notifications",
  "bell.slash.fill": "notifications-off",
  "calendar": "calendar-today",
  "clock.fill": "schedule",
  "dollarsign.circle.fill": "attach-money",
  "creditcard.fill": "credit-card",
  // Categories
  "house": "home",
  "bolt.fill": "bolt",
  "tv.fill": "tv",
  "ellipsis.circle.fill": "more-horiz",
  // Status
  "checkmark": "check",
  "exclamationmark.circle.fill": "error",
  "arrow.clockwise": "refresh",
  // UI
  "chevron.right": "chevron-right",
  "chevron.left": "chevron-left",
  "chevron.down": "keyboard-arrow-down",
  "paperplane.fill": "send",
  "chevron.left.forwardslash.chevron.right": "code",
  "star.fill": "star",
  "crown.fill": "workspace-premium",
  "lock.fill": "lock",
  "person.fill": "person",
  "eye.fill": "visibility",
  "eye.slash.fill": "visibility-off",
  "magnifyingglass": "search",
  "xmark": "close",
  "info.circle": "info",
  "arrow.right": "arrow-forward",
  "arrow.left": "arrow-back",
  "moon.fill": "dark-mode",
  "sun.max.fill": "light-mode",
  "globe": "language",
  "repeat": "repeat",
} as IconMapping;

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
