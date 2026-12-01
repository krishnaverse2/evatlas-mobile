import React, { ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { c, r, shadows } from './theme';

export const Card = ({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) => {
  const content = <View style={[styles.card, style]}>{children}</View>;
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.95 }}>
        {content}
      </Pressable>
    );
  }
  return content;
};

export const H = ({
  children,
  size = 22,
  color = c.text,
  style,
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}) => (
  <Text style={[styles.h, { fontSize: size, color }, style]}>{children}</Text>
);

export const T = ({
  children,
  muted,
  bold,
  color,
  size = 14,
  style,
  onPress,
  numberOfLines,
}: {
  children: ReactNode;
  muted?: boolean;
  bold?: boolean;
  color?: string;
  size?: number;
  style?: StyleProp<TextStyle>;
  onPress?: () => void;
  numberOfLines?: number;
}) => (
  <Text
    onPress={onPress}
    numberOfLines={numberOfLines}
    style={[
      styles.t,
      { fontSize: size, color: color || (muted ? c.muted : c.text) },
      bold && styles.bold,
      style,
    ]}
  >
    {children}
  </Text>
);

export const Btn = ({
  label,
  onPress,
  kind = 'primary',
  disabled,
  iconRight,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'dark' | 'ghost' | 'white' | 'danger';
  disabled?: boolean;
  iconRight?: string;
  style?: StyleProp<ViewStyle>;
}) => {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        kind === 'primary' && styles.btnPrimary,
        kind === 'dark' && styles.btnDark,
        kind === 'ghost' && styles.btnGhost,
        kind === 'white' && styles.btnWhite,
        kind === 'danger' && styles.btnDanger,
        disabled && { opacity: 0.45 },
        pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      <Text
        style={[
          styles.btnText,
          kind === 'primary' && { color: c.white },
          kind === 'dark' && { color: c.white },
          kind === 'ghost' && { color: c.text },
          kind === 'white' && { color: c.dark },
          kind === 'danger' && { color: c.white },
        ]}
      >
        {label}
      </Text>
      {iconRight && (
        <Ionicons
          name={iconRight as any}
          size={18}
          color={kind === 'white' || kind === 'ghost' ? c.dark : c.white}
          style={{ marginLeft: 6 }}
        />
      )}
    </Pressable>
  );
};

export const RoundBtn = ({
  icon,
  onPress,
  size = 44,
  bgColor = c.white,
  iconColor = c.dark,
  style,
}: {
  icon: string;
  onPress: () => void;
  size?: number;
  bgColor?: string;
  iconColor?: string;
  style?: StyleProp<ViewStyle>;
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      styles.roundBtn,
      shadows.card,
      {
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bgColor,
      },
      pressed && { opacity: 0.85, transform: [{ scale: 0.95 }] },
      style,
    ]}
  >
    <Ionicons name={icon as any} size={Math.round(size * 0.48)} color={iconColor} />
  </Pressable>
);

export const Badge = ({
  label,
  icon,
  bgColor = c.primaryLight,
  textColor = c.primary,
}: {
  label: string;
  icon?: string;
  bgColor?: string;
  textColor?: string;
}) => (
  <View style={[styles.badge, { backgroundColor: bgColor }]}>
    {icon && <Ionicons name={icon as any} size={13} color={textColor} style={{ marginRight: 4 }} />}
    <Text style={[styles.badgeText, { color: textColor }]}>{label}</Text>
  </View>
);

export const RatingBadge = ({
  rating,
  reviews,
  onPress,
}: {
  rating: number;
  reviews: number;
  onPress?: () => void;
}) => (
  <Pressable onPress={onPress} style={styles.ratingRow}>
    <Ionicons name="star" size={16} color={c.star} style={{ marginRight: 4 }} />
    <Text style={styles.ratingText}>
      {rating.toFixed(1)} <Text style={styles.ratingReviews}>({reviews}+ reviews)</Text>
    </Text>
    <Ionicons name="chevron-forward" size={14} color={c.muted} style={{ marginLeft: 2 }} />
  </Pressable>
);

export const SpecCard = ({
  icon,
  title,
  value,
}: {
  icon: string;
  title: string;
  value: string;
}) => (
  <View style={[styles.specCard, shadows.card]}>
    <View style={styles.specIconBox}>
      <Ionicons name={icon as any} size={20} color={c.primary} />
    </View>
    <Text style={styles.specTitle}>{title}</Text>
    <Text style={styles.specValue}>{value}</Text>
  </View>
);

export const Sim = () => (
  <View style={styles.sim}>
    <Text style={styles.simText}>Demo mode</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: c.line,
    ...shadows.card,
  },
  h: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  t: {
    lineHeight: 20,
  },
  bold: {
    fontWeight: '700',
  },
  btn: {
    borderRadius: r.pill,
    paddingVertical: 15,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: {
    backgroundColor: c.primary,
    ...shadows.button,
  },
  btnDark: {
    backgroundColor: c.dark,
  },
  btnGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: c.line,
  },
  btnWhite: {
    backgroundColor: c.white,
    ...shadows.card,
  },
  btnDanger: {
    backgroundColor: c.primaryDark,
  },
  btnText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  roundBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: r.pill,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.text,
  },
  ratingReviews: {
    fontWeight: '500',
    color: c.muted,
  },
  specCard: {
    flex: 1,
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: c.line,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  specIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  specTitle: {
    fontSize: 12,
    color: c.muted,
    fontWeight: '500',
    marginBottom: 2,
  },
  specValue: {
    fontSize: 15,
    fontWeight: '700',
    color: c.text,
  },
  sim: {
    alignSelf: 'flex-start',
    backgroundColor: c.lineLight,
    borderRadius: r.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  simText: {
    fontSize: 11,
    color: c.muted,
    fontWeight: '600',
  },
});
