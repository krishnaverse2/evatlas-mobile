import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Platform,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  useStore,
  startActiveTrip,
  stopActiveTrip,
  switchVehicle,
  saveTrip,
  deleteSavedTrip,
  SavedTrip,
} from '../../src/store';
import { getRealUserLocation } from '../../src/realtimeStations';
import AnimatedPopup from '../../src/components/AnimatedPopup';
import {
  LocationPlace,
  TripPlanResult,
  POPULAR_DESTINATIONS,
  searchPlaces,
  calculateTripPlan,
  startGoogleMapsNavigation,
  navigateToStation,
} from '../../src/tripService';
import { c, r, shadows } from '../../src/theme';

export default function TripScreen() {
  const { soc, vehicle, vehicles, userAddress, locReal, loc, activeTrip, savedTrips, trips } = useStore();

  // 1. Source & Destination State
  const [origin, setOrigin] = useState<LocationPlace>({
    name: 'Pune',
    formattedAddress: 'Pune, Maharashtra, India',
    lat: 18.5204,
    lng: 73.8567,
  });
  const [destination, setDestination] = useState<LocationPlace>({
    name: '',
    formattedAddress: '',
    lat: 0,
    lng: 0,
  });

  // Inputs & Suggestions
  const [originInput, setOriginInput] = useState(userAddress ? userAddress.split(',')[0] : 'Pune');
  const [destInput, setDestInput] = useState('');
  const [activeSearchField, setActiveSearchField] = useState<'origin' | 'dest' | null>(null);
  const [suggestions, setSuggestions] = useState<LocationPlace[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [locatingUser, setLocatingUser] = useState(false);

  // Animated Popups & Modals State
  const [startPopupVisible, setStartPopupVisible] = useState(false);
  const [stopConfirmVisible, setStopConfirmVisible] = useState(false);
  const [stoppedPopupVisible, setStoppedPopupVisible] = useState(false);
  const [gpsErrorVisible, setGpsErrorVisible] = useState(false);
  const [saveTripPopupVisible, setSaveTripPopupVisible] = useState(false);
  const [vehicleModalVisible, setVehicleModalVisible] = useState(false);
  const [deleteTripTarget, setDeleteTripTarget] = useState<SavedTrip | null>(null);

  // Available battery % & Minimum Buffer
  const [availableSoc, setAvailableSoc] = useState(soc || 75);
  const [reserveBuffer, setReserveBuffer] = useState(15); // Desired arrival reserve buffer (10%, 15%, 20%)
  const [selectedRoute, setSelectedRoute] = useState<'express' | 'eco'>('express');

  // Trip calculation result
  const [planResult, setPlanResult] = useState<TripPlanResult>(() =>
    calculateTripPlan(
      { name: 'Pune', formattedAddress: 'Pune, Maharashtra', lat: 18.5204, lng: 73.8567 },
      { name: '', formattedAddress: '', lat: 0, lng: 0 },
      soc || 75,
      15,
      vehicle
    )
  );

  const debounceTimer = useRef<any>(null);

  // Recalculate trip whenever origin, destination, available battery, reserve buffer, or vehicle changes
  useEffect(() => {
    const res = calculateTripPlan(origin, destination, availableSoc, reserveBuffer, vehicle);
    setPlanResult(res);
  }, [origin, destination, availableSoc, reserveBuffer, vehicle]);

  const handleSaveTrip = () => {
    saveTrip({
      id: `trip_${Date.now()}`,
      origin: origin.name,
      destination: destination.name,
      distanceKm: planResult.distanceKm,
      driveMin: planResult.driveTimeMin,
      kwhUsed: planResult.kwhUsed,
      createdAt: 'Today',
    });
    setSaveTripPopupVisible(true);
  };

  const handleLoadSavedTrip = (saved: SavedTrip) => {
    setOrigin({
      name: saved.origin,
      formattedAddress: `${saved.origin}, Maharashtra`,
      lat: 18.5204,
      lng: 73.8567,
    });
    setOriginInput(saved.origin);
    setDestination({
      name: saved.destination,
      formattedAddress: `${saved.destination}, Maharashtra`,
      lat: 19.076,
      lng: 72.8777,
    });
    setDestInput(saved.destination);
  };

  // Handle location search typing
  const handleLocationTyping = (text: string, field: 'origin' | 'dest') => {
    if (field === 'origin') setOriginInput(text);
    else setDestInput(text);

    setActiveSearchField(field);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (!text.trim()) {
      setSuggestions(POPULAR_DESTINATIONS.slice(0, 5));
      return;
    }

    setLoadingSuggestions(true);
    debounceTimer.current = setTimeout(async () => {
      try {
        const results = await searchPlaces(text);
        setSuggestions(results);
      } catch (e) {
        setSuggestions(POPULAR_DESTINATIONS.slice(0, 5));
      } finally {
        setLoadingSuggestions(false);
      }
    }, 320);
  };

  // Select location from suggestion list
  const handleSelectLocation = (place: LocationPlace) => {
    if (activeSearchField === 'origin') {
      setOrigin(place);
      setOriginInput(place.name);
    } else if (activeSearchField === 'dest') {
      setDestination(place);
      setDestInput(place.name);
    }
    setActiveSearchField(null);
    setSuggestions([]);
  };

  // Swap Origin and Destination
  const handleSwap = () => {
    const prevOrigin = origin;
    const prevOriginInput = originInput;
    setOrigin(destination);
    setOriginInput(destInput);
    setDestination(prevOrigin);
    setDestInput(prevOriginInput);
    setActiveSearchField(null);
  };

  // Use current GPS location for Source
  const handleUseCurrentLocation = async () => {
    setLocatingUser(true);
    try {
      const locRes = await getRealUserLocation();
      const userPlace: LocationPlace = {
        name: 'Current Location',
        formattedAddress: locRes.address || 'My Live GPS Location',
        lat: locRes.coords.lat,
        lng: locRes.coords.lng,
        isCustom: true,
      };
      setOrigin(userPlace);
      setOriginInput(locRes.address.split(',')[0] || 'My Location');
      setActiveSearchField(null);
    } catch (e) {
      setGpsErrorVisible(true);
    } finally {
      setLocatingUser(false);
    }
  };

  // Start Trip action
  const handleStartTrip = () => {
    startActiveTrip({
      originName: origin.name,
      destName: destination.name,
      totalDistanceKm: planResult.distanceKm,
      startingSoc: availableSoc,
      arrivalSoc: planResult.arrivalSoc,
      isSufficient: !planResult.needsCharging,
      needsCharging: planResult.needsCharging,
      nextStopName: planResult.stops[0]?.stationName,
      chargeTimeMin: planResult.stops[0]?.chargeTimeMin,
    });
    setStartPopupVisible(true);
  };

  // Stop Trip action
  const handleStopTrip = () => {
    setStopConfirmVisible(true);
  };

  const confirmStopTrip = () => {
    setStopConfirmVisible(false);
    stopActiveTrip(false);
    setTimeout(() => {
      setStoppedPopupVisible(true);
    }, 250);
  };

  // Calculations
  const calculatedRange = Math.round((availableSoc / 100) * vehicle.rangeKm);
  const batteryRequired = planResult.consumedSoc;
  const isSufficient = !planResult.needsCharging;
  const batteryOptions = [25, 50, 75, 85, 100];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ========================================================
          1. FIRST: HEADING "MAKE MY TRIP"
          ======================================================== */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Make My Trip</Text>
          <Text style={styles.headerSub}>EV Smart Route & Battery Planner</Text>
        </View>

        <Pressable
          style={styles.vehicleBadge}
          onPress={() => setVehicleModalVisible(true)}
        >
          <Ionicons name="car-sport" size={14} color={c.primary} style={{ marginRight: 5 }} />
          <Text style={styles.vehicleBadgeText}>
            {vehicle.make} {vehicle.model}
          </Text>
          <Ionicons name="chevron-down" size={12} color={c.muted} style={{ marginLeft: 3 }} />
        </Pressable>
      </View>

      {/* ========================================================
          2. SECOND: STARTING FROM (SOURCE)
          ======================================================== */}
      <View style={[styles.card, shadows.card]}>
        <View style={styles.inputSection}>
          <View style={styles.labelRow}>
            <View style={[styles.dot, { backgroundColor: c.green }]} />
            <Text style={styles.inputLabel}>STARTING FROM</Text>
          </View>

          <View style={styles.inputRow}>
            <Ionicons name="location" size={18} color={c.green} style={styles.leadingIcon} />
            <TextInput
              style={styles.textInput}
              value={originInput}
              onChangeText={(t) => handleLocationTyping(t, 'origin')}
              onFocus={() => handleLocationTyping(originInput, 'origin')}
              placeholder="Enter starting city or landmark..."
              placeholderTextColor={c.muted}
            />
            {originInput.length > 0 && (
              <Pressable
                onPress={() => {
                  setOriginInput('');
                  setActiveSearchField('origin');
                  setSuggestions(POPULAR_DESTINATIONS);
                }}
                style={styles.iconBtn}
              >
                <Ionicons name="close-circle" size={18} color={c.muted} />
              </Pressable>
            )}

            {/* GPS Location Button */}
            <Pressable
              style={styles.gpsBtn}
              onPress={handleUseCurrentLocation}
              disabled={locatingUser}
            >
              {locatingUser ? (
                <ActivityIndicator size="small" color={c.primary} />
              ) : (
                <Ionicons name="locate" size={18} color={c.primary} />
              )}
            </Pressable>
          </View>
        </View>

        {/* Swap Origin & Destination */}
        <View style={styles.swapContainer}>
          <View style={styles.dividerLine} />
          <Pressable style={styles.swapCircle} onPress={handleSwap}>
            <Ionicons name="swap-vertical" size={18} color={c.primary} />
          </Pressable>
          <View style={styles.dividerLine} />
        </View>

        {/* ========================================================
            3. THIRD: DESTINATION
            ======================================================== */}
        <View style={styles.inputSection}>
          <View style={styles.labelRow}>
            <View style={[styles.dot, { backgroundColor: c.primary }]} />
            <Text style={styles.inputLabel}>DESTINATION</Text>
          </View>

          <View style={styles.inputRow}>
            <Ionicons name="navigate" size={18} color={c.primary} style={styles.leadingIcon} />
            <TextInput
              style={styles.textInput}
              value={destInput}
              onChangeText={(t) => handleLocationTyping(t, 'dest')}
              onFocus={() => handleLocationTyping(destInput, 'dest')}
              placeholder="Enter destination city, hub, or address..."
              placeholderTextColor={c.muted}
            />
            {destInput.length > 0 && (
              <Pressable
                onPress={() => {
                  setDestInput('');
                  setActiveSearchField('dest');
                  setSuggestions(POPULAR_DESTINATIONS);
                }}
                style={styles.iconBtn}
              >
                <Ionicons name="close-circle" size={18} color={c.muted} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Autocomplete Suggestion Dropdown */}
        {activeSearchField && (
          <View style={styles.suggestionsBox}>
            <View style={styles.suggestionsTopRow}>
              <Text style={styles.suggestionsTitle}>
                {loadingSuggestions ? 'Searching locations...' : 'Matching Places:'}
              </Text>
              <Pressable onPress={() => setActiveSearchField(null)}>
                <Ionicons name="close" size={18} color={c.muted} />
              </Pressable>
            </View>

            {loadingSuggestions && (
              <View style={{ paddingVertical: 10, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={c.primary} />
              </View>
            )}

            {suggestions.map((item, idx) => (
              <Pressable
                key={idx}
                style={styles.suggestionRow}
                onPress={() => handleSelectLocation(item)}
              >
                <View style={styles.suggestionIcon}>
                  <Ionicons name="location-outline" size={16} color={c.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.suggestionName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.suggestionAddress} numberOfLines={1}>
                    {item.formattedAddress}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color={c.muted} />
              </Pressable>
            ))}
          </View>
        )}

        {/* Popular Destination Quick Chips */}
        <View style={styles.quickChipsRow}>
          <Text style={styles.quickChipsLabel}>Quick:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {POPULAR_DESTINATIONS.slice(0, 6).map((city) => (
              <Pressable
                key={city.name}
                style={[
                  styles.chip,
                  destination.name === city.name && styles.chipActive,
                ]}
                onPress={() => {
                  setDestination(city);
                  setDestInput(city.name);
                  setActiveSearchField(null);
                }}
              >
                <Text
                  style={[
                    styles.chipText,
                    destination.name === city.name && styles.chipTextActive,
                  ]}
                >
                  {city.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* ========================================================
          4. FOURTH: START TRIP BUTTON (Right after destination)
          ======================================================== */}
      {activeTrip ? (
        /* If Trip is already Active -> Show Active Trip Cockpit Strip */
        <View style={[styles.activeCockpitCard, shadows.card]}>
          <View style={styles.activeCockpitTop}>
            <View style={styles.pulseRow}>
              <View style={styles.pulseDot} />
              <Text style={styles.pulseText}>NAVIGATION ACTIVE</Text>
            </View>

            <View
              style={[
                styles.activeBadge,
                activeTrip.isSufficient ? styles.badgeGreen : styles.badgeRed,
              ]}
            >
              <Text style={styles.activeBadgeText}>
                {activeTrip.isSufficient ? '🟢 Sufficient Battery' : '🔴 Charge Needed'}
              </Text>
            </View>
          </View>

          <Text style={styles.activeCockpitRoute}>
            {activeTrip.originName} ➔ {activeTrip.destName}
          </Text>

          {/* Real Route Metrics */}
          <View style={styles.activeStatsRow}>
            <View style={styles.activeStat}>
              <Text style={styles.statLabel}>Trip Distance</Text>
              <Text style={styles.statVal}>{activeTrip.totalDistanceKm} km</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.activeStat}>
              <Text style={styles.statLabel}>Vehicle Battery</Text>
              <Text style={[styles.statVal, { color: availableSoc > 20 ? c.green : c.primary }]}>
                {availableSoc}%
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.activeStat}>
              <Text style={styles.statLabel}>Est. Arrival</Text>
              <Text style={styles.statVal}>~{activeTrip.arrivalSoc}%</Text>
            </View>
          </View>

          {/* Navigation Action Buttons */}
          <View style={styles.activeButtonsRow}>
            <Pressable
              style={styles.activeNavBtn}
              onPress={() => startGoogleMapsNavigation(origin, destination, planResult.stops)}
            >
              <Ionicons name="navigate" size={16} color={c.white} style={{ marginRight: 6 }} />
              <Text style={styles.activeNavBtnText}>Open Google Maps</Text>
            </Pressable>

            <Pressable style={styles.activeStopBtn} onPress={handleStopTrip}>
              <Ionicons name="close-circle" size={16} color={c.white} style={{ marginRight: 6 }} />
              <Text style={styles.activeStopBtnText}>End Trip</Text>
            </Pressable>
          </View>
        </View>
      ) : destination.name && planResult.distanceKm > 0 ? (
        /* If Trip is NOT active -> Show Big Primary "Start Google Maps Nav" Button */
        <Pressable
          style={({ pressed }) => [
            styles.startTripPrimaryBtn,
            shadows.button,
            pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
          onPress={handleStartTrip}
        >
          <View style={styles.startTripIconBox}>
            <Ionicons name="navigate" size={24} color={c.white} />
          </View>
          <View style={{ flex: 1, paddingHorizontal: 12 }}>
            <Text style={styles.startTripBtnTitle}>Start Turn-by-Turn Nav</Text>
            <Text style={styles.startTripBtnSub}>
              {origin.name} ➔ {destination.name} ({planResult.distanceKm} km)
            </Text>
          </View>
          <View style={styles.startTripArrowBox}>
            <Ionicons name="arrow-forward" size={18} color={c.primary} />
          </View>
        </Pressable>
      ) : null}

      {/* ========================================================
          5. FIFTH: AVAILABLE BATTERY
          ======================================================== */}
      <View style={[styles.card, shadows.card]}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <View style={styles.cardIconBox}>
              <MaterialCommunityIcons
                name={availableSoc > 20 ? 'battery-charging-80' : 'battery-alert'}
                size={22}
                color={availableSoc > 20 ? c.green : c.primary}
              />
            </View>
            <View>
              <Text style={styles.cardTitle}>Available Battery</Text>
              <Text style={styles.cardSubtitle}>
                ~{calculatedRange} km driving range ({vehicle.rangeKm} km total pack)
              </Text>
            </View>
          </View>

          <View style={styles.socBadge}>
            <Text style={styles.socBadgeText}>{availableSoc}%</Text>
          </View>
        </View>

        {/* Battery Fill Bar */}
        <View style={styles.batteryTrack}>
          <View
            style={[
              styles.batteryFill,
              {
                width: `${availableSoc}%`,
                backgroundColor: availableSoc > 20 ? c.green : c.primary,
              },
            ]}
          />
        </View>

        {/* Battery Presets & Steppers */}
        <View style={styles.batteryControlsRow}>
          <Text style={styles.controlsLabel}>Set Charge Level:</Text>
          <View style={styles.presetPills}>
            {batteryOptions.map((pct) => (
              <Pressable
                key={pct}
                style={[
                  styles.pctPill,
                  availableSoc === pct && styles.pctPillActive,
                ]}
                onPress={() => setAvailableSoc(pct)}
              >
                <Text
                  style={[
                    styles.pctPillText,
                    availableSoc === pct && styles.pctPillTextActive,
                  ]}
                >
                  {pct}%
                </Text>
              </Pressable>
            ))}

            {/* Stepper - / + */}
            <Pressable
              style={styles.stepper}
              onPress={() => setAvailableSoc((prev) => Math.max(10, prev - 5))}
            >
              <Ionicons name="remove" size={14} color={c.text} />
            </Pressable>
            <Pressable
              style={styles.stepper}
              onPress={() => setAvailableSoc((prev) => Math.min(100, prev + 5))}
            >
              <Ionicons name="add" size={14} color={c.text} />
            </Pressable>
          </View>
        </View>

        {/* Minimum Desired Battery Buffer at Destination */}
        <View style={styles.bufferRow}>
          <Text style={styles.bufferLabel}>Min Desired Battery at Destination:</Text>
          <View style={styles.bufferPills}>
            {[10, 15, 20].map((buf) => (
              <Pressable
                key={buf}
                style={[
                  styles.bufPill,
                  reserveBuffer === buf && styles.bufPillActive,
                ]}
                onPress={() => setReserveBuffer(buf)}
              >
                <Text
                  style={[
                    styles.bufPillText,
                    reserveBuffer === buf && styles.bufPillTextActive,
                  ]}
                >
                  {buf}% reserve
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Sync with vehicle real charge */}
        {soc && soc !== availableSoc && (
          <Pressable
            style={styles.syncRow}
            onPress={() => setAvailableSoc(Math.round(soc))}
          >
            <Ionicons name="sync" size={13} color={c.primary} style={{ marginRight: 4 }} />
            <Text style={styles.syncText}>
              Sync with vehicle live battery ({Math.round(soc)}%)
            </Text>
          </Pressable>
        )}
      </View>

      {/* Route Planning & Calculations (Shown when destination is selected) */}
      {destination.name && planResult.distanceKm > 0 ? (
        <>
          {/* ========================================================
              6. SIXTH: HOW MANY BATTERY REQUIRED
              ======================================================== */}
      <View
        style={[
          styles.batteryRequiredCard,
          isSufficient ? styles.requiredSafeBorder : styles.requiredAlertBorder,
          shadows.card,
        ]}
      >
        <View style={styles.requiredHeader}>
          <View
            style={[
              styles.requiredIconCircle,
              isSufficient ? styles.circleSafe : styles.circleAlert,
            ]}
          >
            <Ionicons
              name={isSufficient ? 'checkmark-circle' : 'alert-circle'}
              size={24}
              color={c.white}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.requiredCardTitle}>How Much Battery is Required?</Text>
            <Text
              style={[
                styles.requiredVerdict,
                { color: isSufficient ? '#0B8A4F' : '#D92D20' },
              ]}
            >
              {isSufficient
                ? 'Battery is SUFFICIENT to reach destination!'
                : 'Battery is INSUFFICIENT — Charging stop required!'}
            </Text>
          </View>
        </View>

        {/* Side-by-side Required vs Available */}
        <View style={styles.requiredComparisonBox}>
          <View style={styles.reqCol}>
            <Text style={styles.reqColLabel}>Battery Required</Text>
            <Text style={[styles.reqColVal, { color: '#D92D20' }]}>
              {batteryRequired}%
            </Text>
            <Text style={styles.reqColSub}>~{planResult.kwhUsed} kWh</Text>
          </View>

          <View style={styles.reqDivider} />

          <View style={styles.reqCol}>
            <Text style={styles.reqColLabel}>Available Battery</Text>
            <Text style={[styles.reqColVal, { color: c.text }]}>
              {availableSoc}%
            </Text>
            <Text style={styles.reqColSub}>~{calculatedRange} km range</Text>
          </View>

          <View style={styles.reqDivider} />

          <View style={styles.reqCol}>
            <Text style={styles.reqColLabel}>Arrival Battery</Text>
            <Text
              style={[
                styles.reqColVal,
                { color: isSufficient ? '#0B8A4F' : '#D92D20' },
              ]}
            >
              {isSufficient ? `+${planResult.arrivalSoc}%` : `${planResult.arrivalSoc}%`}
            </Text>
            <Text style={styles.reqColSub}>
              {isSufficient ? 'Safe buffer' : 'Deficit'}
            </Text>
          </View>
        </View>

        {/* Detailed Explanation */}
        <Text style={styles.requiredExplanation}>
          {isSufficient
            ? `✅ This route requires approx. ${batteryRequired}% battery (${planResult.kwhUsed} kWh). Your current ${availableSoc}% battery is more than enough to reach ${destination.name} directly with ~${planResult.arrivalSoc}% reserve remaining.`
            : `⚠️ This route requires approx. ${batteryRequired}% battery (${planResult.kwhUsed} kWh), but you only have ${availableSoc}%. You will run out of charge before arrival (deficit: -${planResult.distanceKm - calculatedRange} km). 1 charging stop required.`}
        </Text>
      </View>

      {/* ========================================================
          7. SEVENTH: LOCATION AND ALL (Route Details, Nav & Stops)
          ======================================================== */}
      <View style={[styles.card, shadows.card]}>
        <View style={styles.locationHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationRouteTitle}>
              {origin.name} ➔ {destination.name}
            </Text>
            <Text style={styles.locationRouteSub}>
              {origin.formattedAddress} to {destination.formattedAddress}
            </Text>
          </View>

          <View style={styles.driveBadge}>
            <Ionicons name="time" size={13} color={c.white} style={{ marginRight: 4 }} />
            <Text style={styles.driveBadgeText}>
              {Math.floor(planResult.totalTripTimeMin / 60)}h{' '}
              {planResult.totalTripTimeMin % 60}m
            </Text>
          </View>
        </View>

        {/* Key Trip Metrics Grid */}
        <View style={styles.metricsGrid}>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Distance</Text>
            <Text style={styles.gridVal}>{planResult.distanceKm} km</Text>
          </View>
          <View style={styles.gridDivider} />
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Drive Time</Text>
            <Text style={styles.gridVal}>{planResult.driveTimeMin} min</Text>
          </View>
          <View style={styles.gridDivider} />
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Charge Time</Text>
            <Text style={styles.gridVal}>{planResult.totalChargeTimeMin} min</Text>
          </View>
          <View style={styles.gridDivider} />
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Est. Cost</Text>
            <Text style={[styles.gridVal, { color: c.primary }]}>
              {planResult.cost > 0 ? `₹${planResult.cost}` : '₹0'}
            </Text>
          </View>
        </View>

        {/* Navigation & Save Trip Buttons */}
        <View style={styles.tripActionsRow}>
          <Pressable
            style={({ pressed }) => [
              styles.googleMapsNavBtn,
              shadows.button,
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
            onPress={() => startGoogleMapsNavigation(origin, destination, planResult.stops)}
          >
            <View style={styles.navIconBox}>
              <Ionicons name="navigate" size={18} color={c.white} />
            </View>
            <View style={{ flex: 1, paddingHorizontal: 8 }}>
              <Text style={styles.navBtnTitle}>Google Maps Nav</Text>
              <Text style={styles.navBtnSub}>
                {isSufficient ? 'Direct turn-by-turn route' : `${planResult.stops.length} EV charging waypoint(s)`}
              </Text>
            </View>
            <Ionicons name="open-outline" size={16} color={c.white} />
          </Pressable>

          <Pressable
            style={[styles.saveTripBtn, shadows.card]}
            onPress={handleSaveTrip}
          >
            <Ionicons name="bookmark-outline" size={16} color={c.primary} style={{ marginRight: 6 }} />
            <Text style={styles.saveTripBtnText}>Save Trip</Text>
          </Pressable>
        </View>

        {/* Recommended EV Charging Stops along the Route */}
        {planResult.stops.length > 0 ? (
          <View style={styles.stopsBlock}>
            <Text style={styles.stopsHeading}>
              Recommended Charging Stops ({planResult.stops.length})
            </Text>

            {planResult.stops.map((stop, i) => (
              <View key={i} style={styles.stopCard}>
                <View style={styles.stopIconCircle}>
                  <MaterialCommunityIcons name="ev-station" size={20} color={c.white} />
                </View>

                <View style={{ flex: 1, paddingRight: 6 }}>
                  <Text style={styles.stopName}>{stop.stationName}</Text>
                  <Text style={styles.stopAddress} numberOfLines={1}>
                    {stop.address}
                  </Text>
                  <View style={styles.stopMetaRow}>
                    <Text style={styles.stopSocText}>
                      Arrive {stop.arriveSoc}% ➔ Charge to {stop.departSoc}%
                    </Text>
                    <Text style={styles.stopTimeText}>
                      ⏱ {stop.chargeTimeMin} min • {stop.kw} kW DC
                    </Text>
                  </View>
                </View>

                {/* Navigate to this stop */}
                <Pressable
                  style={styles.stopNavBtn}
                  onPress={() => navigateToStation(stop)}
                >
                  <Ionicons name="navigate-outline" size={16} color={c.primary} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.directNote}>
            <Ionicons name="checkmark-circle" size={18} color={c.green} style={{ marginRight: 6 }} />
            <Text style={styles.directNoteText}>
              Direct corridor: No intermediate charging stop required.
            </Text>
          </View>
        )}
      </View>

      {/* ========================================================
          ALTERNATIVE ROUTE SUGGESTIONS
          ======================================================== */}
      <View style={[styles.card, shadows.card]}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <View style={[styles.cardIconBox, { backgroundColor: 'rgba(21, 112, 239, 0.1)' }]}>
              <Ionicons name="git-branch" size={20} color="#1570EF" />
            </View>
            <View>
              <Text style={styles.cardTitle}>Alternative Route Suggestions</Text>
              <Text style={styles.cardSubtitle}>Compare corridors & EV charging coverage</Text>
            </View>
          </View>
        </View>

        <View style={styles.routesList}>
          {/* Route 1: Express Corridor */}
          <Pressable
            style={[
              styles.altRouteCard,
              selectedRoute === 'express' && styles.altRouteActive,
            ]}
            onPress={() => setSelectedRoute('express')}
          >
            <View style={styles.altRouteTop}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.altRouteName}>Corridor 1: Expressway (Fastest)</Text>
                  <View style={styles.fastestTag}>
                    <Text style={styles.fastestTagText}>FASTEST</Text>
                  </View>
                </View>
                <Text style={styles.altRouteDesc}>
                  Via Expressway • High-speed 120kW DC fast chargers every 35 km
                </Text>
              </View>
              <Ionicons
                name={selectedRoute === 'express' ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={selectedRoute === 'express' ? c.primary : c.muted}
              />
            </View>
            <View style={styles.altRouteMetaRow}>
              <Text style={styles.altRouteMeta}>
                📍 {planResult.distanceKm} km • ⏱ {planResult.driveTimeMin} min drive • ⚡ {planResult.kwhUsed} kWh
              </Text>
            </View>
          </Pressable>

          {/* Route 2: National Highway (Eco) */}
          <Pressable
            style={[
              styles.altRouteCard,
              selectedRoute === 'eco' && styles.altRouteActive,
            ]}
            onPress={() => setSelectedRoute('eco')}
          >
            <View style={styles.altRouteTop}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.altRouteName}>Corridor 2: Old National Highway (Eco)</Text>
                  <View style={[styles.fastestTag, { backgroundColor: '#ECFDF3' }]}>
                    <Text style={[styles.fastestTagText, { color: '#0B8A4F' }]}>ECO</Text>
                  </View>
                </View>
                <Text style={styles.altRouteDesc}>
                  Via NH-48 • Gentler grade, optimal regenerative braking recovery
                </Text>
              </View>
              <Ionicons
                name={selectedRoute === 'eco' ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={selectedRoute === 'eco' ? c.primary : c.muted}
              />
            </View>
            <View style={styles.altRouteMetaRow}>
              <Text style={styles.altRouteMeta}>
                📍 {Math.round(planResult.distanceKm * 1.07)} km • ⏱ {Math.round(planResult.driveTimeMin * 1.18)} min drive • ⚡ {Math.round(planResult.kwhUsed * 0.95 * 10) / 10} kWh
              </Text>
            </View>
          </Pressable>
        </View>
      </View>
    </>
  ) : (
    <View style={[styles.planPromptCard, shadows.card]}>
      <Ionicons name="navigate-circle-outline" size={32} color={c.primary} style={{ marginRight: 12 }} />
      <View style={{ flex: 1 }}>
        <Text style={styles.planPromptTitle}>Ready to Plan Your Route?</Text>
        <Text style={styles.planPromptSub}>
          Select a quick city chip above or enter your destination to calculate real driving range, battery consumption, and verified charging stops.
        </Text>
      </View>
    </View>
  )}

      {/* ========================================================
          PLANNED & SAVED TRIPS
          ======================================================== */}
      {savedTrips && savedTrips.length > 0 && (
        <View style={[styles.card, shadows.card]}>
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <View style={[styles.cardIconBox, { backgroundColor: 'rgba(250, 56, 62, 0.1)' }]}>
                <Ionicons name="bookmark" size={20} color={c.primary} />
              </View>
              <View>
                <Text style={styles.cardTitle}>Planned & Saved Trips ({savedTrips.length})</Text>
                <Text style={styles.cardSubtitle}>Quick reload route itineraries</Text>
              </View>
            </View>
          </View>

          {savedTrips.map((st) => (
            <View key={st.id} style={styles.savedTripRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.savedTripTitle}>
                  {st.origin} ➔ {st.destination}
                </Text>
                <Text style={styles.savedTripMeta}>
                  {st.distanceKm} km • ~{st.driveMin} min • {st.kwhUsed} kWh • Saved {st.createdAt}
                </Text>
              </View>

              <View style={styles.savedTripActions}>
                <Pressable
                  style={styles.loadTripBtn}
                  onPress={() => handleLoadSavedTrip(st)}
                >
                  <Text style={styles.loadTripBtnText}>Load</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteTripBtn}
                  onPress={() => setDeleteTripTarget(st)}
                >
                  <Ionicons name="trash-outline" size={15} color={c.muted} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* ========================================================
          PREVIOUS TRIP HISTORY
          ======================================================== */}
      {trips && trips.length > 0 && (
        <View style={[styles.card, shadows.card]}>
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <View style={[styles.cardIconBox, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                <Ionicons name="time" size={20} color={c.green} />
              </View>
              <View>
                <Text style={styles.cardTitle}>Previous Completed Trips</Text>
                <Text style={styles.cardSubtitle}>Past driving telemetry & battery efficiency</Text>
              </View>
            </View>
          </View>

          {trips.map((t) => (
            <View key={t.id} style={styles.historyTripRow}>
              <View style={styles.historyIconCircle}>
                <Ionicons name="checkmark-done" size={16} color={c.green} />
              </View>
              <View style={{ flex: 1, paddingHorizontal: 10 }}>
                <Text style={styles.historyTripTitle}>
                  {t.originName} ➔ {t.destName}
                </Text>
                <Text style={styles.historyTripMeta}>
                  {t.totalDistanceKm} km • Battery used: {t.startingSoc - t.currentSoc}% (Arrived at {t.currentSoc}%)
                </Text>
              </View>
              <Text style={styles.historyDate}>{t.startedAt.split(',')[0]}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Empty State when no saved trips or past trips yet */}
      {(!savedTrips || savedTrips.length === 0) && (!trips || trips.length === 0) && (
        <View style={[styles.card, shadows.card, { alignItems: 'center', paddingVertical: 28 }]}>
          <View style={[styles.cardIconBox, { backgroundColor: 'rgba(250, 56, 62, 0.08)', width: 54, height: 54, borderRadius: 27, marginBottom: 12 }]}>
            <Ionicons name="map-outline" size={26} color={c.primary} />
          </View>
          <Text style={{ fontSize: 16, fontWeight: '800', color: c.text, marginBottom: 6 }}>No Saved Trips Yet</Text>
          <Text style={{ fontSize: 13, color: c.muted, textAlign: 'center', paddingHorizontal: 24, lineHeight: 18 }}>
            Plan your route with the Trip Planner above. Your saved itineraries and completed trips will appear here automatically.
          </Text>
        </View>
      )}

      {/* ----------------- ANIMATED POPUPS (REACT NATIVE) ----------------- */}

      {/* 1. Trip Started Animated Popup */}
      <AnimatedPopup
        visible={startPopupVisible}
        onClose={() => setStartPopupVisible(false)}
        type={isSufficient ? 'success' : 'warning'}
        icon={isSufficient ? 'rocket' : 'warning'}
        title="Trip Started!"
        subtitle={`Active trip from ${origin.name} to ${destination.name} (${planResult.distanceKm} km) is now tracking.`}
        primaryBtn={{
          text: 'Google Maps Nav',
          icon: 'navigate',
          onPress: () => {
            setStartPopupVisible(false);
            startGoogleMapsNavigation(origin, destination, planResult.stops);
          },
        }}
        secondaryBtn={{
          text: 'Continue in App',
          onPress: () => setStartPopupVisible(false),
        }}
      >
        <View style={styles.popupStatusBadge}>
          <Ionicons
            name={isSufficient ? 'checkmark-circle' : 'alert-circle'}
            size={16}
            color={isSufficient ? '#0B8A4F' : '#B42318'}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.popupStatusText,
              { color: isSufficient ? '#0B8A4F' : '#B42318' },
            ]}
          >
            {isSufficient
              ? 'Battery is Sufficient (Direct Drive)'
              : 'Charging Stop Required Along Route'}
          </Text>
        </View>
      </AnimatedPopup>

      {/* 2. Stop Trip Confirmation Animated Popup */}
      <AnimatedPopup
        visible={stopConfirmVisible}
        onClose={() => setStopConfirmVisible(false)}
        type="danger"
        icon="stop-circle"
        title="End Active Trip?"
        subtitle={`Are you sure you want to stop the trip from ${activeTrip?.originName} to ${activeTrip?.destName}?`}
        primaryBtn={{
          text: 'Stop Trip',
          icon: 'stop',
          onPress: confirmStopTrip,
        }}
        secondaryBtn={{
          text: 'Keep Driving',
          onPress: () => setStopConfirmVisible(false),
        }}
      />

      {/* 3. Trip Ended Summary Animated Popup */}
      <AnimatedPopup
        visible={stoppedPopupVisible}
        onClose={() => setStoppedPopupVisible(false)}
        type="success"
        icon="checkmark-done-circle"
        title="Trip Completed!"
        subtitle="Your trip session has been recorded and safely logged in your history."
        primaryBtn={{
          text: 'Great',
          onPress: () => setStoppedPopupVisible(false),
        }}
      />

      {/* 4. GPS Error Animated Popup */}
      <AnimatedPopup
        visible={gpsErrorVisible}
        onClose={() => setGpsErrorVisible(false)}
        type="warning"
        icon="locate"
        title="Location Notice"
        subtitle="Could not retrieve your live GPS location. Please check location permissions."
        primaryBtn={{
          text: 'Understood',
          onPress: () => setGpsErrorVisible(false),
        }}
      />

      {/* 5. Trip Saved to Planner Animated Popup */}
      <AnimatedPopup
        visible={saveTripPopupVisible}
        onClose={() => setSaveTripPopupVisible(false)}
        type="success"
        icon="bookmark"
        title="Trip Saved to Planner! 🗺️"
        subtitle={`Your planned journey from ${origin.name} to ${destination.name} (${planResult.distanceKm} km) is saved in your itineraries.`}
        primaryBtn={{
          text: 'View Itinerary',
          onPress: () => setSaveTripPopupVisible(false),
        }}
      />

      {/* 6. Delete Saved Trip Animated Popup */}
      <AnimatedPopup
        visible={!!deleteTripTarget}
        onClose={() => setDeleteTripTarget(null)}
        type="warning"
        icon="trash"
        title="Remove Saved Trip?"
        subtitle={`Remove route "${deleteTripTarget?.origin} ➔ ${deleteTripTarget?.destination}" from your saved planner?`}
        primaryBtn={{
          text: 'Delete Trip',
          icon: 'trash',
          onPress: () => {
            if (deleteTripTarget) {
              deleteSavedTrip(deleteTripTarget.id);
              setDeleteTripTarget(null);
            }
          },
        }}
        secondaryBtn={{
          text: 'Keep Route',
          onPress: () => setDeleteTripTarget(null),
        }}
      />

      {/* 7. EV Vehicle Model Selection Modal */}
      <Modal visible={vehicleModalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconBox}>
                <Ionicons name="car-sport" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Select Connected EV</Text>
                <Text style={styles.modalSub}>Calibrate route consumption by vehicle model</Text>
              </View>
              <Pressable onPress={() => setVehicleModalVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.vehicleList}>
              {vehicles.map((v) => {
                const isSelected = v.id === vehicle.id;
                return (
                  <Pressable
                    key={v.id}
                    style={[
                      styles.vehicleOptionCard,
                      isSelected && styles.vehicleOptionActive,
                    ]}
                    onPress={() => {
                      switchVehicle(v.id);
                      setVehicleModalVisible(false);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={[styles.vehicleOptionName, isSelected && { color: c.primary }]}>
                          {v.make} {v.model}
                        </Text>
                        {isSelected && (
                          <View style={styles.activeVehicleTag}>
                            <Text style={styles.activeVehicleTagText}>ACTIVE</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.vehicleOptionSpecs}>
                        🔋 {v.batteryKwh} kWh pack • ⚡ {v.rangeKm} km WLTP range • {v.connectors.join(', ')}
                      </Text>
                      {v.regNumber && (
                        <Text style={styles.vehicleReg}>{v.regNumber}</Text>
                      )}
                    </View>
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'chevron-forward'}
                      size={20}
                      color={isSelected ? c.primary : c.muted}
                    />
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={styles.modalDoneBtn}
              onPress={() => setVehicleModalVisible(false)}
            >
              <Text style={styles.modalDoneBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <View style={{ height: 110 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  popupStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F4F7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: r.pill,
  },
  popupStatusText: {
    fontSize: 12,
    fontWeight: '800',
  },
  screen: {
    flex: 1,
    backgroundColor: c.surface,
  },
  contentContainer: {
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingHorizontal: 20,
  },

  // 1. Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.6,
    marginBottom: 2,
  },
  headerSub: {
    fontSize: 13,
    color: c.muted,
  },
  vehicleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: r.pill,
    borderWidth: 1,
    borderColor: c.line,
  },
  vehicleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.text,
  },

  // General Card
  card: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 16,
  },

  // 2 & 3. Inputs
  inputSection: {
    marginVertical: 4,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: 8,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: c.muted,
    letterSpacing: 0.5,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    borderWidth: 1,
    borderColor: c.line,
    paddingHorizontal: 12,
    height: 48,
  },
  leadingIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
    paddingVertical: 0,
  },
  iconBtn: {
    padding: 4,
  },
  gpsBtn: {
    padding: 6,
    marginLeft: 4,
    backgroundColor: c.primaryLight,
    borderRadius: r.sm,
  },
  swapContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: c.line,
  },
  swapCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 10,
  },

  // Suggestions
  suggestionsBox: {
    backgroundColor: c.surface,
    borderRadius: r.lg,
    borderWidth: 1,
    borderColor: c.line,
    padding: 10,
    marginTop: 8,
    marginBottom: 8,
  },
  suggestionsTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  suggestionsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: c.muted,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: r.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.03)',
  },
  suggestionIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  suggestionName: {
    fontSize: 13,
    fontWeight: '700',
    color: c.text,
  },
  suggestionAddress: {
    fontSize: 11,
    color: c.muted,
  },

  // Quick Chips
  quickChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  quickChipsLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: c.muted,
    marginRight: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: r.pill,
    backgroundColor: c.surface,
    marginRight: 8,
    borderWidth: 1,
    borderColor: c.line,
  },
  chipActive: {
    backgroundColor: c.dark,
    borderColor: c.dark,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: c.text,
  },
  chipTextActive: {
    color: c.white,
  },

  // 4. Start Trip Button
  startTripPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FA383E',
    borderRadius: r.xl,
    padding: 16,
    marginBottom: 16,
    elevation: 8,
    shadowColor: '#FA383E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  startTripIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  startTripBtnTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: c.white,
    letterSpacing: -0.2,
  },
  startTripBtnSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.88)',
    marginTop: 2,
  },
  startTripArrowBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Active Trip Cockpit Strip
  activeCockpitCard: {
    backgroundColor: '#1E2226',
    borderRadius: r.xl,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  activeCockpitTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  pulseRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#12B76A',
    marginRight: 6,
  },
  pulseText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  activeBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: r.pill,
  },
  badgeGreen: {
    backgroundColor: 'rgba(18, 183, 106, 0.25)',
  },
  badgeRed: {
    backgroundColor: 'rgba(250, 56, 62, 0.25)',
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  activeCockpitRoute: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 10,
  },
  activeProgressTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 12,
  },
  activeProgressFill: {
    height: '100%',
    backgroundColor: '#FA383E',
    borderRadius: 3,
  },
  activeStatsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: r.md,
    paddingVertical: 10,
    marginBottom: 12,
  },
  activeStat: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  statLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 2,
  },
  statVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  activeButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activeNavBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    height: 40,
    borderRadius: r.pill,
  },
  activeNavBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  activeStopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FA383E',
    height: 40,
    paddingHorizontal: 16,
    borderRadius: r.pill,
  },
  activeStopBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // 5. Available Battery Card
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: c.text,
  },
  cardSubtitle: {
    fontSize: 12,
    color: c.muted,
  },
  socBadge: {
    backgroundColor: c.dark,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: r.pill,
  },
  socBadgeText: {
    fontSize: 14,
    fontWeight: '900',
    color: c.white,
  },
  batteryTrack: {
    height: 10,
    backgroundColor: c.surface,
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 12,
  },
  batteryFill: {
    height: '100%',
    borderRadius: 5,
  },
  batteryControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  controlsLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: c.muted,
  },
  presetPills: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pctPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: r.pill,
    backgroundColor: c.surface,
    marginLeft: 5,
    borderWidth: 1,
    borderColor: c.line,
  },
  pctPillActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  pctPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.text,
  },
  pctPillTextActive: {
    color: c.white,
  },
  stepper: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  syncText: {
    fontSize: 12,
    fontWeight: '600',
    color: c.primary,
  },

  // 6. How Many Battery Required Card
  batteryRequiredCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1.5,
  },
  requiredSafeBorder: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  requiredAlertBorder: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  requiredHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  requiredIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  circleSafe: {
    backgroundColor: '#12B76A',
  },
  circleAlert: {
    backgroundColor: '#FA383E',
  },
  requiredCardTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.2,
  },
  requiredVerdict: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 1,
  },
  requiredComparisonBox: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: r.lg,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    marginBottom: 10,
  },
  reqCol: {
    flex: 1,
    alignItems: 'center',
  },
  reqDivider: {
    width: 1,
    backgroundColor: c.line,
  },
  reqColLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: c.muted,
    marginBottom: 2,
  },
  reqColVal: {
    fontSize: 16,
    fontWeight: '900',
  },
  reqColSub: {
    fontSize: 10,
    color: c.muted,
    marginTop: 1,
  },
  requiredExplanation: {
    fontSize: 12,
    color: '#344054',
    lineHeight: 18,
    fontWeight: '500',
  },

  // 7. Location & All
  locationHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  locationRouteTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.3,
  },
  locationRouteSub: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },
  driveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.dark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: r.pill,
  },
  driveBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.white,
  },
  metricsGrid: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    paddingVertical: 12,
    marginBottom: 14,
  },
  gridItem: {
    flex: 1,
    alignItems: 'center',
  },
  gridDivider: {
    width: 1,
    backgroundColor: c.line,
  },
  gridLabel: {
    fontSize: 11,
    color: c.muted,
    marginBottom: 2,
  },
  gridVal: {
    fontSize: 15,
    fontWeight: '800',
    color: c.text,
  },
  googleMapsNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    borderRadius: r.lg,
    padding: 14,
    marginBottom: 14,
  },
  navIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: c.white,
  },
  navBtnSub: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 1,
  },
  stopsBlock: {
    marginTop: 4,
  },
  stopsHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    marginBottom: 10,
  },
  stopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: c.line,
  },
  stopIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stopName: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  stopAddress: {
    fontSize: 11,
    color: c.muted,
    marginVertical: 1,
  },
  stopMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  stopSocText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.primary,
    marginRight: 8,
  },
  stopTimeText: {
    fontSize: 11,
    color: c.muted,
  },
  stopNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  directNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(18, 183, 106, 0.08)',
    padding: 10,
    borderRadius: r.md,
  },
  directNoteText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.green,
  },

  // Minimum Desired Battery Buffer
  bufferRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  bufferLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: c.muted,
    marginBottom: 6,
  },
  bufferPills: {
    flexDirection: 'row',
    gap: 8,
  },
  bufPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: r.pill,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  bufPillActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  bufPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.muted,
  },
  bufPillTextActive: {
    color: c.white,
  },

  // Navigation & Save Trip Action Row
  tripActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  saveTripBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.white,
    borderRadius: r.lg,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: c.primary,
  },
  saveTripBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: c.primary,
  },

  // Alternative Routes
  routesList: {
    gap: 10,
  },
  altRouteCard: {
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 12,
    borderWidth: 1.5,
    borderColor: c.line,
  },
  altRouteActive: {
    borderColor: c.primary,
    backgroundColor: '#FFF8F8',
  },
  altRouteTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  altRouteName: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
    marginRight: 6,
  },
  fastestTag: {
    backgroundColor: '#EFF8FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  fastestTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#175CD3',
  },
  altRouteDesc: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },
  altRouteMetaRow: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  altRouteMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: c.dark,
  },

  // Planned & Saved Trips
  savedTripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  savedTripTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  savedTripMeta: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },
  savedTripActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 8,
  },
  loadTripBtn: {
    backgroundColor: c.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: r.pill,
  },
  loadTripBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.white,
  },
  deleteTripBtn: {
    padding: 6,
    borderRadius: r.sm,
    backgroundColor: c.surface,
  },

  // Previous Trip History
  historyTripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  historyIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(18, 183, 106, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTripTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  historyTripMeta: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },
  historyDate: {
    fontSize: 11,
    fontWeight: '700',
    color: c.muted,
  },

  // Vehicle Switcher Modal Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: c.line,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(250, 56, 62, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: c.text,
  },
  modalSub: {
    fontSize: 11,
    color: c.muted,
  },
  vehicleList: {
    gap: 8,
    marginVertical: 10,
  },
  vehicleOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 12,
    borderWidth: 1.5,
    borderColor: c.line,
  },
  vehicleOptionActive: {
    borderColor: c.primary,
    backgroundColor: '#FFF8F8',
  },
  vehicleOptionName: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    marginRight: 6,
  },
  activeVehicleTag: {
    backgroundColor: c.primary,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  activeVehicleTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: c.white,
  },
  vehicleOptionSpecs: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },
  vehicleReg: {
    fontSize: 10,
    fontWeight: '700',
    color: c.dark,
    marginTop: 1,
  },
  modalDoneBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: r.pill,
    alignItems: 'center',
    backgroundColor: c.primary,
  },
  modalDoneBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: c.white,
  },
  planPromptCard: {
    backgroundColor: '#FFF8F8',
    borderWidth: 1.5,
    borderColor: '#FECACA',
    borderRadius: r.lg,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  planPromptTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    marginBottom: 4,
  },
  planPromptSub: {
    fontSize: 12,
    lineHeight: 18,
    color: c.muted,
  },
});
