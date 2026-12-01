import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Platform,
  Modal,
  Linking,
  TextInput,
  Share,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  useStore,
  addEmergencyContact,
  deleteEmergencyContact,
  EmergencyContact,
  addTowingService,
  deleteTowingService,
  TowingService,
  addServiceCentre,
  deleteServiceCentre,
  ServiceCentre,
} from '../../src/store';
import AnimatedPopup from '../../src/components/AnimatedPopup';
import {
  useSOSStore,
  raiseSOS,
  cancelSOS,
  resolveSOS,
  triggerIncomingAlert,
  acceptIncomingAlert,
  declineIncomingAlert,
  SOSType,
} from '../../src/sosStore';
import { c, r, shadows } from '../../src/theme';

const emergencyTypes: { type: SOSType; title: string; subtitle: string; icon: any }[] = [
  {
    type: 'battery',
    title: 'Dead Battery (0% SOC)',
    subtitle: 'Need mobile charger, jump-start or tow to fast charger',
    icon: 'battery-dead',
  },
  {
    type: 'breakdown',
    title: 'Mechanical Breakdown',
    subtitle: 'Flat tire, motor fault, or stranded vehicle',
    icon: 'build',
  },
  {
    type: 'accident',
    title: 'Accident / Collision',
    subtitle: 'Urgent roadside collision & emergency medical assistance',
    icon: 'warning',
  },
  {
    type: 'medical',
    title: 'Medical / Safety Danger',
    subtitle: 'Immediate safety or medical crisis',
    icon: 'medical',
  },
];

export default function EmergencyScreen() {
  const {
    loc,
    userAddress,
    emergencyContacts,
    towingServices,
    serviceCentres,
    vehicle,
    userProfile,
  } = useStore();
  const { sosActive, myAlert, incomingAlert } = useSOSStore();

  const [selectedType, setSelectedType] = useState<SOSType>('battery');
  const [customNote, setCustomNote] = useState('');
  const [broadcastTimer, setBroadcastTimer] = useState(0);

  // Animated Popup States
  const [raiseConfirmVisible, setRaiseConfirmVisible] = useState(false);
  const [cancelConfirmVisible, setCancelConfirmVisible] = useState(false);
  const [resolveConfirmVisible, setResolveConfirmVisible] = useState(false);
  const [acceptSuccessVisible, setAcceptSuccessVisible] = useState(false);
  const [acceptedDriverInfo, setAcceptedDriverInfo] = useState<any>(null);

  // Emergency Contacts States
  const [addContactVisible, setAddContactVisible] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactRelation, setNewContactRelation] = useState('Family');
  const [deleteContactTarget, setDeleteContactTarget] = useState<EmergencyContact | null>(null);
  const [contactSavedPopup, setContactSavedPopup] = useState(false);
  const [shareSuccessPopup, setShareSuccessPopup] = useState(false);

  // Towing Services States
  const [addTowingVisible, setAddTowingVisible] = useState(false);
  const [newTowingName, setNewTowingName] = useState('');
  const [newTowingPhone, setNewTowingPhone] = useState('');
  const [newTowingType, setNewTowingType] = useState('Flatbed Lift');
  const [newTowingNote, setNewTowingNote] = useState('');
  const [deleteTowingTarget, setDeleteTowingTarget] = useState<TowingService | null>(null);
  const [towingSavedPopup, setTowingSavedPopup] = useState(false);

  // Service Centres States
  const [addCentreVisible, setAddCentreVisible] = useState(false);
  const [newCentreName, setNewCentreName] = useState('');
  const [newCentrePhone, setNewCentrePhone] = useState('');
  const [newCentreAddress, setNewCentreAddress] = useState('');
  const [newCentreBrand, setNewCentreBrand] = useState('Tata Motors');
  const [deleteCentreTarget, setDeleteCentreTarget] = useState<ServiceCentre | null>(null);
  const [centreSavedPopup, setCentreSavedPopup] = useState(false);

  // Timer for active broadcasting
  useEffect(() => {
    let interval: any = null;
    if (sosActive && myAlert?.status === 'broadcasting') {
      interval = setInterval(() => {
        setBroadcastTimer((prev) => prev + 1);
      }, 1000);
    } else {
      setBroadcastTimer(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [sosActive, myAlert?.status]);

  const handleRaiseSOS = () => {
    setRaiseConfirmVisible(true);
  };

  const confirmRaiseSOS = () => {
    setRaiseConfirmVisible(false);
    const selectedObj = emergencyTypes.find((e) => e.type === selectedType);
    raiseSOS(
      selectedType,
      selectedObj?.title || 'Emergency',
      customNote,
      loc,
      userAddress,
      userProfile.name,
      `${vehicle.make} ${vehicle.model} (${vehicle.regNumber || 'EV'})`,
      userProfile.phone
    );
  };

  const handleAcceptIncoming = () => {
    const alert = acceptIncomingAlert({
      name: userProfile.name,
      vehicle: `${vehicle.make} ${vehicle.model}`,
      phone: userProfile.phone,
      coords: loc,
    });
    if (alert) {
      setAcceptedDriverInfo(alert);
      setAcceptSuccessVisible(true);
    }
  };

  const handleShareLocation = async () => {
    try {
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`;
      await Share.share({
        title: 'Emergency EV Location Alert',
        message: `🚨 EV EMERGENCY ALERT: I need assistance with my ${vehicle.make} ${vehicle.model}.\n📍 Current Location: ${userAddress}\n🌐 GPS Coordinates: ${loc.lat.toFixed(5)}° N, ${loc.lng.toFixed(5)}° E\n🗺️ Open in Google Maps: ${mapsUrl}`,
      });
      setShareSuccessPopup(true);
    } catch (e) {
      // dismissed
    }
  };

  const handleSaveContact = () => {
    if (!newContactName.trim() || !newContactPhone.trim()) return;
    addEmergencyContact({
      id: `ec_${Date.now()}`,
      name: newContactName.trim(),
      phone: newContactPhone.trim(),
      relation: newContactRelation,
    });
    setNewContactName('');
    setNewContactPhone('');
    setAddContactVisible(false);
    setContactSavedPopup(true);
  };

  const handleSaveTowing = () => {
    if (!newTowingName.trim() || !newTowingPhone.trim()) return;
    addTowingService({
      id: `tow_${Date.now()}`,
      name: newTowingName.trim(),
      phone: newTowingPhone.trim(),
      serviceType: newTowingType,
      note: newTowingNote.trim() || undefined,
    });
    setNewTowingName('');
    setNewTowingPhone('');
    setNewTowingNote('');
    setAddTowingVisible(false);
    setTowingSavedPopup(true);
  };

  const handleSaveCentre = () => {
    if (!newCentreName.trim() || !newCentrePhone.trim()) return;
    addServiceCentre({
      id: `sc_${Date.now()}`,
      name: newCentreName.trim(),
      phone: newCentrePhone.trim(),
      address: newCentreAddress.trim() || 'Local Workshop',
      brand: newCentreBrand,
    });
    setNewCentreName('');
    setNewCentrePhone('');
    setNewCentreAddress('');
    setAddCentreVisible(false);
    setCentreSavedPopup(true);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Emergency SOS Network</Text>
            <Text style={styles.headerSub}>
              Peer-to-peer roadside alerts connected to nearby EV drivers
            </Text>
          </View>

          {/* Test Incoming Simulator Button */}
          <Pressable
            style={styles.testBtn}
            onPress={() => triggerIncomingAlert()}
          >
            <Ionicons name="notifications" size={14} color={c.primary} style={{ marginRight: 4 }} />
            <Text style={styles.testBtnText}>Simulate Pop-up</Text>
          </Pressable>
        </View>

        {/* Current GPS Location Status Card */}
        <View style={[styles.locationCard, shadows.card]}>
          <View style={styles.gpsDot} />
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.locationLabel}>Your GPS Broadcast Coordinates</Text>
            <Text style={styles.locationAddress} numberOfLines={1}>
              {userAddress}
            </Text>
            <Text style={styles.locationCoords}>
              {loc.lat.toFixed(4)}° N, {loc.lng.toFixed(4)}° E • High Accuracy
            </Text>
          </View>
          <Pressable
            style={styles.shareLocBtn}
            onPress={handleShareLocation}
          >
            <Ionicons name="share-social" size={15} color={c.white} style={{ marginRight: 4 }} />
            <Text style={styles.shareLocBtnText}>Share</Text>
          </Pressable>
        </View>

        {/* ----------------- STATE 1: ACTIVE SOS & BROADCASTING ----------------- */}
        {sosActive && myAlert ? (
          <View style={styles.activeAlertContainer}>
            {myAlert.status === 'broadcasting' ? (
              /* BROADCASTING STATUS */
              <View style={[styles.broadcastingCard, shadows.cardHover]}>
                <View style={styles.pulsingBadge}>
                  <View style={styles.beaconDot} />
                  <Text style={styles.pulsingBadgeText}>BROADCASTING SOS SIGNAL</Text>
                </View>

                <View style={styles.radarGraphic}>
                  <View style={styles.radarRing3}>
                    <View style={styles.radarRing2}>
                      <View style={styles.radarRing1}>
                        <Ionicons name="radio" size={28} color={c.white} />
                      </View>
                    </View>
                  </View>
                </View>

                <Text style={styles.alertStatusTitle}>
                  Alerting Nearby EV Drivers...
                </Text>
                <Text style={styles.alertStatusSub}>
                  Signal sent to 4 drivers within 5 km of your location
                </Text>

                <View style={styles.broadcastMetaBox}>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>Issue Type:</Text>
                    <Text style={styles.metaVal}>{myAlert.label}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.metaLabel}>Broadcast Time:</Text>
                    <Text style={styles.metaVal}>{broadcastTimer} seconds ago</Text>
                  </View>
                </View>

                <Pressable
                  style={[styles.cancelSosBtn, shadows.card]}
                  onPress={() => setCancelConfirmVisible(true)}
                >
                  <Text style={styles.cancelSosText}>Cancel SOS Broadcast</Text>
                </Pressable>
              </View>
            ) : (
              /* ACCEPTED STATUS (Someone accepted your SOS!) */
              <View style={[styles.acceptedCard, shadows.cardHover]}>
                <View style={styles.acceptedHeaderRow}>
                  <View style={styles.acceptedCheckCircle}>
                    <Ionicons name="checkmark-sharp" size={24} color={c.white} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.acceptedTitle}>Help is on the way!</Text>
                    <Text style={styles.acceptedSub}>
                      A nearby EV driver accepted your request
                    </Text>
                  </View>
                </View>

                {myAlert.acceptedBy && (
                  <View style={styles.helperCard}>
                    <View style={styles.helperTop}>
                      <View style={styles.helperAvatar}>
                        <Ionicons name="person" size={22} color={c.white} />
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.helperName}>{myAlert.acceptedBy.name}</Text>
                        <Text style={styles.helperVehicle}>{myAlert.acceptedBy.vehicle}</Text>
                      </View>
                      <View style={styles.etaPill}>
                        <Text style={styles.etaText}>{myAlert.acceptedBy.etaMins} mins</Text>
                      </View>
                    </View>

                    <View style={styles.helperDivider} />

                    <View style={styles.helperBottom}>
                      <View style={styles.distanceRow}>
                        <Ionicons name="navigate-outline" size={15} color={c.green} />
                        <Text style={styles.distanceText}>
                          {myAlert.acceptedBy.distanceKm} km away from your location
                        </Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Direct Action Buttons for Victim */}
                <View style={styles.actionButtonsRow}>
                  <Pressable
                    style={[styles.callHelperBtn, shadows.button]}
                    onPress={() => Linking.openURL(`tel:${myAlert.acceptedBy?.phone}`)}
                  >
                    <Ionicons name="call" size={18} color={c.white} style={{ marginRight: 6 }} />
                    <Text style={styles.callHelperText}>Call Helper</Text>
                  </Pressable>

                  <Pressable
                    style={styles.resolveBtn}
                    onPress={() => setResolveConfirmVisible(true)}
                  >
                    <Ionicons name="checkmark-done" size={18} color={c.green} style={{ marginRight: 4 }} />
                    <Text style={styles.resolveBtnText}>Safe / Resolved</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        ) : (
          /* ----------------- STATE 2: NOT ACTIVE (RAISE SOS) ----------------- */
          <View>
            {/* Select Issue Type */}
            <Text style={styles.sectionTitle}>Select Emergency Issue</Text>
            <View style={styles.typesGrid}>
              {emergencyTypes.map((item) => {
                const isSelected = selectedType === item.type;
                return (
                  <Pressable
                    key={item.type}
                    style={[
                      styles.typeCard,
                      isSelected ? styles.typeCardSelected : styles.typeCardNormal,
                      shadows.card,
                    ]}
                    onPress={() => setSelectedType(item.type)}
                  >
                    <View
                      style={[
                        styles.typeIconBox,
                        { backgroundColor: isSelected ? c.primaryLight : c.surface },
                      ]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={22}
                        color={isSelected ? c.primary : c.dark}
                      />
                    </View>

                    <Text style={[styles.typeTitle, isSelected && styles.typeTitleSelected]}>
                      {item.title}
                    </Text>
                    <Text style={styles.typeSub}>{item.subtitle}</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Note or Details Input */}
            <View style={[styles.noteBox, shadows.card]}>
              <Ionicons name="chatbubble-ellipses-outline" size={18} color={c.muted} style={{ marginRight: 8 }} />
              <TextInput
                value={customNote}
                onChangeText={setCustomNote}
                placeholder="Optional details (e.g. need 15A socket or towing)..."
                placeholderTextColor={c.muted}
                style={styles.noteInput}
              />
            </View>

            {/* BIG SOS TRIGGER BUTTON */}
            <View style={styles.sosButtonContainer}>
              <Pressable
                style={[styles.bigSosButton, shadows.button]}
                onPress={handleRaiseSOS}
              >
                <View style={styles.sosInnerRing}>
                  <Ionicons name="alert-circle" size={42} color={c.white} />
                  <Text style={styles.sosButtonText}>SOS</Text>
                  <Text style={styles.sosButtonSub}>BROADCAST</Text>
                </View>
              </Pressable>
              <Text style={styles.sosDisclaimer}>
                Tap to broadcast urgent alarm to EV drivers within 10 km
              </Text>
            </View>

            {/* Quick Official Emergency Helplines */}
            <View style={[styles.helplineCard, shadows.card]}>
              <Text style={styles.helplineTitle}>Official 24/7 Emergency Helplines</Text>
              <View style={styles.helplineGrid}>
                <Pressable
                  style={styles.helplineBtn}
                  onPress={() => Linking.openURL('tel:112')}
                >
                  <Ionicons name="call" size={16} color={c.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.helplineBtnText}>Police (112)</Text>
                </Pressable>

                <Pressable
                  style={styles.helplineBtn}
                  onPress={() => Linking.openURL('tel:108')}
                >
                  <Ionicons name="medical" size={16} color="#0B8A4F" style={{ marginRight: 6 }} />
                  <Text style={styles.helplineBtnText}>Ambulance (108)</Text>
                </Pressable>

                <Pressable
                  style={styles.helplineBtn}
                  onPress={() => Linking.openURL('tel:1033')}
                >
                  <Ionicons name="shield-checkmark" size={16} color="#1570EF" style={{ marginRight: 6 }} />
                  <Text style={styles.helplineBtnText}>Highway (1033)</Text>
                </Pressable>

                <Pressable
                  style={styles.helplineBtn}
                  onPress={() => Linking.openURL('tel:18001036060')}
                >
                  <Ionicons name="car" size={16} color={c.dark} style={{ marginRight: 6 }} />
                  <Text style={styles.helplineBtnText}>Highway RSA</Text>
                </Pressable>
              </View>
            </View>

            {/* 1. Manage Emergency Contacts (ICE) */}
            <View style={[styles.contactsCard, shadows.card]}>
              <View style={styles.contactsHeaderRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.contactsTitle}>Emergency Contacts (ICE)</Text>
                  <Text style={styles.contactsSub}>Instant call & live location dispatch in distress</Text>
                </View>
                <Pressable
                  style={styles.addSectionBtn}
                  onPress={() => setAddContactVisible(true)}
                >
                  <Ionicons name="add" size={16} color={c.white} style={{ marginRight: 2 }} />
                  <Text style={styles.addSectionBtnText}>Add</Text>
                </Pressable>
              </View>

              {emergencyContacts.length === 0 ? (
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="shield-outline" size={26} color={c.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>No Emergency Contacts Added</Text>
                  <Text style={styles.emptySub}>
                    Add family, doctor, or friends to quickly call and dispatch your live location during distress.
                  </Text>
                  <Pressable style={styles.emptyActionBtn} onPress={() => setAddContactVisible(true)}>
                    <Ionicons name="add-circle" size={16} color={c.white} style={{ marginRight: 6 }} />
                    <Text style={styles.emptyActionBtnText}>Add Emergency Contact</Text>
                  </Pressable>
                </View>
              ) : (
                emergencyContacts.map((ct) => (
                  <View key={ct.id} style={styles.contactCardItem}>
                    <View style={styles.contactItemHeader}>
                      <View style={styles.contactAvatar}>
                        <Text style={styles.contactAvatarText}>
                          {(ct.name?.trim() || 'E').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.contactInfoCol}>
                        <View style={styles.contactNameRow}>
                          <Text style={styles.contactName} numberOfLines={1}>{ct.name}</Text>
                          <View style={styles.relationTag}>
                            <Text style={styles.relationTagText}>{ct.relation}</Text>
                          </View>
                        </View>
                        <View style={styles.contactPhoneRow}>
                          <Ionicons name="call-outline" size={12} color={c.muted} style={{ marginRight: 4 }} />
                          <Text style={styles.contactPhone}>{ct.phone}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.itemActionsRow}>
                      <Pressable
                        style={styles.itemCallBtn}
                        onPress={() => Linking.openURL(`tel:${ct.phone}`)}
                      >
                        <Ionicons name="call" size={14} color={c.white} style={{ marginRight: 6 }} />
                        <Text style={styles.itemCallBtnText}>Call Contact</Text>
                      </Pressable>
                      <Pressable
                        style={styles.itemDeleteBtn}
                        onPress={() => setDeleteContactTarget(ct)}
                      >
                        <Ionicons name="trash-outline" size={16} color={c.muted} />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* 2. Nearby 24/7 Towing Services */}
            <View style={[styles.servicesCard, shadows.card]}>
              <View style={styles.serviceHeader}>
                <View style={[styles.serviceIconCircle, { backgroundColor: 'rgba(240, 68, 56, 0.1)' }]}>
                  <MaterialCommunityIcons name="tow-truck" size={20} color={c.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: 10, marginRight: 8 }}>
                  <Text style={styles.serviceSectionTitle}>Nearby 24/7 Towing Services</Text>
                  <Text style={styles.serviceSectionSub}>Flatbed recovery trucks specialized for EV chassis</Text>
                </View>
                <Pressable
                  style={styles.addSectionBtn}
                  onPress={() => setAddTowingVisible(true)}
                >
                  <Ionicons name="add" size={16} color={c.white} style={{ marginRight: 2 }} />
                  <Text style={styles.addSectionBtnText}>Add</Text>
                </Pressable>
              </View>

              {towingServices.length === 0 ? (
                <View style={styles.emptyCard}>
                  <View style={[styles.emptyIconCircle, { backgroundColor: 'rgba(240, 68, 56, 0.1)' }]}>
                    <MaterialCommunityIcons name="tow-truck" size={26} color={c.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>No Towing Services Added</Text>
                  <Text style={styles.emptySub}>
                    Save your preferred flatbed towing operator, insurance RSA helpline, or local rescue truck.
                  </Text>
                  <Pressable style={styles.emptyActionBtn} onPress={() => setAddTowingVisible(true)}>
                    <Ionicons name="add-circle" size={16} color={c.white} style={{ marginRight: 6 }} />
                    <Text style={styles.emptyActionBtnText}>Add Towing Service</Text>
                  </Pressable>
                </View>
              ) : (
                towingServices.map((tow) => (
                  <View key={tow.id} style={styles.serviceCardItem}>
                    <View style={styles.serviceItemTopRow}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.serviceItemNameRow}>
                          <Text style={styles.serviceItemName} numberOfLines={1}>{tow.name}</Text>
                          <View style={styles.serviceTypeBadge}>
                            <Text style={styles.serviceTypeBadgeText}>{tow.serviceType}</Text>
                          </View>
                        </View>
                        {tow.note ? (
                          <Text style={styles.serviceItemNote}>{tow.note}</Text>
                        ) : null}
                        <View style={styles.serviceItemPhoneRow}>
                          <Ionicons name="call-outline" size={12} color={c.muted} style={{ marginRight: 4 }} />
                          <Text style={styles.serviceItemPhone}>{tow.phone}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.itemActionsRow}>
                      <Pressable
                        style={styles.itemCallBtn}
                        onPress={() => Linking.openURL(`tel:${tow.phone}`)}
                      >
                        <Ionicons name="call" size={14} color={c.white} style={{ marginRight: 6 }} />
                        <Text style={styles.itemCallBtnText}>Call Towing</Text>
                      </Pressable>
                      <Pressable
                        style={styles.itemDeleteBtn}
                        onPress={() => setDeleteTowingTarget(tow)}
                      >
                        <Ionicons name="trash-outline" size={16} color={c.muted} />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* 3. Nearby EV Authorised Service Centres */}
            <View style={[styles.servicesCard, shadows.card]}>
              <View style={styles.serviceHeader}>
                <View style={[styles.serviceIconCircle, { backgroundColor: 'rgba(21, 112, 239, 0.1)' }]}>
                  <Ionicons name="build" size={18} color="#1570EF" />
                </View>
                <View style={{ flex: 1, marginLeft: 10, marginRight: 8 }}>
                  <Text style={styles.serviceSectionTitle}>Nearby EV Authorised Service Centres</Text>
                  <Text style={styles.serviceSectionSub}>OEM certified diagnostics & roadside battery rescue</Text>
                </View>
                <Pressable
                  style={styles.addSectionBtn}
                  onPress={() => setAddCentreVisible(true)}
                >
                  <Ionicons name="add" size={16} color={c.white} style={{ marginRight: 2 }} />
                  <Text style={styles.addSectionBtnText}>Add</Text>
                </Pressable>
              </View>

              {serviceCentres.length === 0 ? (
                <View style={styles.emptyCard}>
                  <View style={[styles.emptyIconCircle, { backgroundColor: 'rgba(21, 112, 239, 0.1)' }]}>
                    <Ionicons name="build" size={26} color="#1570EF" />
                  </View>
                  <Text style={styles.emptyTitle}>No Service Centres Saved</Text>
                  <Text style={styles.emptySub}>
                    Add your brand-authorized EV service advisor or trusted diagnostic workshop.
                  </Text>
                  <Pressable style={styles.emptyActionBtn} onPress={() => setAddCentreVisible(true)}>
                    <Ionicons name="add-circle" size={16} color={c.white} style={{ marginRight: 6 }} />
                    <Text style={styles.emptyActionBtnText}>Add Service Centre</Text>
                  </Pressable>
                </View>
              ) : (
                serviceCentres.map((sc) => (
                  <View key={sc.id} style={styles.serviceCardItem}>
                    <View style={styles.serviceItemTopRow}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.serviceItemNameRow}>
                          <Text style={styles.serviceItemName} numberOfLines={1}>{sc.name}</Text>
                          <View style={styles.brandBadge}>
                            <Text style={styles.brandBadgeText}>{sc.brand}</Text>
                          </View>
                        </View>
                        <View style={styles.serviceItemAddressRow}>
                          <Ionicons name="location-outline" size={12} color={c.muted} style={{ marginRight: 4 }} />
                          <Text style={styles.serviceItemAddress} numberOfLines={1}>{sc.address}</Text>
                        </View>
                        <View style={styles.serviceItemPhoneRow}>
                          <Ionicons name="call-outline" size={12} color={c.muted} style={{ marginRight: 4 }} />
                          <Text style={styles.serviceItemPhone}>{sc.phone}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.itemActionsRow}>
                      <Pressable
                        style={[styles.itemCallBtn, { flex: 1 }]}
                        onPress={() => Linking.openURL(`tel:${sc.phone}`)}
                      >
                        <Ionicons name="call" size={14} color={c.white} style={{ marginRight: 6 }} />
                        <Text style={styles.itemCallBtnText}>Call</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.itemDirectionsBtn, { flex: 1 }]}
                        onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sc.name + ' ' + sc.address)}`)}
                      >
                        <Ionicons name="navigate" size={14} color={c.primary} style={{ marginRight: 6 }} />
                        <Text style={styles.itemDirectionsBtnText}>Directions</Text>
                      </Pressable>
                      <Pressable
                        style={styles.itemDeleteBtn}
                        onPress={() => setDeleteCentreTarget(sc)}
                      >
                        <Ionicons name="trash-outline" size={16} color={c.muted} />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* ----------------- INCOMING POP-UP ALERT MODAL (RECEIVER PHONE) ----------------- */}
      <Modal visible={!!incomingAlert} transparent animationType="slide">
        <View style={styles.incomingModalBackdrop}>
          <View style={[styles.incomingModalContent, shadows.floating]}>
            {/* Flashing Siren Banner */}
            <View style={styles.incomingAlertHeader}>
              <View style={styles.sirenIconCircle}>
                <Ionicons name="megaphone" size={26} color={c.white} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.sirenBadge}>🚨 NEARBY DRIVER NEEDS HELP</Text>
                <Text style={styles.sirenDistance}>
                  {incomingAlert?.distanceKm} km away from your location
                </Text>
              </View>
            </View>

            {/* Victim Details Box */}
            <View style={styles.incomingDetailsBox}>
              <View style={styles.incomingDetailRow}>
                <Text style={styles.incomingLabel}>Driver Name:</Text>
                <Text style={styles.incomingVal}>{incomingAlert?.senderName}</Text>
              </View>
              <View style={styles.incomingDetailRow}>
                <Text style={styles.incomingLabel}>Vehicle:</Text>
                <Text style={styles.incomingVal}>{incomingAlert?.senderVehicle}</Text>
              </View>
              <View style={styles.incomingDetailRow}>
                <Text style={styles.incomingLabel}>Emergency:</Text>
                <Text style={[styles.incomingVal, { color: c.primary, fontWeight: '800' }]}>
                  {incomingAlert?.label}
                </Text>
              </View>
              <View style={styles.incomingDetailRow}>
                <Text style={styles.incomingLabel}>Location:</Text>
                <Text style={styles.incomingVal} numberOfLines={2}>
                  {incomingAlert?.address}
                </Text>
              </View>
              {incomingAlert?.note ? (
                <View style={styles.incomingNoteBox}>
                  <Text style={styles.incomingNoteText}>"{incomingAlert.note}"</Text>
                </View>
              ) : null}
            </View>

            {/* Action Buttons: Decline or Accept */}
            <View style={styles.incomingActionsRow}>
              <Pressable
                style={styles.incomingDeclineBtn}
                onPress={declineIncomingAlert}
              >
                <Text style={styles.incomingDeclineText}>Decline / Cancel</Text>
              </Pressable>

              <Pressable
                style={[styles.incomingAcceptBtn, shadows.button]}
                onPress={handleAcceptIncoming}
              >
                <Ionicons name="navigate" size={18} color={c.white} style={{ marginRight: 6 }} />
                <Text style={styles.incomingAcceptText}>Accept & Help</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ----------------- ANIMATED POPUPS (REACT NATIVE) ----------------- */}

      {/* 1. Raise Emergency SOS Animated Popup */}
      <AnimatedPopup
        visible={raiseConfirmVisible}
        onClose={() => setRaiseConfirmVisible(false)}
        type="danger"
        icon="alert-circle"
        title="Broadcast Emergency SOS?"
        subtitle={`This will instantly alert nearby EV drivers within 10 km and share your live coordinates (${userAddress}).`}
        primaryBtn={{
          text: 'BROADCAST SOS NOW',
          icon: 'radio',
          onPress: confirmRaiseSOS,
        }}
        secondaryBtn={{
          text: 'Cancel',
          onPress: () => setRaiseConfirmVisible(false),
        }}
      />

      {/* 2. Cancel SOS Confirmation Animated Popup */}
      <AnimatedPopup
        visible={cancelConfirmVisible}
        onClose={() => setCancelConfirmVisible(false)}
        type="warning"
        icon="close-circle"
        title="Cancel Emergency Broadcast?"
        subtitle="Are you sure you want to cancel the SOS signal? Nearby responders will stand down."
        primaryBtn={{
          text: 'Cancel SOS',
          icon: 'stop',
          onPress: () => {
            setCancelConfirmVisible(false);
            cancelSOS();
          },
        }}
        secondaryBtn={{
          text: 'Keep Broadcasting',
          onPress: () => setCancelConfirmVisible(false),
        }}
      />

      {/* 3. Mark Safe & Resolved Animated Popup */}
      <AnimatedPopup
        visible={resolveConfirmVisible}
        onClose={() => setResolveConfirmVisible(false)}
        type="success"
        icon="checkmark-done-circle"
        title="Mark as Resolved?"
        subtitle="Confirm you have received assistance and are safe. This will conclude the emergency alert."
        primaryBtn={{
          text: 'Yes, I am Safe',
          icon: 'checkmark-circle',
          onPress: () => {
            setResolveConfirmVisible(false);
            resolveSOS();
          },
        }}
        secondaryBtn={{
          text: 'Go Back',
          onPress: () => setResolveConfirmVisible(false),
        }}
      />

      {/* 4. Request Accepted Animated Popup (for helper) */}
      <AnimatedPopup
        visible={acceptSuccessVisible}
        onClose={() => setAcceptSuccessVisible(false)}
        type="success"
        icon="navigate-circle"
        title="Request Accepted! 🎉"
        subtitle={`You agreed to help ${acceptedDriverInfo?.senderName || 'the driver'}. They have been notified that help is on the way!`}
        primaryBtn={{
          text: 'Open Maps Navigation',
          icon: 'navigate',
          onPress: () => {
            setAcceptSuccessVisible(false);
            if (acceptedDriverInfo?.coords) {
              Linking.openURL(
                `https://www.google.com/maps/dir/?api=1&destination=${acceptedDriverInfo.coords.lat},${acceptedDriverInfo.coords.lng}`
              );
            }
          },
        }}
        secondaryBtn={{
          text: 'Done',
          onPress: () => setAcceptSuccessVisible(false),
        }}
      />

      {/* 5. Delete Contact Confirmation Animated Popup */}
      <AnimatedPopup
        visible={!!deleteContactTarget}
        onClose={() => setDeleteContactTarget(null)}
        type="warning"
        icon="trash"
        title="Remove Emergency Contact?"
        subtitle={`Are you sure you want to remove ${deleteContactTarget?.name} (${deleteContactTarget?.phone}) from your ICE emergency contacts?`}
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
          text: 'Keep Contact',
          onPress: () => setDeleteContactTarget(null),
        }}
      />

      {/* 6. Contact Saved Animated Popup */}
      <AnimatedPopup
        visible={contactSavedPopup}
        onClose={() => setContactSavedPopup(false)}
        type="success"
        icon="checkmark-circle"
        title="Emergency Contact Added! 🛡️"
        subtitle="This contact will immediately receive your live coordinates and distress broadcast in any roadside SOS."
        primaryBtn={{
          text: 'Done',
          onPress: () => setContactSavedPopup(false),
        }}
      />

      {/* 7. Live Location Shared Animated Popup */}
      <AnimatedPopup
        visible={shareSuccessPopup}
        onClose={() => setShareSuccessPopup(false)}
        type="info"
        icon="share-social"
        title="Location Shared! 📡"
        subtitle="Your live coordinates and Google Maps pin have been shared with your emergency network."
        primaryBtn={{
          text: 'Got It',
          onPress: () => setShareSuccessPopup(false),
        }}
      />

      {/* Add Emergency Contact Modal */}
      <Modal visible={addContactVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconBox}>
                <Ionicons name="person-add" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Add Emergency Contact</Text>
                <Text style={styles.modalSub}>ICE priority contact for roadside distress</Text>
              </View>
              <Pressable onPress={() => setAddContactVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>FULL NAME</Text>
              <TextInput
                value={newContactName}
                onChangeText={setNewContactName}
                placeholder="e.g. Rahul Sharma (Brother)"
                placeholderTextColor={c.muted}
                style={styles.modalTextInput}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>PHONE NUMBER</Text>
              <TextInput
                value={newContactPhone}
                onChangeText={setNewContactPhone}
                placeholder="+91 98765 43210"
                placeholderTextColor={c.muted}
                keyboardType="phone-pad"
                style={styles.modalTextInput}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>RELATIONSHIP</Text>
              <View style={styles.relationPillsRow}>
                {['Family', 'Spouse', 'Friend', 'Doctor', 'Support'].map((rel) => (
                  <Pressable
                    key={rel}
                    style={[
                      styles.relPill,
                      newContactRelation === rel && styles.relPillActive,
                    ]}
                    onPress={() => setNewContactRelation(rel)}
                  >
                    <Text
                      style={[
                        styles.relPillText,
                        newContactRelation === rel && styles.relPillTextActive,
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
                style={[
                  styles.modalSaveBtn,
                  (!newContactName.trim() || !newContactPhone.trim()) && { opacity: 0.5 },
                ]}
                disabled={!newContactName.trim() || !newContactPhone.trim()}
                onPress={handleSaveContact}
              >
                <Text style={styles.modalSaveText}>Save Contact</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 8. Delete Towing Service Animated Popup */}
      <AnimatedPopup
        visible={!!deleteTowingTarget}
        onClose={() => setDeleteTowingTarget(null)}
        type="warning"
        icon="trash"
        title="Remove Towing Service?"
        subtitle={`Are you sure you want to remove ${deleteTowingTarget?.name} from your saved towing providers?`}
        primaryBtn={{
          text: 'Remove Service',
          icon: 'trash',
          onPress: () => {
            if (deleteTowingTarget) {
              deleteTowingService(deleteTowingTarget.id);
              setDeleteTowingTarget(null);
            }
          },
        }}
        secondaryBtn={{
          text: 'Cancel',
          onPress: () => setDeleteTowingTarget(null),
        }}
      />

      {/* 9. Towing Saved Animated Popup */}
      <AnimatedPopup
        visible={towingSavedPopup}
        onClose={() => setTowingSavedPopup(false)}
        type="success"
        icon="checkmark-circle"
        title="Towing Service Saved! 🚛"
        subtitle="This towing provider is now saved in your emergency rescue shortcuts."
        primaryBtn={{
          text: 'Done',
          onPress: () => setTowingSavedPopup(false),
        }}
      />

      {/* 10. Delete Service Centre Animated Popup */}
      <AnimatedPopup
        visible={!!deleteCentreTarget}
        onClose={() => setDeleteCentreTarget(null)}
        type="warning"
        icon="trash"
        title="Remove Service Centre?"
        subtitle={`Are you sure you want to remove ${deleteCentreTarget?.name} from your saved service centres?`}
        primaryBtn={{
          text: 'Remove Centre',
          icon: 'trash',
          onPress: () => {
            if (deleteCentreTarget) {
              deleteServiceCentre(deleteCentreTarget.id);
              setDeleteCentreTarget(null);
            }
          },
        }}
        secondaryBtn={{
          text: 'Cancel',
          onPress: () => setDeleteCentreTarget(null),
        }}
      />

      {/* 11. Service Centre Saved Animated Popup */}
      <AnimatedPopup
        visible={centreSavedPopup}
        onClose={() => setCentreSavedPopup(false)}
        type="success"
        icon="checkmark-circle"
        title="Service Centre Saved! 🔧"
        subtitle="This EV workshop is now saved for quick calls and directions."
        primaryBtn={{
          text: 'Done',
          onPress: () => setCentreSavedPopup(false),
        }}
      />

      {/* Add Towing Service Modal */}
      <Modal visible={addTowingVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={[styles.modalIconBox, { backgroundColor: 'rgba(240, 68, 56, 0.1)' }]}>
                <MaterialCommunityIcons name="tow-truck" size={20} color={c.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Add Towing / RSA</Text>
                <Text style={styles.modalSub}>EV flatbed recovery or mobile charger</Text>
              </View>
              <Pressable onPress={() => setAddTowingVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>PROVIDER / OPERATOR NAME</Text>
              <TextInput
                value={newTowingName}
                onChangeText={setNewTowingName}
                placeholder="e.g. Apex EV Flatbed Towing 24/7"
                placeholderTextColor={c.muted}
                style={styles.modalTextInput}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>PHONE NUMBER</Text>
              <TextInput
                value={newTowingPhone}
                onChangeText={setNewTowingPhone}
                placeholder="+91 98200 11223"
                placeholderTextColor={c.muted}
                keyboardType="phone-pad"
                style={styles.modalTextInput}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>SERVICE TYPE</Text>
              <View style={styles.relationPillsRow}>
                {['Flatbed Lift', 'Mobile Jump Charge', 'Highway RSA', 'General Towing'].map((typ) => (
                  <Pressable
                    key={typ}
                    style={[
                      styles.relPill,
                      newTowingType === typ && styles.relPillActive,
                    ]}
                    onPress={() => setNewTowingType(typ)}
                  >
                    <Text
                      style={[
                        styles.relPillText,
                        newTowingType === typ && styles.relPillTextActive,
                      ]}
                    >
                      {typ}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>NOTES / SPECIALTY (OPTIONAL)</Text>
              <TextInput
                value={newTowingNote}
                onChangeText={setNewTowingNote}
                placeholder="e.g. Hydraulic tilt bed, ₹1200 flat fee"
                placeholderTextColor={c.muted}
                style={styles.modalTextInput}
              />
            </View>

            <View style={styles.modalButtonsRow}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setAddTowingVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalSaveBtn,
                  (!newTowingName.trim() || !newTowingPhone.trim()) && { opacity: 0.5 },
                ]}
                disabled={!newTowingName.trim() || !newTowingPhone.trim()}
                onPress={handleSaveTowing}
              >
                <Text style={styles.modalSaveText}>Save Towing Service</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add EV Service Centre Modal */}
      <Modal visible={addCentreVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.floating]}>
            <View style={styles.modalHeaderRow}>
              <View style={[styles.modalIconBox, { backgroundColor: 'rgba(21, 112, 239, 0.1)' }]}>
                <Ionicons name="build" size={20} color="#1570EF" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.modalTitle}>Add EV Service Centre</Text>
                <Text style={styles.modalSub}>Authorized dealership or EV specialist</Text>
              </View>
              <Pressable onPress={() => setAddCentreVisible(false)}>
                <Ionicons name="close" size={20} color={c.muted} />
              </Pressable>
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>WORKSHOP / CENTRE NAME</Text>
              <TextInput
                value={newCentreName}
                onChangeText={setNewCentreName}
                placeholder="e.g. Tata Motors EV Care Baner"
                placeholderTextColor={c.muted}
                style={styles.modalTextInput}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>OEM BRAND</Text>
              <View style={styles.relationPillsRow}>
                {['Tata Motors', 'MG Motor', 'Mahindra', 'Hyundai', 'BYD', 'Multi-Brand'].map((br) => (
                  <Pressable
                    key={br}
                    style={[
                      styles.relPill,
                      newCentreBrand === br && styles.relPillActive,
                    ]}
                    onPress={() => setNewCentreBrand(br)}
                  >
                    <Text
                      style={[
                        styles.relPillText,
                        newCentreBrand === br && styles.relPillTextActive,
                      ]}
                    >
                      {br}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>PHONE NUMBER</Text>
              <TextInput
                value={newCentrePhone}
                onChangeText={setNewCentrePhone}
                placeholder="1800 209 8282 or Mobile No"
                placeholderTextColor={c.muted}
                keyboardType="phone-pad"
                style={styles.modalTextInput}
              />
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={styles.inputLabelText}>ADDRESS / LOCATION</Text>
              <TextInput
                value={newCentreAddress}
                onChangeText={setNewCentreAddress}
                placeholder="e.g. Near Expressway Toll, Baner, Pune"
                placeholderTextColor={c.muted}
                style={styles.modalTextInput}
              />
            </View>

            <View style={styles.modalButtonsRow}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setAddCentreVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalSaveBtn,
                  (!newCentreName.trim() || !newCentrePhone.trim()) && { opacity: 0.5 },
                ]}
                disabled={!newCentreName.trim() || !newCentrePhone.trim()}
                onPress={handleSaveCentre}
              >
                <Text style={styles.modalSaveText}>Save Service Centre</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: c.surface,
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingTop: Platform.OS === 'ios' ? 52 : 36,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: c.text,
    letterSpacing: -0.6,
    marginBottom: 4,
  },
  headerSub: {
    fontSize: 13,
    color: c.muted,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: r.pill,
    borderWidth: 1,
    borderColor: c.primary,
    marginLeft: 8,
    marginTop: 4,
  },
  testBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.primary,
  },
  locationCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 20,
  },
  gpsDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: c.green,
    marginRight: 12,
  },
  locationLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: c.muted,
    textTransform: 'uppercase',
  },
  locationAddress: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    marginVertical: 1,
  },
  locationCoords: {
    fontSize: 11,
    color: c.muted,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: c.text,
    marginBottom: 12,
  },
  typesGrid: {
    gap: 10,
    marginBottom: 16,
  },
  typeCard: {
    backgroundColor: c.white,
    borderRadius: r.lg,
    padding: 14,
    borderWidth: 2,
  },
  typeCardNormal: {
    borderColor: c.line,
  },
  typeCardSelected: {
    borderColor: c.primary,
    backgroundColor: '#FFF8F8',
  },
  typeIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  typeTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: c.text,
    marginBottom: 2,
  },
  typeTitleSelected: {
    color: c.primary,
  },
  typeSub: {
    fontSize: 12,
    color: c.muted,
  },
  noteBox: {
    backgroundColor: c.white,
    borderRadius: r.lg,
    paddingHorizontal: 14,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 24,
  },
  noteInput: {
    flex: 1,
    fontSize: 13,
    color: c.text,
  },
  sosButtonContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  bigSosButton: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#FA383E',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FA383E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.65,
    shadowRadius: 18,
    elevation: 16,
  },
  sosInnerRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosButtonText: {
    fontSize: 34,
    fontWeight: '900',
    color: c.white,
    letterSpacing: 1.5,
  },
  sosButtonSub: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.85)',
    letterSpacing: 1,
  },
  sosDisclaimer: {
    fontSize: 12,
    color: c.muted,
    textAlign: 'center',
    marginTop: 14,
    paddingHorizontal: 20,
  },
  shareLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: r.pill,
  },
  shareLocBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.white,
  },
  helplineCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: c.line,
    marginTop: 20,
    marginBottom: 16,
  },
  helplineTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: c.muted,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  helplineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  helplineBtn: {
    flexBasis: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surface,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: r.lg,
    borderWidth: 1,
    borderColor: c.line,
  },
  helplineBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.text,
  },

  /* Contacts Section */
  contactsCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 16,
  },
  contactsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  contactsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: c.text,
  },
  contactsSub: {
    fontSize: 11,
    color: c.muted,
    marginTop: 2,
  },
  servicesCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 16,
  },
  serviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  serviceIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: c.text,
  },
  serviceSectionSub: {
    fontSize: 11,
    color: c.muted,
    marginTop: 1,
  },
  addSectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: r.pill,
  },
  addSectionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.white,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 22,
    paddingHorizontal: 16,
    backgroundColor: c.surface,
    borderRadius: r.lg,
    borderWidth: 1,
    borderColor: c.line,
    borderStyle: 'dashed',
    marginTop: 4,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(250, 56, 62, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    color: c.muted,
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 14,
    paddingHorizontal: 8,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: r.pill,
    shadowColor: c.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyActionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.white,
  },
  contactCardItem: {
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 10,
  },
  contactItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  contactAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(250, 56, 62, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  contactAvatarText: {
    fontSize: 16,
    fontWeight: '900',
    color: c.primary,
  },
  contactInfoCol: {
    flex: 1,
  },
  contactNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 2,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    flexShrink: 1,
  },
  relationTag: {
    backgroundColor: c.white,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: c.line,
  },
  relationTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: c.muted,
  },
  contactPhoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactPhone: {
    fontSize: 12,
    fontWeight: '600',
    color: c.dark,
  },
  serviceCardItem: {
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: c.line,
    marginBottom: 10,
  },
  serviceItemTopRow: {
    marginBottom: 10,
  },
  serviceItemNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  serviceItemName: {
    fontSize: 14,
    fontWeight: '800',
    color: c.text,
    flexShrink: 1,
  },
  serviceTypeBadge: {
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  serviceTypeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: c.primary,
  },
  brandBadge: {
    backgroundColor: '#EFF8FF',
    borderWidth: 1,
    borderColor: '#B2DDFF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  brandBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#175CD3',
  },
  serviceItemNote: {
    fontSize: 11,
    color: c.muted,
    marginBottom: 4,
  },
  serviceItemAddressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  serviceItemAddress: {
    fontSize: 12,
    color: c.dark,
    flexShrink: 1,
  },
  serviceItemPhoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceItemPhone: {
    fontSize: 12,
    fontWeight: '600',
    color: c.dark,
  },
  itemActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: c.line,
    paddingTop: 10,
  },
  itemCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: r.pill,
  },
  itemCallBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.white,
  },
  itemDirectionsBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.primary,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: r.pill,
  },
  itemDirectionsBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.primary,
  },
  itemDeleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.line,
  },

  /* Add Contact Modal Styles */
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
    marginBottom: 18,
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
  modalInputGroup: {
    marginBottom: 14,
  },
  inputLabelText: {
    fontSize: 10,
    fontWeight: '800',
    color: c.muted,
    textTransform: 'uppercase',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  modalTextInput: {
    backgroundColor: c.surface,
    borderRadius: r.md,
    borderWidth: 1,
    borderColor: c.line,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    fontWeight: '600',
    color: c.text,
  },
  relationPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  relPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: r.pill,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  relPillActive: {
    backgroundColor: c.primary,
    borderColor: c.primary,
  },
  relPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: c.muted,
  },
  relPillTextActive: {
    color: c.white,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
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

  /* Broadcasting View */
  activeAlertContainer: {
    marginTop: 6,
  },
  broadcastingCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: c.primary,
  },
  pulsingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: r.pill,
    marginBottom: 20,
  },
  beaconDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: c.primary,
    marginRight: 6,
  },
  pulsingBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: c.primary,
    letterSpacing: 0.5,
  },
  radarGraphic: {
    marginVertical: 10,
  },
  radarRing3: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(250, 56, 62, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRing2: {
    width: 105,
    height: 105,
    borderRadius: 52.5,
    backgroundColor: 'rgba(250, 56, 62, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRing1: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertStatusTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: c.text,
    marginTop: 16,
    marginBottom: 4,
  },
  alertStatusSub: {
    fontSize: 13,
    color: c.muted,
    textAlign: 'center',
    marginBottom: 20,
  },
  broadcastMetaBox: {
    width: '100%',
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 14,
    marginBottom: 20,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontSize: 12,
    color: c.muted,
  },
  metaVal: {
    fontSize: 13,
    fontWeight: '700',
    color: c.text,
  },
  cancelSosBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: r.pill,
    alignItems: 'center',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  cancelSosText: {
    fontSize: 14,
    fontWeight: '700',
    color: c.primary,
  },

  /* Accepted State */
  acceptedCard: {
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 20,
    borderWidth: 2,
    borderColor: c.green,
  },
  acceptedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  acceptedCheckCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptedTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: c.text,
  },
  acceptedSub: {
    fontSize: 12,
    color: c.muted,
  },
  helperCard: {
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 16,
    marginBottom: 20,
  },
  helperTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  helperAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperName: {
    fontSize: 16,
    fontWeight: '800',
    color: c.text,
  },
  helperVehicle: {
    fontSize: 12,
    color: c.muted,
  },
  etaPill: {
    backgroundColor: c.greenBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: r.pill,
  },
  etaText: {
    fontSize: 12,
    fontWeight: '800',
    color: c.green,
  },
  helperDivider: {
    height: 1,
    backgroundColor: c.line,
    marginVertical: 12,
  },
  helperBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  distanceText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.green,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  callHelperBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.primary,
    paddingVertical: 14,
    borderRadius: r.pill,
  },
  callHelperText: {
    color: c.white,
    fontSize: 14,
    fontWeight: '700',
  },
  resolveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.greenBg,
    paddingVertical: 14,
    borderRadius: r.pill,
  },
  resolveBtnText: {
    color: c.green,
    fontSize: 14,
    fontWeight: '700',
  },

  /* Incoming Alert Pop-up Modal */
  incomingModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  incomingModalContent: {
    width: '100%',
    backgroundColor: c.white,
    borderRadius: r.xl,
    padding: 22,
    borderWidth: 2,
    borderColor: c.primary,
  },
  incomingAlertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sirenIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FA383E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sirenBadge: {
    fontSize: 13,
    fontWeight: '900',
    color: c.primary,
    letterSpacing: 0.5,
  },
  sirenDistance: {
    fontSize: 12,
    color: c.muted,
    fontWeight: '600',
  },
  incomingDetailsBox: {
    backgroundColor: c.surface,
    borderRadius: r.lg,
    padding: 14,
    gap: 8,
    marginBottom: 20,
  },
  incomingDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  incomingLabel: {
    fontSize: 12,
    color: c.muted,
  },
  incomingVal: {
    fontSize: 13,
    fontWeight: '700',
    color: c.text,
  },
  incomingNoteBox: {
    backgroundColor: '#FFF0F0',
    padding: 10,
    borderRadius: r.sm,
    marginTop: 4,
  },
  incomingNoteText: {
    fontSize: 12,
    color: c.primary,
    fontStyle: 'italic',
  },
  incomingActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  incomingDeclineBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: r.pill,
    alignItems: 'center',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  incomingDeclineText: {
    fontSize: 13,
    fontWeight: '700',
    color: c.muted,
  },
  incomingAcceptBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FA383E',
    paddingVertical: 14,
    borderRadius: r.pill,
  },
  incomingAcceptText: {
    fontSize: 13,
    fontWeight: '800',
    color: c.white,
  },
});
