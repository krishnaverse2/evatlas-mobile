import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  Pressable,
  Platform,
  Modal,
  TextInput,
  Switch,
  Linking,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  useStore,
  updateUserProfile,
  switchVehicle,
  addVehicle,
  deleteVehicle,
  Vehicle,
  addSavedLocation,
  deleteSavedLocation,
  SavedLocation,
  updateNotifSettings,
  addEmergencyContact,
  deleteEmergencyContact,
  EmergencyContact,
  setAuthUserId,
} from '../../src/store';
import { supabaseSignOut, isSupabaseConfigured, clearLocalUserSession } from '../../src/supabase';
import { STATIONS } from '../../src/data';
import AnimatedPopup from '../../src/components/AnimatedPopup';
import { c, r, shadows } from '../../src/theme';
import { RoundBtn } from '../../src/ui';

export default function ProfileScreen() {
  const {
    userProfile,
    vehicle,
    vehicles,
    favs,
    history,
    trips,
    soc,
    savedLocations,
    emergencyContacts,
    notifSettings,
  } = useStore();

  const savedStationsList = STATIONS.filter((s) => favs.includes(s.id));

  // Modal Visibility States
  const [editProfileVisible, setEditProfileVisible] = useState(false);
  const [vehiclesModalVisible, setVehiclesModalVisible] = useState(false);
  const [addVehicleVisible, setAddVehicleVisible] = useState(false);
  const [chargingHistoryVisible, setChargingHistoryVisible] = useState(false);
  const [tripHistoryVisible, setTripHistoryVisible] = useState(false);
  const [savedLocationsVisible, setSavedLocationsVisible] = useState(false);
  const [addLocationVisible, setAddLocationVisible] = useState(false);
  const [paymentsVisible, setPaymentsVisible] = useState(false);
  const [emergencyModalVisible, setEmergencyModalVisible] = useState(false);
  const [addContactVisible, setAddContactVisible] = useState(false);
  const [notifSettingsVisible, setNotifSettingsVisible] = useState(false);
  const [helpSupportVisible, setHelpSupportVisible] = useState(false);
  const [privacyPolicyVisible, setPrivacyPolicyVisible] = useState(false);
  const [termsVisible, setTermsVisible] = useState(false);

  // Animated Popups State
  const [logoutConfirmVisible, setLogoutConfirmVisible] = useState(false);
  const [loggedOutPopupVisible, setLoggedOutPopupVisible] = useState(false);
  const [deleteVehicleTarget, setDeleteVehicleTarget] = useState<Vehicle | null>(null);
  const [deleteLocTarget, setDeleteLocTarget] = useState<SavedLocation | null>(null);
  const [deleteContactTarget, setDeleteContactTarget] = useState<EmergencyContact | null>(null);
  const [successMsg, setSuccessMsg] = useState<{ title: string; subtitle: string } | null>(null);

  // Edit Profile Form State
  const [editName, setEditName] = useState(userProfile.name);
  const [editEmail, setEditEmail] = useState(userProfile.email);
  const [editPhone, setEditPhone] = useState(userProfile.phone);

  // Add Vehicle Form State
  const [newVehMake, setNewVehMake] = useState('Tata');
  const [newVehModel, setNewVehModel] = useState('Curvv EV');
  const [newVehYear, setNewVehYear] = useState('2024');
  const [newVehKwh, setNewVehKwh] = useState('55');
  const [newVehRange, setNewVehRange] = useState('502');
  const [newVehReg, setNewVehReg] = useState('MH 12 EV 9900');

  // Add Saved Location Form State
  const [newLocTitle, setNewLocTitle] = useState('');
  const [newLocAddress, setNewLocAddress] = useState('');
  const [newLocIcon, setNewLocIcon] = useState('home');

  // Add Contact Form State
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactRel, setNewContactRel] = useState('Family');

  // Save Profile Handler
  const handleSaveProfile = () => {
    updateUserProfile({
      name: editName.trim() || userProfile.name,
      email: editEmail.trim() || userProfile.email,
      phone: editPhone.trim() || userProfile.phone,
    });
    setEditProfileVisible(false);
    setSuccessMsg({
      title: 'Profile Updated! 👤',
      subtitle: 'Your name, email, and phone have been saved to your account.',
    });
  };

  // Add Vehicle Handler
  const handleAddVehicle = () => {
    if (!newVehModel.trim()) return;
    const v: Vehicle = {
      id: `v_${Date.now()}`,
      name: `${newVehMake} ${newVehModel}`,
      make: newVehMake,
      model: newVehModel,
      year: parseInt(newVehYear) || 2024,
      batteryKwh: parseFloat(newVehKwh) || 45,
      rangeKm: parseInt(newVehRange) || 350,
      connectors: ['CCS2', 'Type 2'],
      image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
      regNumber: newVehReg.trim() || undefined,
    };
    addVehicle(v);
    setAddVehicleVisible(false);
    setSuccessMsg({
      title: 'Vehicle Added! ⚡',
      subtitle: `${v.make} ${v.model} has been added to your garage and set as active.`,
    });
  };

  // Add Location Handler
  const handleAddLocation = () => {
    if (!newLocTitle.trim() || !newLocAddress.trim()) return;
    addSavedLocation({
      id: `loc_${Date.now()}`,
      title: newLocTitle.trim(),
      address: newLocAddress.trim(),
      icon: newLocIcon,
      lat: 18.5204,
      lng: 73.8567,
    });
    setNewLocTitle('');
    setNewLocAddress('');
    setAddLocationVisible(false);
    setSuccessMsg({
      title: 'Location Saved! 📍',
      subtitle: 'New favorite place saved for fast route planning and charging.',
    });
  };

  // Add Emergency Contact Handler
  const handleAddContact = () => {
    if (!newContactName.trim() || !newContactPhone.trim()) return;
    addEmergencyContact({
      id: `ec_${Date.now()}`,
      name: newContactName.trim(),
      phone: newContactPhone.trim(),
      relation: newContactRel,
    });
    setNewContactName('');
    setNewContactPhone('');
    setAddContactVisible(false);
    setSuccessMsg({
      title: 'Contact Saved! 🛡️',
      subtitle: 'ICE contact added to your instant roadside dispatch list.',
    });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* ========================================================
          TOP HEADER
          ======================================================== */}
      <View style={styles.topNav}>
        <View>
          <Text style={styles.headerTitle}>Driver Profile</Text>
          <Text style={styles.headerSub}>EV Atlas Account & Mobility Hub</Text>
        </View>
        <RoundBtn
          icon="settings-outline"
          onPress={() => setNotifSettingsVisible(true)}
          size={42}
          bgColor={c.surface}
        />
      </View>

      {/* ========================================================
          1 & 2 & 3. USER PROFILE PHOTO, NAME, EMAIL & EDIT PROFILE
          ======================================================== */}
      <View style={[styles.profileCard, shadows.card]}>
        <View style={styles.initialAvatarCircle}>
          <Text style={styles.initialAvatarText}>
            {(userProfile.name?.trim() || userProfile.email?.trim() || 'EV').charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.profileTextCol}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={styles.userName}>{userProfile.name}</Text>
            <Pressable
              style={styles.editPill}
              onPress={() => {
                setEditName(userProfile.name);
                setEditEmail(userProfile.email);
                setEditPhone(userProfile.phone);
                setEditProfileVisible(true);
              }}
            >
              <Ionicons name="pencil" size={12} color={c.primary} style={{ marginRight: 3 }} />
              <Text style={styles.editPillText}>Edit</Text>
            </Pressable>
          </View>

          <Text style={styles.userEmail}>{userProfile.email}</Text>
          <Text style={styles.userPhone}>{userProfile.phone}</Text>

          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark-circle" size={13} color={c.green} style={{ marginRight: 4 }} />
            <Text style={styles.verifiedText}>Verified EV Mobility Driver</Text>
          </View>

          {isSupabaseConfigured() && (
            <View style={[styles.verifiedBadge, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', marginTop: 4 }]}>
              <Ionicons name="cloud-done" size={13} color="#059669" style={{ marginRight: 4 }} />
              <Text style={[styles.verifiedText, { color: '#059669' }]}>Supabase Synced</Text>
            </View>
          )}
        </View>
      </View>

      {/* ========================================================
          4. MY VEHICLES (CONNECTED FLEET)
          ======================================================== */}
      <View style={[styles.vehicleCard, shadows.card]}>
        <View style={styles.vehicleHeader}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.vehicleLabel}>ACTIVE EV VEHICLE</Text>
              <View style={styles.activePill}>
                <Text style={styles.activePillText}>CONNECTED</Text>
              </View>
            </View>
            <Text style={styles.vehicleName}>
              {vehicle.make} {vehicle.model} ({vehicle.year})
            </Text>
            {vehicle.regNumber && <Text style={styles.vehicleReg}>{vehicle.regNumber}</Text>}
          </View>
          <View style={styles.batteryPill}>
            <Ionicons name="flash" size={14} color={c.green} style={{ marginRight: 4 }} />
            <Text style={styles.batteryPillText}>{Math.round(soc)}% SOC</Text>
          </View>
        </View>

        {/* Vehicle Specs Grid */}
        <View style={styles.vehicleSpecsRow}>
          <View style={styles.vehicleSpecItem}>
            <Text style={styles.specTitle}>Battery Pack</Text>
            <Text style={styles.specVal}>{vehicle.batteryKwh} kWh</Text>
          </View>
          <View style={styles.specDivider} />
          <View style={styles.vehicleSpecItem}>
            <Text style={styles.specTitle}>Max Range</Text>
            <Text style={styles.specVal}>{vehicle.rangeKm} km</Text>
          </View>
          <View style={styles.specDivider} />
          <View style={styles.vehicleSpecItem}>
            <Text style={styles.specTitle}>Plugs</Text>
            <Text style={styles.specVal}>{vehicle.connectors.join(', ')}</Text>
          </View>
        </View>

        {/* Manage Garage Button */}
        <Pressable
          style={styles.manageVehiclesBtn}
          onPress={() => setVehiclesModalVisible(true)}
        >
          <Ionicons name="car-sport" size={16} color={c.primary} style={{ marginRight: 6 }} />
          <Text style={styles.manageVehiclesText}>
            Manage My Vehicles ({vehicles.length} in Garage)
          </Text>
          <Ionicons name="chevron-forward" size={14} color={c.primary} />
        </Pressable>
      </View>

      {/* ========================================================
          QUICK METRICS BAR: CHARGING & TRIP HISTORY SHORTCUTS
          ======================================================== */}
      <View style={styles.quickMetricsRow}>
        {/* 5. Charging History Card */}
        <Pressable
          style={[styles.quickMetricCard, shadows.card]}
          onPress={() => setChargingHistoryVisible(true)}
        >
          <View style={[styles.metricIconCircle, { backgroundColor: 'rgba(18, 183, 106, 0.12)' }]}>
            <MaterialCommunityIcons name="ev-station" size={20} color={c.green} />
          </View>
          <Text style={styles.metricCardVal}>{history.length} Sessions</Text>
          <Text style={styles.metricCardLabel}>Charging History</Text>
        </Pressable>

        {/* 6. Trip History Card */}
        <Pressable
          style={[styles.quickMetricCard, shadows.card]}
          onPress={() => setTripHistoryVisible(true)}
        >
          <View style={[styles.metricIconCircle, { backgroundColor: 'rgba(250, 56, 62, 0.12)' }]}>
            <Ionicons name="map" size={18} color={c.primary} />
          </View>
          <Text style={styles.metricCardVal}>{trips.length} Completed</Text>
          <Text style={styles.metricCardLabel}>Trip History</Text>
        </Pressable>
      </View>

      {/* ========================================================
          7. FAVOURITE CHARGING STATIONS
          ======================================================== */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Favourite Stations ({savedStationsList.length})</Text>
        <Pressable onPress={() => router.push('/explore')}>
          <Text style={styles.sectionLink}>Find More</Text>
        </Pressable>
      </View>

      {savedStationsList.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="heart-outline" size={32} color={c.muted} style={{ marginBottom: 6 }} />
          <Text style={styles.emptyText}>No favourite hubs saved yet. Tap the heart icon on any station!</Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
          {savedStationsList.map((st) => (
            <Pressable
              key={st.id}
              style={[styles.savedStationCard, shadows.card]}
              onPress={() => router.push(`/station/${st.id}`)}
            >
              <Image source={{ uri: st.image }} style={styles.savedStationImage} resizeMode="cover" />
              <View style={styles.savedStationContent}>
                <Text style={styles.savedStationName} numberOfLines={1}>
                  {st.name}
                </Text>
                <Text style={styles.savedStationAddress} numberOfLines={1}>
                  {st.address}
                </Text>
                <View style={styles.savedStationMeta}>
                  <Text style={styles.savedStationPrice}>₹{st.price}/kWh</Text>
                  <View style={styles.savedRating}>
                    <Ionicons name="star" size={11} color="#D97706" style={{ marginRight: 2 }} />
                    <Text style={styles.savedRatingText}>{st.rating}</Text>
                  </View>
                </View>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* ========================================================
          CORE SERVICES & SETTINGS MENU
          ======================================================== */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Account & Services</Text>
      </View>

      <View style={[styles.menuCard, shadows.card]}>
        {/* 8. Saved Locations */}
        <Pressable
          style={styles.menuRow}
          onPress={() => setSavedLocationsVisible(true)}
        >
          <View style={styles.menuIconBox}>
            <Ionicons name="location-outline" size={20} color={c.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuLabel}>Saved Locations</Text>
            <Text style={styles.menuSubLabel}>Home, Office & Favorite Destinations ({savedLocations.length})</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>

        <View style={styles.menuDivider} />

        {/* 9. Payment Methods */}
        <Pressable
          style={styles.menuRow}
          onPress={() => setPaymentsVisible(true)}
        >
          <View style={styles.menuIconBox}>
            <Ionicons name="card-outline" size={20} color={c.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuLabel}>Payment Methods & RFID Tags</Text>
            <Text style={styles.menuSubLabel}>EV Wallet (₹1,450), UPI AutoPay & Charging RFID</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>

        <View style={styles.menuDivider} />

        {/* 10. Emergency Contacts */}
        <Pressable
          style={styles.menuRow}
          onPress={() => setEmergencyModalVisible(true)}
        >
          <View style={styles.menuIconBox}>
            <Ionicons name="shield-checkmark-outline" size={20} color={c.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuLabel, { color: c.primary, fontWeight: '800' }]}>
              Emergency Contacts (ICE)
            </Text>
            <Text style={styles.menuSubLabel}>Immediate distress notification network ({emergencyContacts.length})</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>

        <View style={styles.menuDivider} />

        {/* 11. Notification Settings */}
        <Pressable
          style={styles.menuRow}
          onPress={() => setNotifSettingsVisible(true)}
        >
          <View style={styles.menuIconBox}>
            <Ionicons name="notifications-outline" size={20} color={c.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuLabel}>Notification Settings</Text>
            <Text style={styles.menuSubLabel}>Charging alerts, low battery & SOS radar</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>

        <View style={styles.menuDivider} />

        {/* 12. Help and Support */}
        <Pressable
          style={styles.menuRow}
          onPress={() => setHelpSupportVisible(true)}
        >
          <View style={styles.menuIconBox}>
            <Ionicons name="help-buoy-outline" size={20} color={c.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuLabel}>Help & Support</Text>
            <Text style={styles.menuSubLabel}>24/7 Roadside hotline, FAQs & Customer Support</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>
      </View>

      {/* ========================================================
          LEGAL & LOGOUT
          ======================================================== */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Legal & Account</Text>
      </View>

      <View style={[styles.menuCard, shadows.card]}>
        {/* 13. Privacy Policy */}
        <Pressable
          style={styles.menuRow}
          onPress={() => setPrivacyPolicyVisible(true)}
        >
          <Ionicons name="lock-closed-outline" size={19} color={c.muted} style={{ marginRight: 12 }} />
          <Text style={styles.legalLabel}>Privacy Policy</Text>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>

        <View style={styles.menuDivider} />

        {/* 14. Terms and Conditions */}
        <Pressable
          style={styles.menuRow}
          onPress={() => setTermsVisible(true)}
        >
          <Ionicons name="document-text-outline" size={19} color={c.muted} style={{ marginRight: 12 }} />
          <Text style={styles.legalLabel}>Terms & Conditions</Text>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>

        <View style={styles.menuDivider} />

        {/* Switch / Sign In Account */}
        <Pressable
          style={styles.menuRow}
          onPress={() => router.push('/signup')}
        >
          <Ionicons name="person-add-outline" size={19} color={c.primary} style={{ marginRight: 12 }} />
          <Text style={[styles.legalLabel, { color: c.primary, fontWeight: '700' }]}>Sign In / Switch Account</Text>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>

        <View style={styles.menuDivider} />

        {/* 15. Logout Button */}
        <Pressable
          style={styles.menuRow}
          onPress={() => setLogoutConfirmVisible(true)}
        >
          <Ionicons name="log-out-outline" size={20} color="#D92D20" style={{ marginRight: 12 }} />
          <Text style={[styles.legalLabel, { color: '#D92D20', fontWeight: '800' }]}>Log Out</Text>
          <Ionicons name="chevron-forward" size={16} color={c.muted} />
        </Pressable>
      </View>

      <View style={{ height: 110 }} />

      {/* ========================================================
          MODALS & INTERACTIVE SHEETS
          ======================================================== */}

      {/* 1. EDIT PROFILE MODAL */}
      <Modal visible={editProfileVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="person" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Edit Profile</Text>
                <Text style={styles.modalSub}>Update driver name, email and phone</Text>
              </View>
              <Pressable onPress={() => setEditProfileVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>FULL NAME</Text>
              <TextInput
                style={styles.textInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter your name"
                placeholderTextColor={c.muted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
              <TextInput
                style={styles.textInput}
                value={editEmail}
                onChangeText={setEditEmail}
                placeholder="Enter your email"
                placeholderTextColor={c.muted}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>MOBILE NUMBER</Text>
              <TextInput
                style={styles.textInput}
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="+91 98234 56789"
                placeholderTextColor={c.muted}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.modalButtonsRow}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setEditProfileVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.modalSaveBtn}
                onPress={handleSaveProfile}
              >
                <Text style={styles.modalSaveText}>Save Changes</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 2. MANAGE VEHICLES MODAL */}
      <Modal visible={vehiclesModalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="car-sport" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>My Vehicles Garage</Text>
                <Text style={styles.modalSub}>Select or manage connected EV vehicles</Text>
              </View>
              <Pressable onPress={() => setVehiclesModalVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {vehicles.map((v) => {
                const isSelected = v.id === vehicle.id;
                return (
                  <View
                    key={v.id}
                    style={[
                      styles.vehicleListItem,
                      isSelected && styles.vehicleListItemActive,
                    ]}
                  >
                    <Pressable
                      style={{ flex: 1 }}
                      onPress={() => switchVehicle(v.id)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={[styles.vehicleListName, isSelected && { color: c.primary }]}>
                          {v.make} {v.model} ({v.year})
                        </Text>
                        {isSelected && (
                          <View style={styles.activeTag}>
                            <Text style={styles.activeTagText}>ACTIVE</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.vehicleListSpecs}>
                        🔋 {v.batteryKwh} kWh • ⚡ {v.rangeKm} km • {v.connectors.join(', ')}
                      </Text>
                      {v.regNumber && <Text style={styles.vehicleListReg}>{v.regNumber}</Text>}
                    </Pressable>

                    <View style={styles.vehActions}>
                      <Pressable
                        style={styles.vehSelectBtn}
                        onPress={() => switchVehicle(v.id)}
                      >
                        <Ionicons
                          name={isSelected ? 'checkmark-circle' : 'radio-button-off'}
                          size={20}
                          color={isSelected ? c.primary : c.muted}
                        />
                      </Pressable>
                      {vehicles.length > 1 && (
                        <Pressable
                          style={styles.vehDeleteBtn}
                          onPress={() => setDeleteVehicleTarget(v)}
                        >
                          <Ionicons name="trash-outline" size={16} color={c.muted} />
                        </Pressable>
                      )}
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Pressable
                style={styles.addVehPrimaryBtn}
                onPress={() => {
                  setVehiclesModalVisible(false);
                  setTimeout(() => setAddVehicleVisible(true), 250);
                }}
              >
                <Ionicons name="add" size={18} color={c.white} style={{ marginRight: 4 }} />
                <Text style={styles.addVehPrimaryText}>Add New Vehicle</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 3. ADD VEHICLE MODAL */}
      <Modal visible={addVehicleVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="add-circle" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Add EV Vehicle</Text>
                <Text style={styles.modalSub}>Enter battery capacity & WLTP range</Text>
              </View>
              <Pressable onPress={() => setAddVehicleVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>MAKE / BRAND</Text>
              <TextInput
                style={styles.textInput}
                value={newVehMake}
                onChangeText={setNewVehMake}
                placeholder="Tata, MG, Mahindra, Hyundai..."
                placeholderTextColor={c.muted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>MODEL</Text>
              <TextInput
                style={styles.textInput}
                value={newVehModel}
                onChangeText={setNewVehModel}
                placeholder="e.g. Curvv EV / Nexon EV Max"
                placeholderTextColor={c.muted}
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>BATTERY (kWh)</Text>
                <TextInput
                  style={styles.textInput}
                  value={newVehKwh}
                  onChangeText={setNewVehKwh}
                  placeholder="55"
                  placeholderTextColor={c.muted}
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>RANGE (km)</Text>
                <TextInput
                  style={styles.textInput}
                  value={newVehRange}
                  onChangeText={setNewVehRange}
                  placeholder="502"
                  placeholderTextColor={c.muted}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>REGISTRATION NUMBER</Text>
              <TextInput
                style={styles.textInput}
                value={newVehReg}
                onChangeText={setNewVehReg}
                placeholder="MH 12 EV 9900"
                placeholderTextColor={c.muted}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.modalButtonsRow}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setAddVehicleVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.modalSaveBtn}
                onPress={handleAddVehicle}
              >
                <Text style={styles.modalSaveText}>Save Vehicle</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 4. CHARGING HISTORY MODAL */}
      <Modal visible={chargingHistoryVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={[styles.modalIconCircle, { backgroundColor: 'rgba(18, 183, 106, 0.12)' }]}>
                <MaterialCommunityIcons name="ev-station" size={20} color={c.green} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Charging Session History</Text>
                <Text style={styles.modalSub}>Past energy delivered & fast charging telemetry</Text>
              </View>
              <Pressable onPress={() => setChargingHistoryVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
              {history.map((sess) => (
                <View key={sess.id} style={styles.historyCardItem}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyStationTitle}>
                      {sess.stationId === 's1' ? 'Tata Power Superfast DC' : 'Jio-bp Pulse Expressway Hub'}
                    </Text>
                    <Text style={styles.historyCost}>₹{sess.cost.toFixed(1)}</Text>
                  </View>
                  <Text style={styles.historyTime}>{sess.at}</Text>
                  <View style={styles.historyMetricsRow}>
                    <Text style={styles.historyBadge}>⚡ {sess.kwh.toFixed(1)} kWh delivered</Text>
                    <Text style={styles.historyBadge}>⏱ {sess.minutes} min</Text>
                    <Text style={styles.historyBadge}>🔌 {sess.kw} kW DC</Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            <Pressable
              style={styles.modalDoneBtn}
              onPress={() => setChargingHistoryVisible(false)}
            >
              <Text style={styles.modalDoneBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 5. TRIP HISTORY MODAL */}
      <Modal visible={tripHistoryVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="map" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Trip History</Text>
                <Text style={styles.modalSub}>Completed route journeys & consumption</Text>
              </View>
              <Pressable onPress={() => setTripHistoryVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
              {trips.map((t) => (
                <View key={t.id} style={styles.historyCardItem}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyStationTitle}>
                      {t.originName} ➔ {t.destName}
                    </Text>
                    <View style={styles.completedPill}>
                      <Text style={styles.completedPillText}>COMPLETED</Text>
                    </View>
                  </View>
                  <Text style={styles.historyTime}>{t.startedAt}</Text>
                  <View style={styles.historyMetricsRow}>
                    <Text style={styles.historyBadge}>📍 {t.totalDistanceKm} km</Text>
                    <Text style={styles.historyBadge}>🔋 Used {t.startingSoc - t.currentSoc}% SOC</Text>
                    <Text style={styles.historyBadge}>🎯 Arrived {t.currentSoc}%</Text>
                  </View>
                </View>
              ))}
            </ScrollView>

            <Pressable
              style={styles.modalDoneBtn}
              onPress={() => setTripHistoryVisible(false)}
            >
              <Text style={styles.modalDoneBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 6. SAVED LOCATIONS MODAL */}
      <Modal visible={savedLocationsVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="location" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Saved Locations</Text>
                <Text style={styles.modalSub}>Favorite destinations for fast navigation</Text>
              </View>
              <Pressable onPress={() => setSavedLocationsVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {savedLocations.map((loc) => (
                <View key={loc.id} style={styles.locationListItem}>
                  <View style={styles.locIconBox}>
                    <Ionicons name={(loc.icon as any) || 'location'} size={18} color={c.primary} />
                  </View>
                  <View style={{ flex: 1, paddingHorizontal: 10 }}>
                    <Text style={styles.locTitle}>{loc.title}</Text>
                    <Text style={styles.locAddress} numberOfLines={1}>{loc.address}</Text>
                  </View>
                  <Pressable
                    style={styles.locDeleteBtn}
                    onPress={() => setDeleteLocTarget(loc)}
                  >
                    <Ionicons name="trash-outline" size={16} color={c.muted} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>

            <Pressable
              style={styles.addVehPrimaryBtn}
              onPress={() => {
                setSavedLocationsVisible(false);
                setTimeout(() => setAddLocationVisible(true), 250);
              }}
            >
              <Ionicons name="add" size={18} color={c.white} style={{ marginRight: 4 }} />
              <Text style={styles.addVehPrimaryText}>Add New Location</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 7. ADD SAVED LOCATION MODAL */}
      <Modal visible={addLocationVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="location" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Add Saved Location</Text>
                <Text style={styles.modalSub}>Save custom hub, home, or frequent work stop</Text>
              </View>
              <Pressable onPress={() => setAddLocationVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>LABEL NAME</Text>
              <TextInput
                style={styles.textInput}
                value={newLocTitle}
                onChangeText={setNewLocTitle}
                placeholder="e.g. Home Residence / Tech Park Hub"
                placeholderTextColor={c.muted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>FULL ADDRESS</Text>
              <TextInput
                style={styles.textInput}
                value={newLocAddress}
                onChangeText={setNewLocAddress}
                placeholder="Enter street, landmark, city"
                placeholderTextColor={c.muted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>ICON</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['home', 'briefcase', 'leaf', 'star'].map((ic) => (
                  <Pressable
                    key={ic}
                    style={[
                      styles.iconSelectBox,
                      newLocIcon === ic && styles.iconSelectBoxActive,
                    ]}
                    onPress={() => setNewLocIcon(ic)}
                  >
                    <Ionicons
                      name={ic as any}
                      size={18}
                      color={newLocIcon === ic ? c.primary : c.muted}
                    />
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalButtonsRow}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setAddLocationVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.modalSaveBtn}
                onPress={handleAddLocation}
              >
                <Text style={styles.modalSaveText}>Save Location</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 8. PAYMENT METHODS MODAL */}
      <Modal visible={paymentsVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="wallet" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Payment & RFID Cards</Text>
                <Text style={styles.modalSub}>Manage charging wallet & roaming passes</Text>
              </View>
              <Pressable onPress={() => setPaymentsVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            {/* Wallet Balance Banner */}
            <View style={styles.walletCard}>
              <View>
                <Text style={styles.walletLabel}>EV ATLAS ROAMING WALLET</Text>
                <Text style={styles.walletAmount}>₹1,450.00</Text>
                <Text style={styles.walletSub}>Auto-recharge enabled (UPI AutoPay Active)</Text>
              </View>
              <Pressable style={styles.topUpBtn}>
                <Text style={styles.topUpBtnText}>+ Top Up</Text>
              </Pressable>
            </View>

            {/* Registered RFID Cards */}
            <Text style={[styles.inputLabel, { marginTop: 14, marginBottom: 8 }]}>CONNECTED RFID TAGS</Text>
            <View style={styles.rfidCardRow}>
              <Ionicons name="radio" size={18} color={c.primary} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.rfidTitle}>Tata Power EZ Charge RFID</Text>
                <Text style={styles.rfidNumber}>TAG: •••• •••• 9821</Text>
              </View>
              <View style={styles.linkedTag}>
                <Text style={styles.linkedTagText}>LINKED</Text>
              </View>
            </View>

            <View style={styles.rfidCardRow}>
              <Ionicons name="radio" size={18} color="#0B8A4F" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.rfidTitle}>Jio-bp Pulse Roaming Tag</Text>
                <Text style={styles.rfidNumber}>TAG: •••• •••• 4420</Text>
              </View>
              <View style={styles.linkedTag}>
                <Text style={styles.linkedTagText}>LINKED</Text>
              </View>
            </View>

            <Pressable
              style={styles.modalDoneBtn}
              onPress={() => setPaymentsVisible(false)}
            >
              <Text style={styles.modalDoneBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 9. EMERGENCY CONTACTS (ICE) MODAL */}
      <Modal visible={emergencyModalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="shield-checkmark" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Emergency Contacts (ICE)</Text>
                <Text style={styles.modalSub}>Dispatched in SOS battery or crash alert</Text>
              </View>
              <Pressable onPress={() => setEmergencyModalVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
              {emergencyContacts.map((ct) => (
                <View key={ct.id} style={styles.locationListItem}>
                  <View style={styles.locIconBox}>
                    <Ionicons name="person" size={18} color={c.primary} />
                  </View>
                  <View style={{ flex: 1, paddingHorizontal: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={styles.locTitle}>{ct.name}</Text>
                      <View style={styles.relBadge}>
                        <Text style={styles.relBadgeText}>{ct.relation}</Text>
                      </View>
                    </View>
                    <Text style={styles.locAddress}>{ct.phone}</Text>
                  </View>
                  <Pressable
                    style={styles.callSmallBtn}
                    onPress={() => Linking.openURL(`tel:${ct.phone}`)}
                  >
                    <Ionicons name="call" size={14} color={c.white} />
                  </Pressable>
                  <Pressable
                    style={styles.locDeleteBtn}
                    onPress={() => setDeleteContactTarget(ct)}
                  >
                    <Ionicons name="trash-outline" size={15} color={c.muted} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>

            <Pressable
              style={styles.addVehPrimaryBtn}
              onPress={() => {
                setEmergencyModalVisible(false);
                setTimeout(() => setAddContactVisible(true), 250);
              }}
            >
              <Ionicons name="add" size={18} color={c.white} style={{ marginRight: 4 }} />
              <Text style={styles.addVehPrimaryText}>Add New Emergency Contact</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 10. ADD EMERGENCY CONTACT MODAL */}
      <Modal visible={addContactVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="person-add" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Add Emergency Contact</Text>
                <Text style={styles.modalSub}>ICE contact for emergency dispatch</Text>
              </View>
              <Pressable onPress={() => setAddContactVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>FULL NAME</Text>
              <TextInput
                style={styles.textInput}
                value={newContactName}
                onChangeText={setNewContactName}
                placeholder="e.g. Rahul Sharma"
                placeholderTextColor={c.muted}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>PHONE NUMBER</Text>
              <TextInput
                style={styles.textInput}
                value={newContactPhone}
                onChangeText={setNewContactPhone}
                placeholder="+91 98765 43210"
                placeholderTextColor={c.muted}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>RELATIONSHIP</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {['Family', 'Spouse', 'Friend', 'Doctor', 'Support'].map((rel) => (
                  <Pressable
                    key={rel}
                    style={[
                      styles.iconSelectBox,
                      newContactRel === rel && styles.iconSelectBoxActive,
                      { paddingHorizontal: 12, width: 'auto' },
                    ]}
                    onPress={() => setNewContactRel(rel)}
                  >
                    <Text
                      style={[
                        styles.rfidNumber,
                        newContactRel === rel && { color: c.primary, fontWeight: '800' },
                      ]}
                    >
                      {rel}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalButtonsRow}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setAddContactVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.modalSaveBtn}
                onPress={handleAddContact}
              >
                <Text style={styles.modalSaveText}>Save Contact</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 11. NOTIFICATION SETTINGS MODAL */}
      <Modal visible={notifSettingsVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="notifications" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Notification Settings</Text>
                <Text style={styles.modalSub}>Manage alerts, battery SOC & SOS alarms</Text>
              </View>
              <Pressable onPress={() => setNotifSettingsVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.switchRowTitle}>Push Notifications</Text>
                <Text style={styles.switchRowSub}>Route alerts & promotional charging credits</Text>
              </View>
              <Switch
                value={notifSettings.pushAlerts}
                onValueChange={(v) => updateNotifSettings({ pushAlerts: v })}
                trackColor={{ false: '#D0D5DD', true: c.primary }}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.switchRowTitle}>Charging Completed Alert</Text>
                <Text style={styles.switchRowSub}>Alert when vehicle reaches target 80% or 100% SOC</Text>
              </View>
              <Switch
                value={notifSettings.chargingDone}
                onValueChange={(v) => updateNotifSettings({ chargingDone: v })}
                trackColor={{ false: '#D0D5DD', true: c.primary }}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.switchRowTitle}>Low Battery Warning (&lt; 20%)</Text>
                <Text style={styles.switchRowSub}>Prompt nearest fast charger when range is critical</Text>
              </View>
              <Switch
                value={notifSettings.lowBatteryAlert}
                onValueChange={(v) => updateNotifSettings({ lowBatteryAlert: v })}
                trackColor={{ false: '#D0D5DD', true: c.primary }}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.switchRowTitle}>Nearby SOS Distress Broadcasts</Text>
                <Text style={styles.switchRowSub}>Receive audio alerts when another EV driver needs help</Text>
              </View>
              <Switch
                value={notifSettings.sosRadiusAlert}
                onValueChange={(v) => updateNotifSettings({ sosRadiusAlert: v })}
                trackColor={{ false: '#D0D5DD', true: c.primary }}
              />
            </View>

            <Pressable
              style={styles.modalDoneBtn}
              onPress={() => setNotifSettingsVisible(false)}
            >
              <Text style={styles.modalDoneBtnText}>Save Preferences</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 12. HELP & SUPPORT MODAL */}
      <Modal visible={helpSupportVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="help-buoy" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Help & Support</Text>
                <Text style={styles.modalSub}>24/7 EvAtlas customer care</Text>
              </View>
              <Pressable onPress={() => setHelpSupportVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.supportCard}>
              <Ionicons name="call" size={20} color={c.primary} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.supportTitle}>Toll-Free EV Helpline</Text>
                <Text style={styles.supportSub}>1800 209 8282 (24/7 Assistance)</Text>
              </View>
              <Pressable
                style={styles.callSmallBtn}
                onPress={() => Linking.openURL('tel:18002098282')}
              >
                <Ionicons name="call" size={14} color={c.white} />
              </Pressable>
            </View>

            <View style={styles.supportCard}>
              <Ionicons name="mail" size={20} color="#1570EF" />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.supportTitle}>Email Driver Support</Text>
                <Text style={styles.supportSub}>support@evatlas.com (Response within 2h)</Text>
              </View>
              <Pressable
                style={[styles.callSmallBtn, { backgroundColor: '#1570EF' }]}
                onPress={() => Linking.openURL('mailto:support@evatlas.com')}
              >
                <Ionicons name="paper-plane" size={14} color={c.white} />
              </Pressable>
            </View>

            <Text style={[styles.inputLabel, { marginTop: 12, marginBottom: 6 }]}>FREQUENTLY ASKED QUESTIONS</Text>
            <View style={styles.faqBox}>
              <Text style={styles.faqQ}>Q: How do I unlock an EV charging gun?</Text>
              <Text style={styles.faqA}>A: Stop the charging session from your app or tap your RFID pass to safely disengage the latch.</Text>
            </View>

            <Pressable
              style={styles.modalDoneBtn}
              onPress={() => setHelpSupportVisible(false)}
            >
              <Text style={styles.modalDoneBtnText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 13. PRIVACY POLICY MODAL */}
      <Modal visible={privacyPolicyVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="lock-closed" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Privacy Policy</Text>
                <Text style={styles.modalSub}>Last updated: November 2024</Text>
              </View>
              <Pressable onPress={() => setPrivacyPolicyVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.legalBody}>
                1. Data Protection: EvAtlas values your personal privacy and battery telemetry. We encrypt all location data in transit and rest.
                {'\n\n'}
                2. Live GPS Usage: Your GPS coordinates are utilized strictly to locate charging hubs within your radius and broadcast emergency alerts when you explicitly trigger SOS.
                {'\n\n'}
                3. Vehicle Telemetry: State of charge (SOC), connector compatibility, and driving consumption are kept private to your device.
              </Text>
            </ScrollView>

            <Pressable
              style={styles.modalDoneBtn}
              onPress={() => setPrivacyPolicyVisible(false)}
            >
              <Text style={styles.modalDoneBtnText}>Understood</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 14. TERMS & CONDITIONS MODAL */}
      <Modal visible={termsVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconCircle}>
                <Ionicons name="document-text" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Terms & Conditions</Text>
                <Text style={styles.modalSub}>EvAtlas Mobility Agreement</Text>
              </View>
              <Pressable onPress={() => setTermsVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.legalBody}>
                1. Charging Services: EvAtlas aggregates public and private EV charging networks. Pricing, kW speed, and availability are provided via real-time feeds.
                {'\n\n'}
                2. Emergency Assistance: SOS broadcasts connect nearby community EV responders and commercial towing providers. Responders act voluntarily.
                {'\n\n'}
                3. Safety: Users must ensure vehicle cables and plugs comply with manufacturer specifications.
              </Text>
            </ScrollView>

            <Pressable
              style={styles.modalDoneBtn}
              onPress={() => setTermsVisible(false)}
            >
              <Text style={styles.modalDoneBtnText}>I Agree</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ========================================================
          ANIMATED POPUPS (REACT NATIVE)
          ======================================================== */}

      {/* 15. Logout Confirmation Animated Popup */}
      <AnimatedPopup
        visible={logoutConfirmVisible}
        onClose={() => setLogoutConfirmVisible(false)}
        type="danger"
        icon="log-out"
        title="Log Out of EvAtlas?"
        subtitle="You will need to sign in again to sync your connected vehicles, charging credits, and trip planner routes."
        primaryBtn={{
          text: 'Log Out',
          icon: 'log-out',
          onPress: () => {
            setLogoutConfirmVisible(false);
            if (isSupabaseConfigured()) {
              supabaseSignOut().catch(() => {});
            }
            clearLocalUserSession().catch(() => {});
            setAuthUserId(null);
            setTimeout(() => setLoggedOutPopupVisible(true), 250);
          },
        }}
        secondaryBtn={{
          text: 'Stay Signed In',
          onPress: () => setLogoutConfirmVisible(false),
        }}
      />

      {/* Logged Out Notice Popup */}
      <AnimatedPopup
        visible={loggedOutPopupVisible}
        onClose={() => setLoggedOutPopupVisible(false)}
        type="info"
        icon="checkmark-circle"
        title="Session Ended"
        subtitle="You have been safely logged out. Tap below to navigate to sign up or log back in."
        primaryBtn={{
          text: 'Sign In / Register',
          icon: 'person',
          onPress: () => {
            setLoggedOutPopupVisible(false);
            router.push('/signup');
          },
        }}
        secondaryBtn={{
          text: 'Dismiss',
          onPress: () => setLoggedOutPopupVisible(false),
        }}
      />

      {/* Delete Vehicle Animated Popup */}
      <AnimatedPopup
        visible={!!deleteVehicleTarget}
        onClose={() => setDeleteVehicleTarget(null)}
        type="warning"
        icon="trash"
        title="Remove Vehicle?"
        subtitle={`Remove ${deleteVehicleTarget?.make} ${deleteVehicleTarget?.model} from your garage?`}
        primaryBtn={{
          text: 'Delete Vehicle',
          icon: 'trash',
          onPress: () => {
            if (deleteVehicleTarget) {
              deleteVehicle(deleteVehicleTarget.id);
              setDeleteVehicleTarget(null);
            }
          },
        }}
        secondaryBtn={{
          text: 'Cancel',
          onPress: () => setDeleteVehicleTarget(null),
        }}
      />

      {/* Delete Location Animated Popup */}
      <AnimatedPopup
        visible={!!deleteLocTarget}
        onClose={() => setDeleteLocTarget(null)}
        type="warning"
        icon="trash"
        title="Delete Saved Location?"
        subtitle={`Remove "${deleteLocTarget?.title}" from your saved favorite destinations?`}
        primaryBtn={{
          text: 'Remove',
          icon: 'trash',
          onPress: () => {
            if (deleteLocTarget) {
              deleteSavedLocation(deleteLocTarget.id);
              setDeleteLocTarget(null);
            }
          },
        }}
        secondaryBtn={{
          text: 'Cancel',
          onPress: () => setDeleteLocTarget(null),
        }}
      />

      {/* Delete Emergency Contact Animated Popup */}
      <AnimatedPopup
        visible={!!deleteContactTarget}
        onClose={() => setDeleteContactTarget(null)}
        type="warning"
        icon="trash"
        title="Remove Emergency Contact?"
        subtitle={`Remove ${deleteContactTarget?.name} from your ICE emergency contacts?`}
        primaryBtn={{
          text: 'Remove Contact',
          icon: 'trash',
          onPress: () => {
            if (deleteContactTarget) {
              deleteEmergencyContact(deleteContactTarget.id);
              setDeleteContactTarget(null);
            }
          },
        }}
        secondaryBtn={{
          text: 'Cancel',
          onPress: () => setDeleteContactTarget(null),
        }}
      />

      {/* Generic Success Animated Popup */}
      <AnimatedPopup
        visible={!!successMsg}
        onClose={() => setSuccessMsg(null)}
        type="success"
        icon="checkmark-circle"
        title={successMsg?.title || 'Success'}
        subtitle={successMsg?.subtitle || ''}
        primaryBtn={{
          text: 'Great',
          onPress: () => setSuccessMsg(null),
        }}
      />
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
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.6,
  },
  headerSub: {
    fontSize: 12,
    color: c.muted,
    marginTop: 2,
  },
  profileCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 16,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    marginRight: 14,
  },
  initialAvatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    borderWidth: 2.5,
    borderColor: '#FECACA',
    shadowColor: c.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  initialAvatarText: {
    fontSize: 28,
    fontWeight: '900',
    color: c.white,
    letterSpacing: 0.5,
  },
  profileTextCol: {
    flex: 1,
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    color: c.text,
  },
  userEmail: {
    fontSize: 12,
    color: c.muted,
    marginTop: 1,
  },
  userPhone: {
    fontSize: 12,
    fontWeight: '600',
    color: c.dark,
    marginTop: 1,
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(250, 56, 62, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: r.pill,
  },
  editPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.primary,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.green,
  },
  vehicleCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 16,
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  vehicleLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: c.muted,
    letterSpacing: 0.5,
  },
  activePill: {
    backgroundColor: '#ECFDF3',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 6,
  },
  activePillText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0B8A4F',
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: '900',
    color: c.text,
    marginTop: 2,
  },
  vehicleReg: {
    fontSize: 11,
    fontWeight: '700',
    color: c.muted,
    marginTop: 1,
  },
  batteryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(18, 183, 106, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: r.pill,
  },
  batteryPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.green,
  },
  vehicleSpecsRow: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    paddingVertical: 10,
    marginBottom: 12,
  },
  vehicleSpecItem: {
    flex: 1,
    alignItems: 'center',
  },
  specTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: c.muted,
    marginBottom: 2,
  },
  specVal: {
    fontSize: 12,
    fontWeight: '800',
    color: c.text,
  },
  specDivider: {
    width: 1,
    backgroundColor: c.line,
  },
  manageVehiclesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(250, 56, 62, 0.08)',
    borderRadius: r.pill,
    paddingVertical: 10,
  },
  manageVehiclesText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.primary,
    marginRight: 4,
  },

  // Quick Metrics
  quickMetricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  quickMetricCard: {
    flex: 1,
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 14,
    borderWidth: 1,
    borderColor: c.line,
  },
  metricIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  metricCardVal: {
    fontSize: 15,
    fontWeight: '900',
    color: c.text,
  },
  metricCardLabel: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },

  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: c.text,
    letterSpacing: -0.2,
  },
  sectionLink: {
    fontSize: 12,
    fontWeight: '700',
    color: c.primary,
  },
  emptyCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 18,
  },
  emptyText: {
    fontSize: 12,
    color: c.muted,
    textAlign: 'center',
  },

  // Saved Stations
  savedStationCard: {
    width: 200,
    backgroundColor: c.white,
    borderRadius: r.lg,
    overflow: 'hidden',
    marginRight: 12,
    borderWidth: 1,
    borderColor: c.line,
  },
  savedStationImage: {
    width: '100%',
    height: 96,
  },
  savedStationContent: {
    padding: 10,
  },
  savedStationName: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  savedStationAddress: {
    fontSize: 11,
    color: c.muted,
    marginVertical: 2,
  },
  savedStationMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  savedStationPrice: {
    fontSize: 12,
    fontWeight: '800',
    color: c.primary,
  },
  savedRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  savedRatingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },

  // Menu Cards
  menuCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 18,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
  },
  menuSubLabel: {
    fontSize: 11,
    color: c.muted,
    marginTop: 1,
  },
  menuDivider: {
    height: 1,
    backgroundColor: c.line,
    marginHorizontal: 16,
  },
  legalLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: c.text,
  },

  // Modal Styles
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
  modalIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(250, 56, 62, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: c.text,
  },
  modalSub: {
    fontSize: 11,
    color: c.muted,
    marginTop: 1,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: c.muted,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: c.surface,
    borderRadius: r.md,
    borderWidth: 1,
    borderColor: c.line,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: r.pill,
    alignItems: 'center',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: c.muted,
  },
  modalSaveBtn: {
    flex: 1.5,
    paddingVertical: 12,
    borderRadius: r.pill,
    alignItems: 'center',
    backgroundColor: c.primary,
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '800',
    color: c.white,
  },
  modalDoneBtn: {
    marginTop: 14,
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

  // Vehicle Management List
  vehicleListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 12,
    borderWidth: 1.5,
    borderColor: c.line,
    marginBottom: 8,
  },
  vehicleListItemActive: {
    borderColor: c.primary,
    backgroundColor: '#FFF8F8',
  },
  vehicleListName: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
  },
  activeTag: {
    backgroundColor: c.primary,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 6,
  },
  activeTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: c.white,
  },
  vehicleListSpecs: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },
  vehicleListReg: {
    fontSize: 10,
    fontWeight: '700',
    color: c.dark,
    marginTop: 1,
  },
  vehActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 10,
  },
  vehSelectBtn: {
    padding: 4,
  },
  vehDeleteBtn: {
    padding: 4,
  },
  addVehPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.primary,
    paddingVertical: 12,
    borderRadius: r.pill,
    marginTop: 10,
  },
  addVehPrimaryText: {
    fontSize: 13,
    fontWeight: '800',
    color: c.white,
  },

  // History Items
  historyCardItem: {
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 10,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  historyStationTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  historyCost: {
    fontSize: 13,
    fontWeight: '900',
    color: c.primary,
  },
  historyTime: {
    fontSize: 11,
    color: c.muted,
    marginBottom: 6,
  },
  historyMetricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  historyBadge: {
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: c.white,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    color: c.dark,
    borderWidth: 1,
    borderColor: c.line,
  },
  completedPill: {
    backgroundColor: '#ECFDF3',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  completedPillText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0B8A4F',
  },

  // Location Items
  locationListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 10,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 8,
  },
  locIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  locAddress: {
    fontSize: 11,
    color: c.muted,
    marginTop: 1,
  },
  locDeleteBtn: {
    padding: 6,
  },
  iconSelectBox: {
    width: 40,
    height: 40,
    borderRadius: r.md,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.line,
  },
  iconSelectBoxActive: {
    borderColor: c.primary,
    backgroundColor: '#FFF8F8',
  },

  // Wallet & Payments
  walletCard: {
    backgroundColor: '#1E2226',
    borderRadius: r.lg,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  walletLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.7)',
    letterSpacing: 0.5,
  },
  walletAmount: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    marginVertical: 2,
  },
  walletSub: {
    fontSize: 10,
    color: '#12B76A',
  },
  topUpBtn: {
    backgroundColor: c.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: r.pill,
  },
  topUpBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.white,
  },
  rfidCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 8,
  },
  rfidTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  rfidNumber: {
    fontSize: 11,
    color: c.muted,
    marginTop: 1,
  },
  linkedTag: {
    backgroundColor: '#ECFDF3',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  linkedTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#0B8A4F',
  },

  // Emergency Modal
  relBadge: {
    backgroundColor: c.surface,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: c.line,
  },
  relBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: c.muted,
  },
  callSmallBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },

  // Switches
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  switchRowTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  switchRowSub: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },

  // Support
  supportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 10,
  },
  supportTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  supportSub: {
    fontSize: 11,
    color: c.muted,
    marginTop: 1,
  },
  faqBox: {
    backgroundColor: c.surface,
    borderRadius: r.md,
    padding: 10,
    marginBottom: 8,
  },
  faqQ: {
    fontSize: 12,
    fontWeight: '800',
    color: c.text,
  },
  faqA: {
    fontSize: 11,
    color: c.muted,
    marginTop: 3,
    lineHeight: 16,
  },

  // Legal
  legalBody: {
    fontSize: 13,
    lineHeight: 20,
    color: c.dark,
  },
});
