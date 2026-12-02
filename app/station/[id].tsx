import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  Pressable,
  Share,
  Dimensions,
  Platform,
  Alert,
  Linking,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { STATIONS, status, km, maxKw, avail } from '../../src/data';
import { useStore, toggleFav, startCharging, findStation } from '../../src/store';
import { c, r, shadows } from '../../src/theme';
import { RoundBtn, SpecCard } from '../../src/ui';
import AnimatedPopup from '../../src/components/AnimatedPopup';

const { width } = Dimensions.get('window');

export default function StationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loc, favs, session } = useStore();

  const station = findStation(id) || STATIONS.find((s) => s.id === id) || STATIONS[0];
  const isFav = favs.includes(station.id);
  const st = status(station);
  const distanceKm = km(loc, station);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [selectedConnectorIndex, setSelectedConnectorIndex] = useState(0);
  const [startChargeConfirmVisible, setStartChargeConfirmVisible] = useState(false);
  const [busyAlertVisible, setBusyAlertVisible] = useState(false);
  const [sessionActiveAlertVisible, setSessionActiveAlertVisible] = useState(false);

  const gallery = station.gallery && station.gallery.length > 0 ? station.gallery : [station.image || ''];

  const handleShare = async () => {
    try {
      await Share.share({
        message: `⚡ Check out ${station.name} on EvAtlas! ${maxKw(station)} kW charging, ₹${station.price}/kWh. Location: ${station.address}`,
      });
    } catch (e) {}
  };

  const openNavigation = () => {
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`);
  };

  const handleStartCharge = (connIndex: number) => {
    setSelectedConnectorIndex(connIndex);
    const conn = station.connectors[connIndex];
    if (conn.status !== 'available') {
      setBusyAlertVisible(true);
      return;
    }
    if (session) {
      setSessionActiveAlertVisible(true);
      return;
    }

    setStartChargeConfirmVisible(true);
  };

  const confirmStartCharge = () => {
    setStartChargeConfirmVisible(false);
    startCharging(station.id, selectedConnectorIndex);
    router.push('/charging');
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header Navigation */}
        <View style={styles.topNav}>
          <RoundBtn
            icon="chevron-back"
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)/explore');
              }
            }}
            size={42}
            bgColor={c.white}
          />
          <View style={styles.navRightActions}>
            <RoundBtn
              icon="share-social-outline"
              onPress={handleShare}
              size={42}
              bgColor={c.white}
              style={{ marginRight: 10 }}
            />
            <RoundBtn
              icon={isFav ? 'heart' : 'heart-outline'}
              onPress={() => toggleFav(station.id)}
              size={42}
              bgColor={c.white}
              iconColor={isFav ? c.primary : c.dark}
            />
          </View>
        </View>

        {/* Station Title & Operator */}
        <View style={styles.titleSection}>
          <Text style={styles.operatorText}>{station.operator || 'EV Fast Charger'}</Text>
          <Text style={styles.nameText}>{station.name}</Text>
          <Text style={styles.addressText}>{station.address}</Text>
        </View>

        {/* Hero Station Image */}
        <View style={styles.heroImageContainer}>
          <Image
            source={{ uri: gallery[activePhotoIndex] || station.image }}
            style={styles.heroImage}
            resizeMode="cover"
          />
        </View>

        {/* Rating & Directions Button Row */}
        <View style={styles.ratingAnd360Row}>
          <Pressable style={styles.ratingBox}>
            <Ionicons name="star" size={16} color={c.star} style={{ marginRight: 4 }} />
            <Text style={styles.ratingText}>
              {(station.rating || 4.8).toFixed(1)}{' '}
              <Text style={styles.reviewsCount}>({station.reviews || 80}+ reviews)</Text>
            </Text>
            <Ionicons name="chevron-forward" size={14} color={c.muted} style={{ marginLeft: 2 }} />
          </Pressable>

          <Pressable
            style={[styles.view360Btn, shadows.card]}
            onPress={openNavigation}
          >
            <Ionicons name="navigate-outline" size={15} color={c.dark} style={{ marginRight: 6 }} />
            <Text style={styles.view360Text}>Get Directions</Text>
            <Ionicons name="chevron-forward" size={12} color={c.dark} style={{ marginLeft: 2 }} />
          </Pressable>
        </View>

        {/* Photo Gallery Thumbnails */}
        <View style={styles.thumbnailsRow}>
          {gallery.map((photo, index) => {
            const isSelected = activePhotoIndex === index;
            const isLast = index === gallery.length - 1;

            return (
              <Pressable
                key={index}
                style={[
                  styles.thumbnailWrapper,
                  isSelected && styles.thumbnailSelected,
                ]}
                onPress={() => setActivePhotoIndex(index)}
              >
                <Image source={{ uri: photo }} style={styles.thumbnailImg} />
                {isLast && gallery.length > 3 && (
                  <View style={styles.morePhotosOverlay}>
                    <Text style={styles.morePhotosText}>+4</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Reliability & Green Energy Banner */}
        <View style={[styles.insuranceCard, shadows.card]}>
          <View style={styles.insuranceIconBox}>
            <Ionicons name="shield-checkmark" size={20} color={c.green} />
          </View>
          <View style={styles.insuranceTextBox}>
            <Text style={styles.insuranceTitle}>Certified Green Energy</Text>
            <Text style={styles.insuranceSub}>100% verified uptime and solar-backed power.</Text>
          </View>
          <View style={styles.insuredBadge}>
            <Ionicons name="checkmark" size={13} color={c.green} style={{ marginRight: 3 }} />
            <Text style={styles.insuredBadgeText}>{st.label}</Text>
          </View>
        </View>

        {/* Specifications 2x3 Grid */}
        <View style={styles.specsHeader}>
          <Text style={styles.specsTitle}>Hub Specifications</Text>
          <Text style={styles.specsViewAll}>{distanceKm.toFixed(1)} km away</Text>
        </View>

        <View style={styles.specsGrid}>
          <View style={styles.specGridRow}>
            <SpecCard icon="flash-outline" title="Max Power" value={`${maxKw(station)} kW`} />
            <View style={{ width: 12 }} />
            <SpecCard icon="radio-outline" title="Available" value={`${avail(station)}/${station.connectors.length} Free`} />
            <View style={{ width: 12 }} />
            <SpecCard icon="pricetag-outline" title="Energy Rate" value={`₹${station.price}/kWh`} />
          </View>

          <View style={[styles.specGridRow, { marginTop: 12 }]}>
            <SpecCard icon="time-outline" title="Hours" value={station.hours} />
            <View style={{ width: 12 }} />
            <SpecCard icon="car-outline" title="Plugs" value={`${station.connectors.map((c) => c.type).join(', ')}`} />
            <View style={{ width: 12 }} />
            <SpecCard icon="wifi-outline" title="Amenities" value="Café & Wi-Fi" />
          </View>
        </View>

        {/* Available Plugs / Connectors List */}
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionHeadingTitle}>Available Plugs</Text>
          <Text style={styles.sectionHeadingSub}>Select a connector to charge</Text>
        </View>

        <View style={styles.connectorsContainer}>
          {station.connectors.map((cn, i) => {
            const isAvailable = cn.status === 'available';
            const isSelected = selectedConnectorIndex === i;

            return (
              <Pressable
                key={i}
                style={[
                  styles.connectorCard,
                  isSelected && styles.connectorCardSelected,
                  shadows.card,
                ]}
                onPress={() => setSelectedConnectorIndex(i)}
              >
                <View style={styles.connectorLeftBox}>
                  <View
                    style={[
                      styles.connectorIconBox,
                      { backgroundColor: isAvailable ? c.greenBg : c.primaryLight },
                    ]}
                  >
                    <Ionicons
                      name="flash"
                      size={18}
                      color={isAvailable ? c.green : c.primary}
                    />
                  </View>
                  <View>
                    <Text style={styles.connectorType}>
                      {cn.type} • {cn.kw} kW
                    </Text>
                    <Text
                      style={[
                        styles.connectorStatusText,
                        { color: isAvailable ? c.green : c.primary },
                      ]}
                    >
                      {cn.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <Pressable
                  style={[
                    styles.connectorActionBtn,
                    !isAvailable && { backgroundColor: c.surface },
                  ]}
                  disabled={!isAvailable || !!session}
                  onPress={() => handleStartCharge(i)}
                >
                  <Text
                    style={[
                      styles.connectorActionText,
                      !isAvailable && { color: c.muted },
                    ]}
                  >
                    {isAvailable ? 'Charge' : 'In Use'}
                  </Text>
                </Pressable>
              </Pressable>
            );
          })}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={[styles.bottomBar, shadows.floating]}>
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>Charging Rate</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <Text style={styles.priceValue}>₹{station.price}</Text>
            <Text style={styles.pricePerDay}> / kWh</Text>
          </View>
        </View>

        <Pressable
          style={[styles.bookNowBtn, shadows.button]}
          onPress={() => handleStartCharge(selectedConnectorIndex)}
        >
          <Text style={styles.bookNowText}>Start Charge</Text>
          <Ionicons name="arrow-forward" size={18} color={c.white} style={{ marginLeft: 6 }} />
        </Pressable>
      </View>

      {/* ----------------- ANIMATED POPUPS (REACT NATIVE) ----------------- */}

      {/* 1. Confirm Start Charge Animated Popup */}
      <AnimatedPopup
        visible={startChargeConfirmVisible}
        onClose={() => setStartChargeConfirmVisible(false)}
        type="success"
        icon="flash"
        title="Start Simulated Charge?"
        subtitle={`Plug in ${station.connectors[selectedConnectorIndex]?.type} (${station.connectors[selectedConnectorIndex]?.kw} kW) at ₹${station.price}/kWh. Track real-time charging progress in app.`}
        primaryBtn={{
          text: 'Start Charging Now',
          icon: 'flash',
          onPress: confirmStartCharge,
        }}
        secondaryBtn={{
          text: 'Cancel',
          onPress: () => setStartChargeConfirmVisible(false),
        }}
      />

      {/* 2. Connector Busy Animated Popup */}
      <AnimatedPopup
        visible={busyAlertVisible}
        onClose={() => setBusyAlertVisible(false)}
        type="warning"
        icon="time"
        title="Connector Busy"
        subtitle="This charging connector is currently occupied or undergoing maintenance. Please select an available plug."
        primaryBtn={{
          text: 'Understood',
          onPress: () => setBusyAlertVisible(false),
        }}
      />

      {/* 3. Session in Progress Animated Popup */}
      <AnimatedPopup
        visible={sessionActiveAlertVisible}
        onClose={() => setSessionActiveAlertVisible(false)}
        type="info"
        icon="battery-charging"
        title="Session in Progress"
        subtitle="A charging session is already running on your connected vehicle. View or stop it from the Charging tab."
        primaryBtn={{
          text: 'Go to Charging Tab',
          icon: 'arrow-forward',
          onPress: () => {
            setSessionActiveAlertVisible(false);
            router.push('/charging');
          },
        }}
        secondaryBtn={{
          text: 'Dismiss',
          onPress: () => setSessionActiveAlertVisible(false),
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: c.white,
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  navRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleSection: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  operatorText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.primary,
    letterSpacing: 1,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  nameText: {
    fontSize: 28,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.6,
    marginBottom: 4,
  },
  addressText: {
    fontSize: 13,
    color: c.muted,
  },
  heroImageContainer: {
    width: '100%',
    height: 200,
    paddingHorizontal: 20,
    marginVertical: 12,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    borderRadius: r.xl,
  },
  ratingAnd360Row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 18,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.text,
  },
  reviewsCount: {
    color: c.muted,
    fontWeight: '500',
  },
  view360Btn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: r.pill,
    borderWidth: 1,
    borderColor: c.line,
  },
  view360Text: {
    fontSize: 12,
    fontWeight: '700',
    color: c.dark,
  },
  thumbnailsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  thumbnailWrapper: {
    flex: 1,
    height: 60,
    borderRadius: r.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: c.surface,
  },
  thumbnailSelected: {
    borderColor: c.primary,
  },
  thumbnailImg: {
    width: '100%',
    height: '100%',
  },
  morePhotosOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  morePhotosText: {
    color: c.white,
    fontSize: 13,
    fontWeight: '800',
  },
  insuranceCard: {
    marginHorizontal: 20,
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 24,
  },
  insuranceIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.greenBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  insuranceTextBox: {
    flex: 1,
  },
  insuranceTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: c.text,
    marginBottom: 2,
  },
  insuranceSub: {
    fontSize: 11,
    color: c.muted,
  },
  insuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.greenBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: r.pill,
  },
  insuredBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.green,
  },
  specsHeader: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  specsTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: c.text,
  },
  specsViewAll: {
    fontSize: 13,
    color: c.muted,
    fontWeight: '600',
  },
  specsGrid: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  specGridRow: {
    flexDirection: 'row',
  },
  sectionHeading: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionHeadingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: c.text,
  },
  sectionHeadingSub: {
    fontSize: 12,
    color: c.muted,
  },
  connectorsContainer: {
    paddingHorizontal: 20,
    gap: 10,
  },
  connectorCard: {
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: c.line,
  },
  connectorCardSelected: {
    borderColor: c.primary,
  },
  connectorLeftBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectorIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  connectorType: {
    fontSize: 14,
    fontWeight: '700',
    color: c.text,
  },
  connectorStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  connectorActionBtn: {
    backgroundColor: c.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: r.pill,
  },
  connectorActionText: {
    color: c.white,
    fontSize: 12,
    fontWeight: '700',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: c.white,
    borderTopWidth: 1,
    borderTopColor: c.line,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceContainer: {},
  priceLabel: {
    fontSize: 12,
    color: c.muted,
    fontWeight: '500',
    marginBottom: 2,
  },
  priceValue: {
    fontSize: 26,
    fontWeight: '900',
    color: c.text,
  },
  pricePerDay: {
    fontSize: 13,
    color: c.muted,
  },
  bookNowBtn: {
    backgroundColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 32,
    borderRadius: r.pill,
  },
  bookNowText: {
    color: c.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
