import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  Pressable,
  Dimensions,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useStore, toggleFav, setSelectedCategory, setActiveFilter } from '../../src/store';
import AnimatedPopup from '../../src/components/AnimatedPopup';
import { STATIONS, CATEGORIES, SPECIAL_OFFER, USER_PROFILE, km, status, maxKw, avail } from '../../src/data';
import { c, r, shadows } from '../../src/theme';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const {
    vehicle,
    soc,
    loc,
    locReal,
    session,
    favs,
    selectedCategory,
    activeFilter,
    activeTrip,
    visitedStations,
    trips,
    notifications,
    userProfile,
  } = useStore();

  const [notifsVisible, setNotifsVisible] = useState(false);

  const greeting = (() => {
    const hr = new Date().getHours();
    return hr < 12 ? 'Good morning,' : hr < 17 ? 'Good afternoon,' : 'Good evening,';
  })();

  // Filtered and sorted stations
  const nearbyStations = [...STATIONS]
    .map((s) => ({ ...s, distance: km(loc, s) }))
    .sort((a, b) => a.distance - b.distance);

  const filteredStations = nearbyStations.filter((s) => {
    if (selectedCategory === 'fast') return s.connectors.some((cn) => cn.kw >= 60);
    if (selectedCategory === 'ac') return s.connectors.some((cn) => cn.type === 'Type 2');
    if (selectedCategory === 'highway') return s.address.toLowerCase().includes('expressway') || s.name.includes('Highway');
    return true;
  });

  const rangeRemaining = Math.round((vehicle.rangeKm * soc) / 100);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header Section with Map Background Snippet */}
      <View style={styles.headerSection}>
        {/* Map Background Snippet Graphic */}
        <View style={styles.mapSnippet}>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=600&q=80',
            }}
            style={styles.mapImage}
          />
          <View style={styles.mapOverlay} />

          {/* Map Location Pin */}
          <View style={styles.mapPinContainer}>
            <View style={styles.mapPinDot} />
            <View style={styles.mapPinBadge}>
              <Text style={styles.mapPinText}>Shivajinagar Hub</Text>
              <Text style={styles.mapPinSub}>• 3 chargers free</Text>
            </View>
          </View>

          {/* Map Target / GPS Button */}
          <Pressable
            style={styles.mapGpsBtn}
            onPress={() => router.push('/explore')}
          >
            <Ionicons name="locate" size={16} color={c.text} />
          </Pressable>
        </View>

        {/* Top Controls: Greeting, Avatar & Notification */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.greetingText}>{greeting}</Text>
            <Text style={styles.headlineText}>Find your{'\n'}next charge</Text>
          </View>

          <View style={styles.topActions}>
            <Pressable
              style={styles.iconCircle}
              onPress={() => setNotifsVisible(true)}
            >
              <Ionicons name="notifications-outline" size={20} color={c.text} />
              <View style={styles.notifDot} />
            </Pressable>

            <Pressable onPress={() => router.push('/profile')}>
              <View style={styles.avatar}>
                <Text style={styles.avatarInitial}>
                  {(userProfile.name?.trim() || userProfile.email?.trim() || 'E').charAt(0).toUpperCase()}
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Active Trip Strip Banner if Running */}
      {activeTrip && (
        <Pressable
          style={[styles.activeTripHomeBanner, shadows.card]}
          onPress={() => router.push('/trip')}
        >
          <View style={styles.tripLiveDot} />
          <View style={{ flex: 1, paddingHorizontal: 10 }}>
            <Text style={styles.tripLiveTitle}>
              Active Trip: {activeTrip.originName} ➔ {activeTrip.destName}
            </Text>
            <Text style={styles.tripLiveSub}>
              {activeTrip.remainingKm} km remaining •{' '}
              {activeTrip.isSufficient ? '🟢 Battery Sufficient' : '🔴 Charging Stop Needed'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
        </Pressable>
      )}

      {/* Floating Search / Charging Location Card */}
      <View style={[styles.searchCard, shadows.card]}>
        <View style={styles.searchFields}>
          {/* Location Row */}
          <View style={styles.searchRow}>
            <View style={styles.searchIconBox}>
              <Ionicons name="location-outline" size={18} color={c.primary} />
            </View>
            <View style={styles.searchTextCol}>
              <Text style={styles.searchLabel}>Charging location</Text>
              <Text style={styles.searchValue} numberOfLines={1}>
                {locReal ? 'Current GPS Location' : USER_PROFILE.currentLocation}
              </Text>
            </View>
          </View>

          <View style={styles.searchDivider} />

          {/* Preferred Connector Row */}
          <View style={styles.searchRow}>
            <View style={styles.searchIconBox}>
              <Ionicons name="flash-outline" size={18} color={c.primary} />
            </View>
            <View style={styles.searchTextCol}>
              <Text style={styles.searchLabel}>Preferred connector & speed</Text>
              <Text style={styles.searchValue}>{USER_PROFILE.selectedConnector}</Text>
            </View>
          </View>
        </View>

        {/* Action Arrow Button */}
        <Pressable
          style={[styles.searchActionBtn, shadows.button]}
          onPress={() => router.push('/explore')}
        >
          <Ionicons name="arrow-forward" size={20} color={c.white} />
        </Pressable>
      </View>

      {/* Battery SOC & Vehicle Status Card */}
      <View style={[styles.vehicleCard, shadows.card]}>
        <View style={styles.vehicleTopRow}>
          <View>
            <Text style={styles.vehicleLabel}>Connected Vehicle</Text>
            <Text style={styles.vehicleName}>
              {vehicle.make} {vehicle.model}
            </Text>
          </View>

          <View style={styles.socBadge}>
            <Ionicons name="battery-charging" size={16} color={c.green} style={{ marginRight: 4 }} />
            <Text style={styles.socBadgeText}>{Math.round(soc)}%</Text>
          </View>
        </View>

        {/* Battery Progress Bar */}
        <View style={styles.progressBarTrack}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${soc}%`,
                backgroundColor: soc > 20 ? c.green : c.primary,
              },
            ]}
          />
        </View>

        <View style={styles.vehicleBottomRow}>
          <Text style={styles.rangeText}>
            ~{rangeRemaining} km range remaining • {vehicle.batteryKwh} kWh pack
          </Text>

          {session ? (
            <Pressable
              style={styles.chargingActivePill}
              onPress={() => router.push('/charging')}
            >
              <Text style={styles.chargingActiveText}>⚡ Charging now</Text>
            </Pressable>
          ) : (
            <Pressable
              style={styles.startChargeBtn}
              onPress={() => router.push(`/station/${STATIONS[0].id}`)}
            >
              <Text style={styles.startChargeBtnText}>Charge Now</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Quick SOS Emergency Banner */}
      <Pressable
        style={[styles.sosQuickBanner, shadows.card]}
        onPress={() => router.push('/emergency')}
      >
        <View style={styles.sosQuickIconBox}>
          <Ionicons name="warning" size={20} color={c.white} />
        </View>
        <View style={{ flex: 1, paddingRight: 6 }}>
          <Text style={styles.sosQuickTitle}>Peer-to-Peer SOS Help</Text>
          <Text style={styles.sosQuickSub}>Raise alert to nearby EV drivers</Text>
        </View>
        <View style={styles.sosArrowBox}>
          <Ionicons name="arrow-forward" size={16} color={c.white} />
        </View>
      </Pressable>

      {/* 3 Unified Quick Action Buttons */}
      <View style={styles.quickActionsContainer}>
        <Pressable
          style={[styles.quickActionCard, shadows.card]}
          onPress={() => router.push('/explore')}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: c.primaryLight }]}>
            <MaterialCommunityIcons name="ev-station" size={20} color={c.primary} />
          </View>
          <Text style={styles.quickActionTitle}>Find Station</Text>
          <Text style={styles.quickActionSub}>Nearby Chargers</Text>
        </Pressable>

        <Pressable
          style={[styles.quickActionCard, shadows.card]}
          onPress={() => router.push('/trip')}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: '#EFF8FF' }]}>
            <Ionicons name="navigate" size={19} color="#2563EB" />
          </View>
          <Text style={styles.quickActionTitle}>Make My Trip</Text>
          <Text style={styles.quickActionSub}>EV Route Planner</Text>
        </Pressable>

        <Pressable
          style={[styles.quickActionCard, shadows.card]}
          onPress={() => router.push('/emergency')}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: '#FEF3F2' }]}>
            <Ionicons name="warning" size={19} color="#FA383E" />
          </View>
          <Text style={styles.quickActionTitle}>Emergency SOS</Text>
          <Text style={styles.quickActionSub}>24/7 Road Help</Text>
        </Pressable>
      </View>

      {/* Categories Horizontal Scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesContainer}
      >
        {CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <Pressable
              key={cat.id}
              style={[
                styles.categoryCard,
                isSelected ? styles.categoryCardActive : styles.categoryCardInactive,
                shadows.card,
              ]}
              onPress={() => setSelectedCategory(cat.id)}
            >
              <View
                style={[
                  styles.categoryIconCircle,
                  isSelected ? styles.categoryIconActive : styles.categoryIconInactive,
                ]}
              >
                <Ionicons
                  name={cat.icon as any}
                  size={18}
                  color={isSelected ? c.white : c.text}
                />
              </View>
              <Text
                style={[
                  styles.categoryName,
                  isSelected ? styles.categoryTextActive : styles.categoryTextInactive,
                ]}
              >
                {cat.name}
              </Text>
              <Text
                style={[
                  styles.categoryCount,
                  isSelected ? styles.categoryCountActive : styles.categoryCountInactive,
                ]}
              >
                {cat.count}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Special Offer / Highway charging Banner */}
      <View style={[styles.offerBanner, shadows.cardHover]}>
        <Image source={{ uri: SPECIAL_OFFER.image }} style={styles.offerBgImage} />
        <View style={styles.offerOverlay} />

        <View style={styles.offerTopRow}>
          <Text style={styles.offerTag}>{SPECIAL_OFFER.tag}</Text>
          <View style={styles.offerPill}>
            <Ionicons name="flash" size={11} color={c.white} style={{ marginRight: 3 }} />
            <Text style={styles.offerPillText}>{SPECIAL_OFFER.badge}</Text>
          </View>
        </View>

        <Text style={styles.offerTitle}>{SPECIAL_OFFER.title}</Text>
        <Text style={styles.offerSubtitle}>{SPECIAL_OFFER.subtitle}</Text>

        <Pressable
          style={styles.offerArrowBtn}
          onPress={() => router.push(`/station/s6`)}
        >
          <Ionicons name="arrow-forward" size={18} color={c.dark} />
        </Pressable>
      </View>

      {/* Nearby Charging Stations Section */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Nearby stations</Text>
        <Pressable
          style={{ flexDirection: 'row', alignItems: 'center' }}
          onPress={() => router.push('/explore')}
        >
          <Text style={styles.viewAllText}>View all</Text>
          <Ionicons name="chevron-forward" size={14} color={c.muted} />
        </Pressable>
      </View>

      {/* Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterChipsContainer}
      >
        <Pressable
          style={[
            styles.filterChip,
            activeFilter === 'recommended' ? styles.filterChipActive : styles.filterChipInactive,
          ]}
          onPress={() => setActiveFilter('recommended')}
        >
          <Ionicons
            name="sparkles"
            size={14}
            color={activeFilter === 'recommended' ? c.white : c.text}
            style={{ marginRight: 5 }}
          />
          <Text
            style={[
              styles.filterChipText,
              activeFilter === 'recommended' && styles.filterChipTextActive,
            ]}
          >
            Recommended
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.filterChip,
            activeFilter === 'price' ? styles.filterChipActive : styles.filterChipInactive,
          ]}
          onPress={() => setActiveFilter('price')}
        >
          <Text
            style={[
              styles.filterChipText,
              activeFilter === 'price' && styles.filterChipTextActive,
            ]}
          >
            Price: Low to High
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.filterChip,
            activeFilter === 'kw' ? styles.filterChipActive : styles.filterChipInactive,
          ]}
          onPress={() => setActiveFilter('kw')}
        >
          <Text
            style={[
              styles.filterChipText,
              activeFilter === 'kw' && styles.filterChipTextActive,
            ]}
          >
            Fast DC (60+ kW)
          </Text>
          <Ionicons name="chevron-down" size={12} color={c.muted} style={{ marginLeft: 4 }} />
        </Pressable>
      </ScrollView>

      {/* Station Cards Carousel */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carsCardsContainer}
      >
        {filteredStations.map((station) => {
          const isFav = favs.includes(station.id);
          const st = status(station);
          const freeCount = avail(station);
          const peakKw = maxKw(station);

          return (
            <Pressable
              key={station.id}
              style={[styles.stationCard, shadows.card]}
              onPress={() => router.push(`/station/${station.id}`)}
            >
              {/* Badges & Favorite Heart */}
              <View style={styles.stationCardTopRow}>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: st.color === '#12B76A' ? c.greenBg : c.primaryLight },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: st.color },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusBadgeText,
                      { color: st.color === '#12B76A' ? c.green : c.primary },
                    ]}
                  >
                    {freeCount}/{station.connectors.length} Free
                  </Text>
                </View>

                <Pressable
                  style={styles.heartBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    toggleFav(station.id);
                  }}
                >
                  <Ionicons
                    name={isFav ? 'heart' : 'heart-outline'}
                    size={18}
                    color={isFav ? c.primary : c.muted}
                  />
                </Pressable>
              </View>

              {/* Station Image */}
              <Image
                source={{ uri: station.image }}
                style={styles.stationCardImage}
                resizeMode="cover"
              />

              {/* Station Info */}
              <View style={styles.stationCardInfo}>
                <Text style={styles.stationCardName} numberOfLines={1}>
                  {station.name}
                </Text>
                <Text style={styles.stationCardSub} numberOfLines={1}>
                  {station.distance.toFixed(1)} km away • {peakKw} kW Fast DC
                </Text>
                <View style={styles.stationCardPriceRow}>
                  <Text style={styles.stationCardPrice}>₹{station.price}</Text>
                  <Text style={styles.stationCardPerKwh}> / kWh</Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 11. Recently Visited Stations Section */}
      {visitedStations && visitedStations.length > 0 && (
        <View style={{ marginTop: 22 }}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recently visited</Text>
            <Pressable onPress={() => router.push('/explore')}>
              <Text style={styles.viewAllText}>View all</Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.visitedCardsContainer}
          >
            {visitedStations.map((st) => (
              <Pressable
                key={st.id}
                style={[styles.visitedCard, shadows.card]}
                onPress={() => router.push(`/station/${st.id}`)}
              >
                <View style={styles.visitedTopRow}>
                  <View style={styles.visitedIconCircle}>
                    <MaterialCommunityIcons name="ev-station" size={18} color={c.primary} />
                  </View>
                  <View style={styles.visitedKwBadge}>
                    <Text style={styles.visitedKwText}>{maxKw(st)} kW</Text>
                  </View>
                </View>

                <Text style={styles.visitedName} numberOfLines={1}>
                  {st.name}
                </Text>
                <Text style={styles.visitedAddress} numberOfLines={1}>
                  {st.address}
                </Text>
                <View style={styles.visitedBottomRow}>
                  <Text style={styles.visitedPrice}>₹{st.price}/kWh</Text>
                  <Text style={styles.visitedPlugCount}>{st.connectors.length} Plugs</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* 12. Recent Trips Section */}
      {trips && trips.length > 0 && (
        <View style={{ marginTop: 22, paddingHorizontal: 20 }}>
          <View style={styles.tripsHeaderRow}>
            <Text style={styles.sectionTitle}>Recent trips</Text>
            <Pressable onPress={() => router.push('/trip')}>
              <Text style={styles.viewAllText}>Plan new trip</Text>
            </Pressable>
          </View>

          {trips.slice(0, 2).map((tr) => (
            <Pressable
              key={tr.id}
              style={[styles.homeTripCard, shadows.card]}
              onPress={() => router.push('/trip')}
            >
              <View style={styles.homeTripLeft}>
                <View style={styles.homeTripIconBox}>
                  <Ionicons name="navigate" size={18} color="#2563EB" />
                </View>
                <View>
                  <Text style={styles.homeTripRoute}>
                    {tr.originName} ➔ {tr.destName}
                  </Text>
                  <Text style={styles.homeTripSub}>
                    {tr.totalDistanceKm} km • {tr.startedAt}
                  </Text>
                </View>
              </View>

              <View style={styles.homeTripRight}>
                <View style={styles.homeTripStatusBadge}>
                  <Text style={styles.homeTripStatusText}>Completed</Text>
                </View>
                <Text style={styles.homeTripSoc}>SOC {tr.currentSoc}%</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* 13. Important Notifications Animated Popup */}
      <AnimatedPopup
        visible={notifsVisible}
        onClose={() => setNotifsVisible(false)}
        type="info"
        icon="notifications"
        title="Notifications & Updates"
        subtitle="Important EV charging and highway alerts."
        primaryBtn={{
          text: 'Dismiss All',
          onPress: () => setNotifsVisible(false),
        }}
      >
        <View style={{ width: '100%' }}>
          {notifications.map((n) => (
            <View key={n.id} style={styles.notifItem}>
              <View style={styles.notifHeader}>
                <Text style={styles.notifTitle} numberOfLines={1}>
                  {n.title}
                </Text>
                <Text style={styles.notifTime}>{n.time}</Text>
              </View>
              <Text style={styles.notifDesc}>{n.desc}</Text>
            </View>
          ))}
        </View>
      </AnimatedPopup>

      {/* Bottom spacer for floating navigation bar */}
      <View style={{ height: 110 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.surface,
  },
  contentContainer: {
    paddingTop: Platform.OS === 'ios' ? 54 : 36,
  },
  headerSection: {
    position: 'relative',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  mapSnippet: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 170,
    height: 140,
    borderBottomLeftRadius: 36,
    overflow: 'hidden',
  },
  mapImage: {
    width: '100%',
    height: '100%',
    opacity: 0.35,
  },
  mapOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(248, 249, 250, 0.45)',
  },
  mapPinContainer: {
    position: 'absolute',
    top: 50,
    left: 20,
    alignItems: 'center',
  },
  mapPinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: c.primary,
    borderWidth: 3,
    borderColor: 'rgba(255, 59, 48, 0.35)',
    marginBottom: 4,
  },
  mapPinBadge: {
    backgroundColor: c.white,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: r.sm,
    ...shadows.card,
  },
  mapPinText: {
    fontSize: 10,
    fontWeight: '700',
    color: c.text,
  },
  mapPinSub: {
    fontSize: 8,
    color: c.muted,
  },
  mapGpsBtn: {
    position: 'absolute',
    bottom: 12,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greetingText: {
    fontSize: 15,
    color: c.muted,
    fontWeight: '500',
    marginBottom: 4,
  },
  headlineText: {
    fontSize: 30,
    fontWeight: '800',
    color: c.text,
    lineHeight: 36,
    letterSpacing: -0.8,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.line,
    ...shadows.card,
  },
  notifDot: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: c.primary,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: c.white,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: c.white,
    fontSize: 18,
    fontWeight: '900',
  },
  activeTripHomeBanner: {
    marginHorizontal: 20,
    backgroundColor: '#1E2226',
    borderRadius: r.lg,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  tripLiveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#12B76A',
  },
  tripLiveTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tripLiveSub: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 2,
  },
  searchCard: {
    marginHorizontal: 20,
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 16,
  },
  searchFields: {
    flex: 1,
    paddingRight: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: c.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  searchTextCol: {
    flex: 1,
  },
  searchLabel: {
    fontSize: 11,
    color: c.muted,
    fontWeight: '500',
    marginBottom: 2,
  },
  searchValue: {
    fontSize: 14,
    fontWeight: '700',
    color: c.text,
  },
  searchDivider: {
    height: 1,
    backgroundColor: c.line,
    marginVertical: 10,
    marginLeft: 44,
  },
  searchActionBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleCard: {
    marginHorizontal: 20,
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 20,
  },
  vehicleTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  vehicleLabel: {
    fontSize: 11,
    color: c.muted,
    fontWeight: '600',
    marginBottom: 2,
  },
  vehicleName: {
    fontSize: 17,
    fontWeight: '800',
    color: c.text,
  },
  socBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.greenBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: r.pill,
  },
  socBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: c.green,
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: c.surface,
    borderRadius: 4,
    overflow: 'hidden',
    marginVertical: 6,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  vehicleBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  rangeText: {
    fontSize: 12,
    color: c.muted,
    fontWeight: '500',
  },
  chargingActivePill: {
    backgroundColor: c.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: r.pill,
  },
  chargingActiveText: {
    color: c.white,
    fontSize: 11,
    fontWeight: '700',
  },
  startChargeBtn: {
    backgroundColor: c.surface,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: r.pill,
    borderWidth: 1,
    borderColor: c.line,
  },
  startChargeBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.text,
  },
  sosQuickBanner: {
    marginHorizontal: 20,
    backgroundColor: '#FFF5F5',
    borderRadius: r.lg,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(250, 56, 62, 0.35)',
    marginBottom: 20,
  },
  sosQuickIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FA383E',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sosQuickTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    marginBottom: 2,
  },
  sosQuickSub: {
    fontSize: 11,
    color: c.muted,
  },
  sosArrowBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FA383E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoriesContainer: {
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  categoryCard: {
    width: 105,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: r.lg,
    alignItems: 'center',
  },
  categoryCardActive: {
    backgroundColor: c.dark,
  },
  categoryCardInactive: {
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
  },
  categoryIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  categoryIconActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  categoryIconInactive: {
    backgroundColor: c.surface,
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  categoryTextActive: {
    color: c.white,
  },
  categoryTextInactive: {
    color: c.text,
  },
  categoryCount: {
    fontSize: 11,
  },
  categoryCountActive: {
    color: 'rgba(255, 255, 255, 0.65)',
  },
  categoryCountInactive: {
    color: c.muted,
  },
  offerBanner: {
    marginHorizontal: 20,
    height: 175,
    borderRadius: r.xl,
    overflow: 'hidden',
    position: 'relative',
    padding: 20,
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  offerBgImage: {
    ...StyleSheet.absoluteFill,
  },
  offerOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10, 15, 20, 0.72)',
  },
  offerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  offerTag: {
    fontSize: 11,
    fontWeight: '800',
    color: c.primary,
    letterSpacing: 0.8,
  },
  offerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: r.pill,
  },
  offerPillText: {
    fontSize: 10,
    color: c.white,
    fontWeight: '600',
  },
  offerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: c.white,
    lineHeight: 28,
  },
  offerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.75)',
    marginBottom: 4,
  },
  offerArrowBtn: {
    position: 'absolute',
    bottom: 16,
    left: 20,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: c.text,
  },
  viewAllText: {
    fontSize: 13,
    color: c.muted,
    fontWeight: '600',
    marginRight: 2,
  },
  filterChipsContainer: {
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: r.pill,
  },
  filterChipActive: {
    backgroundColor: c.dark,
  },
  filterChipInactive: {
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: c.text,
  },
  filterChipTextActive: {
    color: c.white,
  },
  carsCardsContainer: {
    paddingHorizontal: 20,
    gap: 16,
  },
  stationCard: {
    width: width * 0.65,
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 14,
    borderWidth: 1,
    borderColor: c.line,
  },
  stationCardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: r.pill,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heartBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stationCardImage: {
    width: '100%',
    height: 120,
    borderRadius: r.md,
    marginVertical: 4,
  },
  stationCardInfo: {
    marginTop: 6,
  },
  stationCardName: {
    fontSize: 15,
    fontWeight: '700',
    color: c.text,
    marginBottom: 2,
  },
  stationCardSub: {
    fontSize: 11,
    color: c.muted,
    marginBottom: 6,
  },
  stationCardPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  stationCardPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: c.text,
  },
  stationCardPerKwh: {
    fontSize: 12,
    color: c.muted,
  },
  quickActionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 16,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
  },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickActionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: c.text,
    textAlign: 'center',
  },
  quickActionSub: {
    fontSize: 10,
    color: c.muted,
    marginTop: 1,
    textAlign: 'center',
  },
  visitedCardsContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  visitedCard: {
    width: 175,
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: c.line,
  },
  visitedTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  visitedIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visitedKwBadge: {
    backgroundColor: c.dark,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: r.pill,
  },
  visitedKwText: {
    fontSize: 10,
    fontWeight: '800',
    color: c.white,
  },
  visitedName: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
    marginBottom: 2,
  },
  visitedAddress: {
    fontSize: 11,
    color: c.muted,
    marginBottom: 8,
  },
  visitedBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  visitedPrice: {
    fontSize: 12,
    fontWeight: '800',
    color: c.primary,
  },
  visitedPlugCount: {
    fontSize: 10,
    color: c.muted,
    fontWeight: '600',
  },
  tripsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  homeTripCard: {
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 8,
  },
  homeTripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  homeTripIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  homeTripRoute: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  homeTripSub: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },
  homeTripRight: {
    alignItems: 'flex-end',
  },
  homeTripStatusBadge: {
    backgroundColor: 'rgba(18, 183, 106, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: r.pill,
    marginBottom: 3,
  },
  homeTripStatusText: {
    fontSize: 10,
    fontWeight: '800',
    color: c.green,
  },
  homeTripSoc: {
    fontSize: 10,
    color: c.muted,
    fontWeight: '600',
  },
  notifItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  notifTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
    flex: 1,
    marginRight: 6,
  },
  notifTime: {
    fontSize: 10,
    color: c.muted,
    fontWeight: '600',
  },
  notifDesc: {
    fontSize: 11,
    color: '#475467',
    lineHeight: 16,
  },
});
