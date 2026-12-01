import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  StyleSheet,
  Image,
  Pressable,
  Platform,
  ActivityIndicator,
  Linking,
  Dimensions,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useStore, toggleFav, setUserLocation, setLiveStations } from '../../src/store';
import { getRealUserLocation, fetchNearbyRealStations } from '../../src/realtimeStations';
import { km, status, maxKw, avail, Station } from '../../src/data';
import { c, r, shadows } from '../../src/theme';

const { width } = Dimensions.get('window');

export default function ExploreScreen() {
  const { loc, locReal, userAddress, favs, liveStations } = useStore();

  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'fast' | 'available' | 'ac'>('all');
  const [selectedConnectorFilter, setSelectedConnectorFilter] = useState<'all' | 'CCS2' | 'Type 2' | 'CHAdeMO'>('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'budget'>('all');
  const [selectedRadius, setSelectedRadius] = useState<number>(30); // 30 km radius
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [loadingStations, setLoadingStations] = useState(false);
  const [selectedMapStation, setSelectedMapStation] = useState<Station | null>(null);

  // Load user's real GPS location and nearby real-time stations
  const loadLocationAndStations = async () => {
    setLoadingLocation(true);
    setLoadingStations(true);

    try {
      // 1. Get real GPS
      const locRes = await getRealUserLocation();
      setUserLocation(locRes.coords, locRes.address);

      // 2. Fetch real-time charging stations around user's exact coordinates
      const nearby = await fetchNearbyRealStations(
        locRes.coords.lat,
        locRes.coords.lng,
        selectedRadius
      );
      setLiveStations(nearby);
    } catch (e) {
    } finally {
      setLoadingLocation(false);
      setLoadingStations(false);
    }
  };

  useEffect(() => {
    loadLocationAndStations();
  }, [selectedRadius]);

  // Calculate distance for all stations from the user's real coordinates
  const stationsWithDistance = (liveStations || []).map((s: Station) => ({
    ...s,
    distance: km(loc, s),
  })).sort((a, b) => a.distance - b.distance);

  // Filter stations by search query, power, connector, and price
  const filteredStations = stationsWithDistance.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.address.toLowerCase().includes(search.toLowerCase()) ||
      (s.operator && s.operator.toLowerCase().includes(search.toLowerCase()));

    let matchesFilter = true;
    if (selectedFilter === 'fast') {
      matchesFilter = s.connectors.some((c) => c.kw >= 60);
    } else if (selectedFilter === 'available') {
      matchesFilter = avail(s) > 0;
    } else if (selectedFilter === 'ac') {
      matchesFilter = s.connectors.some((c) => c.type === 'Type 2');
    }

    if (selectedConnectorFilter !== 'all') {
      matchesFilter = matchesFilter && s.connectors.some((c) => c.type === selectedConnectorFilter);
    }

    if (priceFilter === 'budget') {
      matchesFilter = matchesFilter && s.price <= 19;
    }

    return matchesSearch && matchesFilter;
  });

  const openNavigation = (station: Station) => {
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`
    );
  };

  return (
    <View style={styles.screen}>
      {/* Header with Search and Real-Time Location */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Text style={styles.headerTitle}>Near Charging Station</Text>

          {/* List / Map View Toggle */}
          <View style={styles.viewTogglePill}>
            <Pressable
              style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
              onPress={() => setViewMode('list')}
            >
              <Ionicons
                name="list"
                size={14}
                color={viewMode === 'list' ? c.white : c.text}
              />
              <Text style={[styles.toggleText, viewMode === 'list' && styles.toggleTextActive]}>
                List
              </Text>
            </Pressable>

            <Pressable
              style={[styles.toggleBtn, viewMode === 'map' && styles.toggleBtnActive]}
              onPress={() => {
                setViewMode('map');
                if (filteredStations.length > 0 && !selectedMapStation) {
                  setSelectedMapStation(filteredStations[0]);
                }
              }}
            >
              <Ionicons
                name="map"
                size={14}
                color={viewMode === 'map' ? c.white : c.text}
              />
              <Text style={[styles.toggleText, viewMode === 'map' && styles.toggleTextActive]}>
                Map
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Live GPS Location Bar */}
        <View style={[styles.gpsBar, shadows.card]}>
          <View style={styles.gpsPulseDot} />
          <View style={{ flex: 1, marginRight: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.gpsLabel}>
                {locReal ? '📍 Live GPS Location' : '📍 Location (Default)'}
              </Text>
            </View>
            <Text style={styles.gpsAddress} numberOfLines={1}>
              {loadingLocation ? 'Detecting your coordinates...' : userAddress}
            </Text>
          </View>

          <Pressable
            style={styles.refreshGpsBtn}
            onPress={loadLocationAndStations}
            disabled={loadingLocation}
          >
            {loadingLocation ? (
              <ActivityIndicator size="small" color={c.primary} />
            ) : (
              <Ionicons name="refresh" size={16} color={c.primary} />
            )}
          </Pressable>
        </View>

        {/* Search Input Box */}
        <View style={[styles.searchBox, shadows.card]}>
          <Ionicons name="search-outline" size={20} color={c.muted} style={{ marginRight: 10 }} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search stations, operators, streets..."
            placeholderTextColor={c.muted}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={c.muted} />
            </Pressable>
          )}
        </View>

        {/* Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterPillsRow}
        >
          <Pressable
            style={[
              styles.pill,
              selectedFilter === 'all' && selectedConnectorFilter === 'all' && priceFilter === 'all'
                ? styles.pillActive
                : styles.pillInactive,
            ]}
            onPress={() => {
              setSelectedFilter('all');
              setSelectedConnectorFilter('all');
              setPriceFilter('all');
            }}
          >
            <Ionicons
              name="grid-outline"
              size={13}
              color={selectedFilter === 'all' && selectedConnectorFilter === 'all' && priceFilter === 'all' ? c.white : c.text}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.pillText,
                selectedFilter === 'all' && selectedConnectorFilter === 'all' && priceFilter === 'all' && styles.pillTextActive,
              ]}
            >
              All
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.pill,
              selectedFilter === 'available' ? styles.pillActive : styles.pillInactive,
            ]}
            onPress={() => setSelectedFilter(selectedFilter === 'available' ? 'all' : 'available')}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={13}
              color={selectedFilter === 'available' ? c.white : c.text}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.pillText, selectedFilter === 'available' && styles.pillTextActive]}>
              Available Chargers
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.pill,
              selectedFilter === 'fast' ? styles.pillActive : styles.pillInactive,
            ]}
            onPress={() => setSelectedFilter(selectedFilter === 'fast' ? 'all' : 'fast')}
          >
            <Ionicons
              name="flash"
              size={13}
              color={selectedFilter === 'fast' ? c.white : c.text}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.pillText, selectedFilter === 'fast' && styles.pillTextActive]}>
              DC Fast (60+ kW)
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.pill,
              selectedFilter === 'ac' ? styles.pillActive : styles.pillInactive,
            ]}
            onPress={() => setSelectedFilter(selectedFilter === 'ac' ? 'all' : 'ac')}
          >
            <Text style={[styles.pillText, selectedFilter === 'ac' && styles.pillTextActive]}>
              AC Charging
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.pill,
              selectedConnectorFilter === 'CCS2' ? styles.pillActive : styles.pillInactive,
            ]}
            onPress={() =>
              setSelectedConnectorFilter(selectedConnectorFilter === 'CCS2' ? 'all' : 'CCS2')
            }
          >
            <Text style={[styles.pillText, selectedConnectorFilter === 'CCS2' && styles.pillTextActive]}>
              CCS2
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.pill,
              priceFilter === 'budget' ? styles.pillActive : styles.pillInactive,
            ]}
            onPress={() => setPriceFilter(priceFilter === 'budget' ? 'all' : 'budget')}
          >
            <Text style={[styles.pillText, priceFilter === 'budget' && styles.pillTextActive]}>
              Under ₹20/kWh
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* ----------------- MAP VIEW ----------------- */}
      {viewMode === 'map' ? (
        <View style={styles.mapViewContainer}>
          {/* Simulated Map Canvas */}
          <View style={styles.mapCanvas}>
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1200&q=80',
              }}
              style={styles.mapBackgroundImg}
            />
            <View style={styles.mapCanvasOverlay} />

            {/* User Live GPS Marker */}
            <View style={styles.userLocationMarker}>
              <View style={styles.userPulseRing} />
              <View style={styles.userBlueDot} />
              <View style={styles.userMarkerLabel}>
                <Text style={styles.userMarkerText}>You Are Here</Text>
              </View>
            </View>

            {/* Interactive Charging Station Markers */}
            {filteredStations.slice(0, 6).map((st, i) => {
              const isSelected = selectedMapStation?.id === st.id;
              const positions = [
                { top: '22%', left: '35%' },
                { top: '38%', left: '72%' },
                { top: '55%', left: '25%' },
                { top: '68%', left: '60%' },
                { top: '15%', left: '65%' },
                { top: '48%', left: '42%' },
              ];
              const pos = positions[i % positions.length];

              return (
                <Pressable
                  key={st.id}
                  style={[
                    styles.stationMapMarker,
                    pos as any,
                    isSelected && styles.stationMarkerSelected,
                  ]}
                  onPress={() => setSelectedMapStation(st)}
                >
                  <View
                    style={[
                      styles.markerIconBox,
                      { backgroundColor: isSelected ? c.primary : '#1E2226' },
                    ]}
                  >
                    <MaterialCommunityIcons name="ev-station" size={16} color={c.white} />
                  </View>
                  <View style={styles.markerPriceBadge}>
                    <Text style={styles.markerPriceText}>₹{st.price}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Floating Selected Station Preview Card */}
          {selectedMapStation && (
            <View style={[styles.mapFloatingCard, shadows.floating]}>
              <View style={styles.floatingTopRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.floatingOperator}>
                    {selectedMapStation.operator || 'PUBLIC EV HUB'}
                  </Text>
                  <Text style={styles.floatingName}>{selectedMapStation.name}</Text>
                  <Text style={styles.floatingAddress} numberOfLines={1}>
                    {selectedMapStation.address}
                  </Text>
                </View>
                <Pressable
                  style={styles.floatingHeartBtn}
                  onPress={() => toggleFav(selectedMapStation.id)}
                >
                  <Ionicons
                    name={favs.includes(selectedMapStation.id) ? 'heart' : 'heart-outline'}
                    size={22}
                    color={favs.includes(selectedMapStation.id) ? c.primary : c.muted}
                  />
                </Pressable>
              </View>

              <View style={styles.floatingMetaRow}>
                <Text style={styles.floatingMetaText}>
                  ⚡ {maxKw(selectedMapStation)} kW Fast DC • {avail(selectedMapStation)}/{selectedMapStation.connectors.length} Plugs Free
                </Text>
                <Text style={styles.floatingPriceText}>₹{selectedMapStation.price}/kWh</Text>
              </View>

              <View style={styles.floatingActionsRow}>
                <Pressable
                  style={styles.floatingNavBtn}
                  onPress={() => openNavigation(selectedMapStation)}
                >
                  <Ionicons name="navigate" size={16} color={c.white} style={{ marginRight: 6 }} />
                  <Text style={styles.floatingNavBtnText}>Get Directions</Text>
                </Pressable>

                <Pressable
                  style={styles.floatingDetailsBtn}
                  onPress={() => router.push(`/station/${selectedMapStation.id}`)}
                >
                  <Text style={styles.floatingDetailsBtnText}>View Details</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      ) : (
        /* ----------------- LIST VIEW ----------------- */
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.listHeaderRow}>
            <Text style={styles.resultsCount}>
              Found {filteredStations.length} stations within {selectedRadius} km
            </Text>

            {/* Quick Radius Selector */}
            <View style={styles.radiusSelector}>
              {[10, 25, 50].map((rVal) => (
                <Pressable
                  key={rVal}
                  style={[
                    styles.radiusPill,
                    selectedRadius === rVal && styles.radiusPillActive,
                  ]}
                  onPress={() => setSelectedRadius(rVal)}
                >
                  <Text
                    style={[
                      styles.radiusText,
                      selectedRadius === rVal && styles.radiusTextActive,
                    ]}
                  >
                    {rVal}km
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {loadingStations ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={c.primary} />
              <Text style={styles.loadingText}>Fetching live chargers near your location...</Text>
            </View>
          ) : filteredStations.length === 0 ? (
            <View style={[styles.emptyContainer, shadows.card]}>
              <Ionicons name="battery-dead-outline" size={44} color={c.muted} style={{ marginBottom: 10 }} />
              <Text style={styles.emptyTitle}>No Chargers Found</Text>
              <Text style={styles.emptySub}>
                Try widening the search radius or clearing the filters.
              </Text>
              <Pressable
                style={styles.widenRadiusBtn}
                onPress={() => {
                  setSelectedRadius(50);
                  setSelectedFilter('all');
                  setSelectedConnectorFilter('all');
                  setPriceFilter('all');
                  setSearch('');
                }}
              >
                <Text style={styles.widenRadiusText}>Search up to 50 km</Text>
              </Pressable>
            </View>
          ) : (
            filteredStations.map((station) => {
              const isFav = favs.includes(station.id);
              const st = status(station);
              const freePlugs = avail(station);
              const peakKw = maxKw(station);

              return (
                <Pressable
                  key={station.id}
                  style={[styles.stationListCard, shadows.card]}
                  onPress={() => router.push(`/station/${station.id}`)}
                >
                  {/* Station Operator, Name, Heart */}
                  <View style={styles.stationTopRow}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.stationOperator}>
                        {station.operator || 'PUBLIC EV HUB'}
                      </Text>
                      <Text style={styles.stationName}>{station.name}</Text>
                      <Text style={styles.stationAddress} numberOfLines={1}>
                        {station.address}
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
                        size={20}
                        color={isFav ? c.primary : c.muted}
                      />
                    </Pressable>
                  </View>

                  {/* Station Image with Distance Overlay Badge */}
                  <View style={styles.imageWrapper}>
                    <Image
                      source={{ uri: station.image }}
                      style={styles.stationImg}
                      resizeMode="cover"
                    />
                    {/* Real Distance Badge */}
                    <View style={styles.distanceBadge}>
                      <Ionicons name="navigate" size={12} color={c.white} style={{ marginRight: 4 }} />
                      <Text style={styles.distanceText}>
                        {station.distance < 1
                          ? `${Math.round(station.distance * 1000)} m`
                          : `${station.distance.toFixed(1)} km`}
                      </Text>
                    </View>

                    {/* Rating Badge */}
                    <View style={styles.ratingBadge}>
                      <Ionicons name="star" size={11} color="#FFB800" style={{ marginRight: 3 }} />
                      <Text style={styles.ratingText}>{station.rating || 4.8}</Text>
                    </View>
                  </View>

                  {/* Connectors & Hours Row */}
                  <View style={styles.stationInfoRow}>
                    <View style={styles.connectorsTagsRow}>
                      {station.connectors.map((cn, ci) => (
                        <View key={ci} style={styles.connectorTag}>
                          <Text style={styles.connectorTagText}>
                            {cn.type} ({cn.kw}kW)
                          </Text>
                        </View>
                      ))}
                    </View>

                    <Text style={styles.hoursText}>🕒 {station.hours || '24 Hours'}</Text>
                  </View>

                  {/* Bottom Specs & Action Bar */}
                  <View style={styles.stationBottomRow}>
                    <View style={styles.specsRow}>
                      <View style={styles.miniSpec}>
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: st.color },
                          ]}
                        />
                        <Text
                          style={[
                            styles.miniSpecText,
                            { color: st.color === '#12B76A' ? c.green : c.text },
                          ]}
                        >
                          {freePlugs}/{station.connectors.length} Free
                        </Text>
                      </View>

                      <View style={styles.priceContainer}>
                        <Text style={styles.priceNumber}>₹{station.price}</Text>
                        <Text style={styles.priceUnit}>/kWh</Text>
                      </View>
                    </View>

                    {/* Actions */}
                    <View style={styles.cardActions}>
                      <Pressable
                        style={styles.directionsBtn}
                        onPress={(e) => {
                          e.stopPropagation();
                          openNavigation(station);
                        }}
                      >
                        <Ionicons name="navigate" size={14} color={c.white} style={{ marginRight: 4 }} />
                        <Text style={styles.directionsBtnText}>Directions</Text>
                      </Pressable>

                      <Pressable
                        style={styles.chargeBtn}
                        onPress={() => router.push(`/station/${station.id}`)}
                      >
                        <Text style={styles.chargeBtnText}>Details</Text>
                      </Pressable>
                    </View>
                  </View>
                </Pressable>
              );
            })
          )}

          <View style={{ height: 110 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: c.surface,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingHorizontal: 20,
    backgroundColor: c.white,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.6,
  },
  viewTogglePill: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderRadius: r.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: c.line,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: r.pill,
  },
  toggleBtnActive: {
    backgroundColor: c.dark,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.text,
    marginLeft: 4,
  },
  toggleTextActive: {
    color: c.white,
  },
  gpsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: c.line,
  },
  gpsPulseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: c.green,
    marginRight: 10,
  },
  gpsLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: c.green,
    letterSpacing: 0.3,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  gpsAddress: {
    fontSize: 13,
    fontWeight: '700',
    color: c.text,
  },
  refreshGpsBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.line,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    paddingHorizontal: 14,
    height: 44,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: c.line,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
    paddingVertical: 0,
  },
  filterPillsRow: {
    gap: 8,
    paddingBottom: 12,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: r.pill,
  },
  pillActive: {
    backgroundColor: c.dark,
  },
  pillInactive: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.text,
  },
  pillTextActive: {
    color: c.white,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultsCount: {
    fontSize: 12,
    fontWeight: '700',
    color: c.muted,
  },
  radiusSelector: {
    flexDirection: 'row',
    gap: 4,
  },
  radiusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: r.pill,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
  },
  radiusPillActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  radiusText: {
    fontSize: 10,
    fontWeight: '700',
    color: c.muted,
  },
  radiusTextActive: {
    color: c.white,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: c.muted,
    fontWeight: '600',
    marginTop: 12,
  },
  emptyContainer: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: c.text,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    color: c.muted,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
  },
  widenRadiusBtn: {
    backgroundColor: c.dark,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: r.pill,
  },
  widenRadiusText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.white,
  },
  stationListCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 14,
  },
  stationTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  stationOperator: {
    fontSize: 10,
    fontWeight: '800',
    color: c.primary,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  stationName: {
    fontSize: 17,
    fontWeight: '800',
    color: c.text,
    letterSpacing: -0.3,
  },
  stationAddress: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },
  heartBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageWrapper: {
    width: '100%',
    height: 140,
    borderRadius: r.lg,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 10,
  },
  stationImg: {
    width: '100%',
    height: '100%',
  },
  distanceBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: r.pill,
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.white,
  },
  ratingBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: r.pill,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.text,
  },
  stationInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  connectorsTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  connectorTag: {
    backgroundColor: c.surface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: r.sm,
    borderWidth: 1,
    borderColor: c.line,
  },
  connectorTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: c.text,
  },
  hoursText: {
    fontSize: 11,
    color: c.muted,
    fontWeight: '600',
  },
  stationBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  specsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  miniSpec: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 5,
  },
  miniSpecText: {
    fontSize: 12,
    fontWeight: '700',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceNumber: {
    fontSize: 15,
    fontWeight: '900',
    color: c.text,
  },
  priceUnit: {
    fontSize: 10,
    color: c.muted,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 6,
  },
  directionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: r.pill,
  },
  directionsBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.white,
  },
  chargeBtn: {
    backgroundColor: c.dark,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: r.pill,
  },
  chargeBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.white,
  },

  // Map View
  mapViewContainer: {
    flex: 1,
    position: 'relative',
  },
  mapCanvas: {
    flex: 1,
    position: 'relative',
  },
  mapBackgroundImg: {
    width: '100%',
    height: '100%',
  },
  mapCanvasOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  userLocationMarker: {
    position: 'absolute',
    top: '46%',
    left: '48%',
    alignItems: 'center',
  },
  userPulseRing: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 99, 235, 0.25)',
    top: -8,
    left: -8,
  },
  userBlueDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2563EB',
    borderWidth: 3,
    borderColor: c.white,
  },
  userMarkerLabel: {
    backgroundColor: c.dark,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: r.pill,
    marginTop: 4,
  },
  userMarkerText: {
    fontSize: 8,
    fontWeight: '800',
    color: c.white,
  },
  stationMapMarker: {
    position: 'absolute',
    alignItems: 'center',
  },
  stationMarkerSelected: {
    transform: [{ scale: 1.15 }],
  },
  markerIconBox: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: c.white,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  markerPriceBadge: {
    backgroundColor: c.white,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: r.pill,
    marginTop: 2,
    borderWidth: 1,
    borderColor: c.line,
  },
  markerPriceText: {
    fontSize: 8,
    fontWeight: '800',
    color: c.text,
  },
  mapFloatingCard: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 100 : 85,
    left: 20,
    right: 20,
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: c.line,
  },
  floatingTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  floatingOperator: {
    fontSize: 10,
    fontWeight: '800',
    color: c.primary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  floatingName: {
    fontSize: 16,
    fontWeight: '800',
    color: c.text,
  },
  floatingAddress: {
    fontSize: 11,
    color: c.muted,
  },
  floatingHeartBtn: {
    padding: 4,
  },
  floatingMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: c.line,
  },
  floatingMetaText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.text,
  },
  floatingPriceText: {
    fontSize: 14,
    fontWeight: '900',
    color: c.primary,
  },
  floatingActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  floatingNavBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    height: 40,
    borderRadius: r.pill,
  },
  floatingNavBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.white,
  },
  floatingDetailsBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.dark,
    height: 40,
    borderRadius: r.pill,
  },
  floatingDetailsBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.white,
  },
});
