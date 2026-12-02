import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, Linking } from 'react-native';
import { Stack, router } from 'expo-router';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AnimatedSplash from '../src/components/AnimatedSplash';
import { set, syncStoreWithSupabase, getAuthUserId, setAuthUserId, updateUserProfile } from '../src/store';
import {
  initSOSRealtimeListener,
  useSOSStore,
  acceptIncomingAlert,
  declineIncomingAlert,
} from '../src/sosStore';
import {
  supabase,
  isSupabaseConfigured,
  loadLocalUserSession,
  saveLocalUserSession,
  clearLocalUserSession,
} from '../src/supabase';
import { c, r, shadows } from '../src/theme';

export default function RootLayout() {
  const { incomingAlert } = useSOSStore();
  const [showAnimatedSplash, setShowAnimatedSplash] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const p = await Location.requestForegroundPermissionsAsync();
        if (p.status !== 'granted') return;
        const l = await Location.getCurrentPositionAsync({});
        set({ loc: { lat: l.coords.latitude, lng: l.coords.longitude }, locReal: true });
      } catch (e) {}
    })();

    // Check initial auth session: If already registered / logged in, stay in app; otherwise go to /signup
    (async () => {
      try {
        // 1. Check persistent local session first (instant & offline safe)
        const localSession = await loadLocalUserSession();
        if (localSession?.userId) {
          setAuthUserId(localSession.userId);
          updateUserProfile({
            email: localSession.email,
            name: localSession.name,
            phone: localSession.phone,
          });
          syncStoreWithSupabase().catch(() => {});
          return; // Session is valid! Stay in app, DO NOT kick user to register!
        }

        // 2. Check Supabase active session
        if (isSupabaseConfigured()) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            setAuthUserId(session.user.id);
            await saveLocalUserSession({
              userId: session.user.id,
              email: session.user.email || '',
              name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
              phone: session.user.user_metadata?.phone,
              lastLoginAt: new Date().toISOString(),
            });
            syncStoreWithSupabase().catch(() => {});
            return; // Session is valid!
          }
        }

        // 3. User is not logged in, go to signup / login
        router.replace('/signup');
      } catch (err) {
        console.warn('Auth check error:', err);
      }
    })();

    // Initialize Supabase user sync & peer-to-peer Realtime SOS emergency listener
    syncStoreWithSupabase().catch(() => {});
    const unsubSOS = initSOSRealtimeListener();

    // Listen to Supabase Auth state changes (sign in, sign out, token refresh)
    let authSubscription: any = null;
    if (isSupabaseConfigured()) {
      const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_OUT') {
          await clearLocalUserSession();
          setAuthUserId(null);
          router.replace('/signup');
        } else if (session?.user) {
          setAuthUserId(session.user.id);
          await saveLocalUserSession({
            userId: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.name || session.user.email?.split('@')[0] || '',
            phone: session.user.user_metadata?.phone,
            lastLoginAt: new Date().toISOString(),
          });
          syncStoreWithSupabase().catch(() => {});
        }
      });
      authSubscription = data.subscription;
    }

    return () => {
      if (typeof unsubSOS === 'function') unsubSOS();
      if (authSubscription?.unsubscribe) authSubscription.unsubscribe();
    };
  }, []);

  const handleGlobalAcceptIncoming = () => {
    const alert = acceptIncomingAlert();
    if (alert) {
      router.push('/emergency');
      if (alert.coords) {
        Linking.openURL(
          `https://www.google.com/maps/dir/?api=1&destination=${alert.coords.lat},${alert.coords.lng}`
        ).catch(() => {});
      }
    }
  };

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.white },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="station/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="car/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="signup" options={{ headerShown: false }} />
        <Stack.Screen
          name="emergency"
          options={{
            headerShown: true,
            title: 'Emergency & Roadside Help',
            headerTintColor: c.text,
            headerStyle: { backgroundColor: c.white },
          }}
        />
      </Stack>

      {/* Global Realtime SOS Emergency Alert Modal (Triggers on ANY screen within 5km) */}
      <Modal visible={!!incomingAlert} transparent animationType="slide">
        <View style={layoutStyles.modalOverlay}>
          <View style={[layoutStyles.incomingCard, shadows.card]}>
            <View style={layoutStyles.incomingHeader}>
              <View style={layoutStyles.sirenCircle}>
                <Ionicons name="warning" size={28} color={c.white} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={layoutStyles.incomingTitle}>🚨 NEARBY EV EMERGENCY!</Text>
                <Text style={layoutStyles.incomingDistBadge}>
                  📍 {incomingAlert?.distanceKm || '< 5.0'} km away from you (Within 5km radius)
                </Text>
              </View>
            </View>

            <View style={layoutStyles.incomingDetailsCard}>
              <View style={layoutStyles.detailRow}>
                <Text style={layoutStyles.detailLabel}>Driver:</Text>
                <Text style={layoutStyles.detailVal}>{incomingAlert?.senderName}</Text>
              </View>
              <View style={layoutStyles.detailRow}>
                <Text style={layoutStyles.detailLabel}>Vehicle:</Text>
                <Text style={layoutStyles.detailVal}>{incomingAlert?.senderVehicle}</Text>
              </View>
              <View style={layoutStyles.detailRow}>
                <Text style={layoutStyles.detailLabel}>Emergency:</Text>
                <Text style={[layoutStyles.detailVal, { color: '#DC2626', fontWeight: '800' }]}>
                  {incomingAlert?.label}
                </Text>
              </View>
              <View style={layoutStyles.detailRow}>
                <Text style={layoutStyles.detailLabel}>Location:</Text>
                <Text style={layoutStyles.detailVal} numberOfLines={2}>
                  {incomingAlert?.address}
                </Text>
              </View>
              {incomingAlert?.note ? (
                <View style={layoutStyles.noteBox}>
                  <Text style={layoutStyles.noteText}>"{incomingAlert.note}"</Text>
                </View>
              ) : null}
            </View>

            <View style={layoutStyles.actionRow}>
              <Pressable style={layoutStyles.declineBtn} onPress={declineIncomingAlert}>
                <Text style={layoutStyles.declineBtnText}>Decline</Text>
              </Pressable>

              <Pressable
                style={[layoutStyles.acceptBtn, shadows.button]}
                onPress={handleGlobalAcceptIncoming}
              >
                <Ionicons name="navigate" size={18} color={c.white} style={{ marginRight: 6 }} />
                <Text style={layoutStyles.acceptBtnText}>Accept & Help</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Animated Car & EvAtlas Splash Overlay */}
      <StatusBar style="dark" />
      {showAnimatedSplash && (
        <AnimatedSplash onFinish={() => setShowAnimatedSplash(false)} />
      )}
    </>
  );
}

const layoutStyles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  incomingCard: {
    backgroundColor: c.white,
    borderRadius: 24,
    padding: 22,
    width: '100%',
    maxWidth: 420,
    borderWidth: 2,
    borderColor: '#F87171',
  },
  incomingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sirenCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  incomingTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: 0.3,
  },
  incomingDistBadge: {
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '700',
    marginTop: 2,
  },
  incomingDetailsCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 16,
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  detailLabel: {
    fontSize: 13,
    color: c.muted,
    fontWeight: '600',
  },
  detailVal: {
    fontSize: 13,
    color: c.text,
    fontWeight: '700',
    maxWidth: '70%',
    textAlign: 'right',
  },
  noteBox: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#FEE2E2',
  },
  noteText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: c.muted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  declineBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: r.pill,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.muted,
  },
  acceptBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: r.pill,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.white,
  },
});
