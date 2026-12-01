import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { c, r, shadows } from '../theme';

const { width } = Dimensions.get('window');

export interface AnimatedPopupProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  type?: 'success' | 'danger' | 'warning' | 'info' | 'default';
  icon?: any;
  iconFamily?: 'Ionicons' | 'MaterialCommunityIcons';
  primaryBtn?: {
    text: string;
    onPress: () => void;
    icon?: any;
  };
  secondaryBtn?: {
    text: string;
    onPress?: () => void;
  };
  children?: React.ReactNode;
}

export default function AnimatedPopup({
  visible,
  onClose,
  title,
  subtitle,
  type = 'default',
  icon,
  iconFamily = 'Ionicons',
  primaryBtn,
  secondaryBtn,
  children,
}: AnimatedPopupProps) {
  const [showModal, setShowModal] = useState(visible);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const slideAnim = useRef(new Animated.Value(25)).current;

  useEffect(() => {
    if (visible) {
      setShowModal(true);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 70,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 20,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setShowModal(false);
      });
    }
  }, [visible]);

  if (!showModal) return null;

  // Color config based on type
  const colorMap = {
    success: { bg: '#12B76A', light: '#ECFDF3', icon: 'checkmark-circle' },
    danger: { bg: '#FA383E', light: '#FEF3F2', icon: 'alert-circle' },
    warning: { bg: '#F79009', light: '#FFFAEB', icon: 'warning' },
    info: { bg: '#2563EB', light: '#EFF8FF', icon: 'information-circle' },
    default: { bg: '#1E2226', light: '#F2F4F7', icon: 'notifications' },
  };

  const themeColors = colorMap[type] || colorMap.default;
  const iconName = icon || themeColors.icon;

  return (
    <Modal
      transparent
      visible={showModal}
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        {/* Animated Dim Backdrop */}
        <Animated.View
          style={[
            styles.backdrop,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        {/* Animated Popup Card */}
        <Animated.View
          style={[
            styles.card,
            shadows.floating,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }, { translateY: slideAnim }],
            },
          ]}
        >
          {/* Top Icon Badge with Glow Aura */}
          <View style={[styles.iconAura, { backgroundColor: themeColors.light }]}>
            <View style={[styles.iconInner, { backgroundColor: themeColors.bg }]}>
              {iconFamily === 'MaterialCommunityIcons' ? (
                <MaterialCommunityIcons name={iconName} size={28} color="#FFFFFF" />
              ) : (
                <Ionicons name={iconName} size={28} color="#FFFFFF" />
              )}
            </View>
          </View>

          {/* Title & Subtitle */}
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

          {/* Optional Custom Content */}
          {children ? <View style={styles.customContent}>{children}</View> : null}

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            {secondaryBtn && (
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
                ]}
                onPress={() => {
                  if (secondaryBtn.onPress) secondaryBtn.onPress();
                  else onClose();
                }}
              >
                <Text style={styles.secondaryBtnText}>{secondaryBtn.text}</Text>
              </Pressable>
            )}

            {primaryBtn && (
              <Pressable
                style={({ pressed }) => [
                  styles.primaryBtn,
                  { backgroundColor: themeColors.bg },
                  !secondaryBtn && { flex: 1 },
                  pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                ]}
                onPress={primaryBtn.onPress}
              >
                {primaryBtn.icon && (
                  <Ionicons
                    name={primaryBtn.icon}
                    size={18}
                    color="#FFFFFF"
                    style={{ marginRight: 6 }}
                  />
                )}
                <Text style={styles.primaryBtnText}>{primaryBtn.text}</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  card: {
    width: Math.min(width - 40, 360),
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
  },
  iconAura: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  iconInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: '#101828',
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#475467',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  customContent: {
    width: '100%',
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    marginTop: 4,
  },
  secondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#F2F4F7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E4E7EC',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#344054',
  },
  primaryBtn: {
    flex: 1.3,
    height: 46,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
});
