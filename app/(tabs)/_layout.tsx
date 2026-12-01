import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Platform,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { Tabs, router, usePathname, useNavigation } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { c } from '../../src/theme';

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconOutline: keyof typeof Ionicons.glyphMap;
  }
> = {
  index: {
    label: 'Home',
    icon: 'home',
    iconOutline: 'home-outline',
  },
  explore: {
    label: 'Explore',
    icon: 'location',
    iconOutline: 'location-outline',
  },
  emergency: {
    label: 'SOS',
    icon: 'alert-circle',
    iconOutline: 'alert-circle-outline',
  },
  trip: {
    label: 'My Trip',
    icon: 'navigate',
    iconOutline: 'navigate-outline',
  },
  profile: {
    label: 'Profile',
    icon: 'person',
    iconOutline: 'person-outline',
  },
};

const BUBBLE_SIZE = 54;

function AnimatedFloatingTabBar(props: any) {
  const { state, descriptors } = props;
  const fallbackNav = useNavigation();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isSmallScreen = width < 375;

  // Filter visible tabs (excluding hidden routes like 'charging')
  const visibleRoutes = state?.routes?.filter(
    (route: any) => descriptors?.[route.key]?.options?.href !== null
  ) || [];

  const getIndexFromPath = (path: string): number => {
    if (path.includes('explore')) return 1;
    if (path.includes('emergency')) return 2;
    if (path.includes('trip')) return 3;
    if (path.includes('profile')) return 4;
    return 0;
  };

  const currentRouteKey = state?.routes?.[state?.index]?.key;
  let activeIndex = visibleRoutes.findIndex((r: any) => r.key === currentRouteKey);
  if (activeIndex < 0) {
    activeIndex = getIndexFromPath(pathname);
  }

  // Responsive pill bar width capped at 420px for tablets / large screens
  const barWidth = Math.min(width - 32, 420);
  const [measuredWidth, setMeasuredWidth] = useState(barWidth);
  const tabWidth = measuredWidth / (visibleRoutes.length || 5);

  // Active route configuration
  const activeRoute = visibleRoutes[activeIndex];
  const activeConfig = activeRoute
    ? TAB_CONFIG[activeRoute.name] || TAB_CONFIG.index
    : TAB_CONFIG.index;

  // Animation values for the floating active circular bubble
  const bubbleX = useRef(new Animated.Value(activeIndex * tabWidth + (tabWidth - BUBBLE_SIZE) / 2)).current;
  const bubbleBounce = useRef(new Animated.Value(0)).current;
  const bubbleScale = useRef(new Animated.Value(1)).current;
  const iconFade = useRef(new Animated.Value(1)).current;

  const [currentIcon, setCurrentIcon] = useState(activeConfig.icon);
  const isFirstRender = useRef(true);

  // Handle smooth horizontal glide & vertical bounce when switching tabs
  useEffect(() => {
    const targetX = activeIndex * tabWidth + (tabWidth - BUBBLE_SIZE) / 2;

    if (isFirstRender.current) {
      bubbleX.setValue(targetX);
      isFirstRender.current = false;
      return;
    }

    // 1. Horizontal spring slide
    Animated.spring(bubbleX, {
      toValue: targetX,
      friction: 6.5,
      tension: 80,
      useNativeDriver: true,
    }).start();

    // 2. Vertical bounce dip and pop
    Animated.sequence([
      Animated.timing(bubbleBounce, {
        toValue: 4,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.spring(bubbleBounce, {
        toValue: 0,
        friction: 5,
        tension: 110,
        useNativeDriver: true,
      }),
    ]).start();

    // 3. Subtle scale punch
    Animated.sequence([
      Animated.timing(bubbleScale, {
        toValue: 0.92,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.spring(bubbleScale, {
        toValue: 1,
        friction: 4.5,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, [activeIndex, tabWidth]);

  // Handle icon crossfade inside floating bubble
  useEffect(() => {
    if (activeConfig.icon !== currentIcon) {
      Animated.timing(iconFade, {
        toValue: 0,
        duration: 80,
        useNativeDriver: true,
      }).start(() => {
        setCurrentIcon(activeConfig.icon);
        Animated.timing(iconFade, {
          toValue: 1,
          duration: 110,
          useNativeDriver: true,
        }).start();
      });
    }
  }, [activeConfig.icon]);

  // Safe navigation handler with fallbacks
  const handleTabPress = (route: any, isFocused: boolean) => {
    const nav = props.navigation || descriptors?.[route.key]?.navigation || fallbackNav;

    let defaultPrevented = false;
    if (nav?.emit) {
      try {
        const event = nav.emit({
          type: 'tabPress',
          target: route.key,
          canPreventDefault: true,
        });
        defaultPrevented = !!event?.defaultPrevented;
      } catch {
        defaultPrevented = false;
      }
    }

    if (!isFocused && !defaultPrevented) {
      if (nav?.navigate) {
        try {
          nav.navigate(route.name);
          return;
        } catch {
          // fallback to router
        }
      }

      // Router fallback
      if (route.name === 'index') {
        router.replace('/(tabs)');
      } else {
        router.replace(`/(tabs)/${route.name}` as any);
      }
    }
  };

  const handleTabLongPress = (route: any) => {
    const nav = props.navigation || descriptors?.[route.key]?.navigation || fallbackNav;
    try {
      nav?.emit?.({
        type: 'tabLongPress',
        target: route.key,
      });
    } catch {
      // safe fallback
    }
  };

  // Safe area bottom offset
  const bottomOffset = Math.max(
    insets.bottom > 0 ? insets.bottom + 2 : 14,
    Platform.OS === 'ios' ? 18 : 12
  );

  return (
    <View
      style={[
        styles.outerWrapper,
        {
          bottom: bottomOffset,
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        style={[
          styles.pillContainer,
          {
            width: barWidth,
          },
        ]}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w && Math.abs(w - measuredWidth) > 1) {
            setMeasuredWidth(w);
          }
        }}
      >
        {/* ========================================================
            POPPING ACTIVE CIRCULAR BUBBLE (Overlaps top edge)
            ======================================================== */}
        <Animated.View
          style={[
            styles.floatingBubble,
            {
              width: BUBBLE_SIZE,
              height: BUBBLE_SIZE,
              borderRadius: BUBBLE_SIZE / 2,
              transform: [
                { translateX: bubbleX },
                { translateY: bubbleBounce },
                { scale: bubbleScale },
              ],
            },
          ]}
          pointerEvents="none"
        >
          <Animated.View
            style={{
              opacity: iconFade,
              transform: [{ scale: iconFade }],
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={currentIcon} size={23} color="#FFFFFF" />
          </Animated.View>
        </Animated.View>

        {/* ========================================================
            FIVE TAB SLOTS
            ======================================================== */}
        {visibleRoutes.map((route: any, i: number) => {
          const isFocused = activeIndex === i;
          const config = TAB_CONFIG[route.name] || TAB_CONFIG.index;

          return (
            <Pressable
              key={route.key}
              onPress={() => handleTabPress(route, isFocused)}
              onLongPress={() => handleTabLongPress(route)}
              style={styles.tabSlot}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={config.label}
              hitSlop={{ top: 12, bottom: 8, left: 6, right: 6 }}
            >
              {/* Inactive Icon: hidden/faded out when this tab is active inside the floating bubble */}
              <View
                style={[
                  styles.slotIconBox,
                  {
                    opacity: isFocused ? 0 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={config.iconOutline || config.icon}
                  size={21}
                  color={c.muted}
                />
              </View>

              {/* Tab Label: Highlighted in EvAtlas Red when active */}
              <Text
                style={[
                  styles.slotLabel,
                  isFocused ? styles.slotLabelActive : styles.slotLabelInactive,
                  isSmallScreen && { fontSize: 9.5 },
                ]}
                numberOfLines={1}
              >
                {config.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <AnimatedFloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      {/* 1. Home – Home icon */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
        }}
      />

      {/* 2. Explore – Map Pin icon */}
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
        }}
      />

      {/* 3. SOS – Emergency icon */}
      <Tabs.Screen
        name="emergency"
        options={{
          title: 'SOS',
        }}
      />

      {/* 4. My Trip – Route icon */}
      <Tabs.Screen
        name="trip"
        options={{
          title: 'My Trip',
        }}
      />

      {/* 5. Profile – User icon */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
        }}
      />

      {/* Hidden / Background route */}
      <Tabs.Screen name="charging" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  outerWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  pillContainer: {
    position: 'relative',
    height: 64,
    backgroundColor: '#FFFFFF',
    borderRadius: 36,
    borderWidth: 1,
    borderColor: '#EFEFEF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 4,
    // Premium soft card elevation
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 12,
  },
  floatingBubble: {
    position: 'absolute',
    top: -19,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.primary, // EvAtlas Red
    borderWidth: 3.5,
    borderColor: '#FFFFFF', // Crisp white ring separating from background
    zIndex: 20,
    // Glowing red bubble shadow
    shadowColor: c.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 14,
  },
  tabSlot: {
    flex: 1,
    height: 64,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  slotIconBox: {
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  slotLabel: {
    fontSize: 10.5,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  slotLabelInactive: {
    color: '#8A92A0',
    fontWeight: '600',
  },
  slotLabelActive: {
    color: c.primary, // Highlighted in EvAtlas Red
    fontWeight: '800',
  },
});
