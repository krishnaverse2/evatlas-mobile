import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore, stopCharging } from '../../src/store';
import { STATIONS } from '../../src/data';
import AnimatedPopup from '../../src/components/AnimatedPopup';
import { c, r, shadows } from '../../src/theme';

export default function ChargingScreen() {
  const { session, soc, vehicle, history } = useStore();
  const currentStation = session ? STATIONS.find((s) => s.id === session.stationId) : null;
  const [stopConfirmVisible, setStopConfirmVisible] = useState(false);

  const handleStopCharging = () => {
    setStopConfirmVisible(true);
  };

  const confirmStopCharging = () => {
    setStopConfirmVisible(false);
    stopCharging();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Charging Hub</Text>
        <Text style={styles.headerSub}>Live charging status and session history</Text>
      </View>

      {session ? (
        /* Active Charging Session Card */
        <View style={[styles.activeCard, shadows.cardHover]}>
          <View style={styles.activeTopRow}>
            <View>
              <Text style={styles.activeStationName}>{currentStation?.name || 'Charging Station'}</Text>
              <Text style={styles.activePlugInfo}>
                Connector #{session.connector + 1} • {session.kw} kW Fast Charge
              </Text>
            </View>

            <View style={styles.pulsePill}>
              <View style={styles.pulseDot} />
              <Text style={styles.pulseText}>CHARGING</Text>
            </View>
          </View>

          {/* Big Battery Progress Display */}
          <View style={styles.batteryDisplayContainer}>
            <View style={styles.batteryCircle}>
              <Ionicons name="flash" size={28} color={c.primary} style={{ marginBottom: 4 }} />
              <Text style={styles.batteryPercentText}>{Math.round(session.soc)}%</Text>
              <Text style={styles.batterySubText}>Battery Level</Text>
            </View>
          </View>

          {/* Real-time Stats Grid */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Added Energy</Text>
              <Text style={styles.statVal}>{session.kwh.toFixed(1)} kWh</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Duration</Text>
              <Text style={styles.statVal}>{session.minutes} mins</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Est. Cost</Text>
              <Text style={[styles.statVal, { color: c.primary }]}>
                ₹{(session.kwh * session.price).toFixed(2)}
              </Text>
            </View>
          </View>

          {/* Stop Charging Button */}
          <Pressable
            style={[styles.stopChargeBtn, shadows.button]}
            onPress={handleStopCharging}
          >
            <Ionicons name="stop-circle" size={20} color={c.white} style={{ marginRight: 6 }} />
            <Text style={styles.stopChargeText}>Stop Charging Session</Text>
          </Pressable>
        </View>
      ) : (
        /* Idle / Ready to Charge Card */
        <View style={[styles.idleCard, shadows.card]}>
          <View style={styles.batteryBox}>
            <Ionicons name="battery-charging-outline" size={48} color={c.green} />
            <Text style={styles.idleSocText}>{Math.round(soc)}%</Text>
            <Text style={styles.idleRangeText}>
              ~{Math.round((vehicle.rangeKm * soc) / 100)} km range available
            </Text>
          </View>

          <Pressable
            style={[styles.findChargerBtn, shadows.button]}
            onPress={() => router.push('/explore')}
          >
            <Ionicons name="search" size={16} color={c.white} style={{ marginRight: 6 }} />
            <Text style={styles.findChargerText}>Find a Charger Nearby</Text>
          </Pressable>
        </View>
      )}

      {/* Charging History */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Sessions</Text>
      </View>

      {history.length === 0 ? (
        <View style={[styles.emptyHistory, shadows.card]}>
          <Text style={styles.emptyHistoryText}>No past charging sessions yet.</Text>
        </View>
      ) : (
        history.map((item) => {
          const st = STATIONS.find((s) => s.id === item.stationId);
          return (
            <View key={item.id} style={[styles.historyCard, shadows.card]}>
              <View style={styles.historyLeft}>
                <View style={styles.historyIconBox}>
                  <Ionicons name="flash" size={16} color={c.primary} />
                </View>
                <View>
                  <Text style={styles.historyName}>{st?.name || 'EV Fast Hub'}</Text>
                  <Text style={styles.historyDate}>{item.at}</Text>
                </View>
              </View>

              <View style={styles.historyRight}>
                <Text style={styles.historyCost}>₹{item.cost}</Text>
                <Text style={styles.historyKwh}>
                  {item.kwh.toFixed(1)} kWh • {item.minutes}m
                </Text>
              </View>
            </View>
          );
        })
      )}

      {/* End Charging Session Animated Popup */}
      <AnimatedPopup
        visible={stopConfirmVisible}
        onClose={() => setStopConfirmVisible(false)}
        type="danger"
        icon="flash-off"
        title="End Charging Session?"
        subtitle="Are you sure you want to stop the simulated charge? Your current kWh and cost will be saved to history."
        primaryBtn={{
          text: 'Stop Charging',
          icon: 'stop',
          onPress: confirmStopCharging,
        }}
        secondaryBtn={{
          text: 'Continue Charging',
          onPress: () => setStopConfirmVisible(false),
        }}
      />

      <View style={{ height: 110 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: c.surface,
  },
  contentContainer: {
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 18,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.6,
    marginBottom: 4,
  },
  headerSub: {
    fontSize: 14,
    color: c.muted,
  },
  activeCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 20,
    borderWidth: 1.5,
    borderColor: c.primary,
    marginBottom: 24,
  },
  activeTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  activeStationName: {
    fontSize: 18,
    fontWeight: '800',
    color: c.text,
    marginBottom: 2,
  },
  activePlugInfo: {
    fontSize: 12,
    color: c.muted,
  },
  pulsePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: r.pill,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: c.primary,
    marginRight: 6,
  },
  pulseText: {
    fontSize: 10,
    fontWeight: '800',
    color: c.primary,
    letterSpacing: 0.5,
  },
  batteryDisplayContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  batteryCircle: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 6,
    borderColor: c.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
  },
  batteryPercentText: {
    fontSize: 32,
    fontWeight: '900',
    color: c.text,
  },
  batterySubText: {
    fontSize: 11,
    color: c.muted,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    paddingVertical: 12,
    marginVertical: 14,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: c.line,
  },
  statLabel: {
    fontSize: 11,
    color: c.muted,
    marginBottom: 2,
  },
  statVal: {
    fontSize: 15,
    fontWeight: '800',
    color: c.text,
  },
  stopChargeBtn: {
    backgroundColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: r.pill,
  },
  stopChargeText: {
    color: c.white,
    fontSize: 15,
    fontWeight: '700',
  },
  idleCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 24,
  },
  batteryBox: {
    alignItems: 'center',
    marginBottom: 18,
  },
  idleSocText: {
    fontSize: 36,
    fontWeight: '900',
    color: c.text,
    marginVertical: 4,
  },
  idleRangeText: {
    fontSize: 13,
    color: c.muted,
    fontWeight: '500',
  },
  findChargerBtn: {
    backgroundColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: r.pill,
  },
  findChargerText: {
    color: c.white,
    fontSize: 15,
    fontWeight: '700',
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: c.text,
  },
  emptyHistory: {
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
  },
  emptyHistoryText: {
    fontSize: 13,
    color: c.muted,
  },
  historyCard: {
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 10,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  historyName: {
    fontSize: 14,
    fontWeight: '700',
    color: c.text,
    marginBottom: 2,
  },
  historyDate: {
    fontSize: 11,
    color: c.muted,
  },
  historyRight: {
    alignItems: 'flex-end',
  },
  historyCost: {
    fontSize: 15,
    fontWeight: '800',
    color: c.primary,
    marginBottom: 2,
  },
  historyKwh: {
    fontSize: 11,
    color: c.muted,
  },
});
