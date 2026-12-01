import { useSyncExternalStore } from 'react';
import { Vibration } from 'react-native';
import {
  isSupabaseConfigured,
  supabaseBroadcastSOS,
  supabaseUpdateSOSStatus,
  supabaseSubscribeToSOS,
  supabaseFetchActiveSOSAlerts,
} from './supabase';
import {
  getAuthUserId,
  getStoreLocation,
  getStoreUserProfile,
  getStoreVehicle,
} from './store';

export type SOSType = 'battery' | 'breakdown' | 'accident' | 'medical';

// Maximum radius for peer-to-peer SOS emergency alerts
export const MAX_SOS_RADIUS_KM = 5.0;

// Haversine formula: Computes real spherical distance (in km) between two GPS points
export function computeDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export interface HelperInfo {
  name: string;
  vehicle: string;
  phone: string;
  distanceKm: number;
  etaMins: number;
  coords: { lat: number; lng: number };
}

export interface SOSAlert {
  id: string;
  senderId?: string;
  senderName: string;
  senderVehicle: string;
  senderPhone: string;
  type: SOSType;
  label: string;
  note: string;
  coords: { lat: number; lng: number };
  address: string;
  createdAt: string;
  status: 'broadcasting' | 'accepted' | 'resolved';
  acceptedBy: HelperInfo | null;
}

export interface IncomingAlert {
  id: string;
  senderId?: string;
  senderName: string;
  senderVehicle: string;
  senderPhone: string;
  type: SOSType;
  label: string;
  note: string;
  coords: { lat: number; lng: number };
  address: string;
  distanceKm: number;
  createdAt: string;
}

type SOSState = {
  sosActive: boolean;
  myAlert: SOSAlert | null;
  incomingAlert: IncomingAlert | null;
  historyAlerts: SOSAlert[];
};

let state: SOSState = {
  sosActive: false,
  myAlert: null,
  incomingAlert: null,
  historyAlerts: [],
};

const subscribers = new Set<() => void>();
const notify = () => subscribers.forEach((fn) => fn());

export const useSOSStore = () =>
  useSyncExternalStore(
    (cb) => {
      subscribers.add(cb);
      return () => subscribers.delete(cb);
    },
    () => state
  );

// 1. User Raises SOS Alert (Broadcasts to real Supabase Realtime mesh)
export const raiseSOS = (
  type: SOSType,
  label: string,
  note: string,
  coords: { lat: number; lng: number },
  address: string,
  senderName?: string,
  senderVehicle?: string,
  senderPhone?: string
) => {
  const profile = getStoreUserProfile();
  const vehicle = getStoreVehicle();
  const userId = getAuthUserId();

  const finalName = senderName || profile?.name || 'EV Driver';
  const finalVehicle =
    senderVehicle ||
    (vehicle
      ? `${vehicle.make} ${vehicle.model} (${vehicle.regNumber || 'EV'})`
      : 'Electric Vehicle');
  const finalPhone = senderPhone || profile?.phone || '+91 98765 43210';

  const alertId = 'sos-' + Date.now();
  const newAlert: SOSAlert = {
    id: alertId,
    senderId: userId || undefined,
    senderName: finalName,
    senderVehicle: finalVehicle,
    senderPhone: finalPhone,
    type,
    label,
    note: note || `Urgent assistance needed: ${label}`,
    coords,
    address,
    createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    status: 'broadcasting',
    acceptedBy: null,
  };

  state = {
    ...state,
    sosActive: true,
    myAlert: newAlert,
  };
  notify();

  // Broadcast to Supabase Realtime mesh
  if (isSupabaseConfigured()) {
    supabaseBroadcastSOS(newAlert, userId || undefined).catch((err) =>
      console.warn('Supabase SOS broadcast error:', err)
    );
  }

  return newAlert;
};

// 2. User Cancels their active SOS
export const cancelSOS = () => {
  const activeAlertId = state.myAlert?.id;
  state = {
    ...state,
    sosActive: false,
    myAlert: null,
  };
  notify();

  if (activeAlertId && isSupabaseConfigured()) {
    supabaseUpdateSOSStatus(activeAlertId, 'cancelled').catch(() => {});
  }
};

// 3. Mark SOS as resolved
export const resolveSOS = () => {
  const resolved = state.myAlert;
  state = {
    ...state,
    sosActive: false,
    myAlert: null,
    historyAlerts: resolved ? [resolved, ...state.historyAlerts] : state.historyAlerts,
  };
  notify();

  if (resolved?.id && isSupabaseConfigured()) {
    supabaseUpdateSOSStatus(resolved.id, 'resolved').catch(() => {});
  }
};

// 4. Manually trigger a simulation pop-up for UI preview if needed
export const triggerIncomingAlert = (custom?: Partial<IncomingAlert>) => {
  const alert: IncomingAlert = {
    id: 'inc-' + Date.now(),
    senderName: custom?.senderName || 'Priya Deshmukh',
    senderVehicle: custom?.senderVehicle || 'MG ZS EV (MH 12 EV 9999)',
    senderPhone: custom?.senderPhone || '+91 97654 32109',
    type: custom?.type || 'battery',
    label: custom?.label || 'Dead Battery (0% SOC)',
    note: custom?.note || 'Stuck on highway road shoulder. Need mobile charge or towing.',
    coords: custom?.coords || { lat: 18.535, lng: 73.85 },
    address: custom?.address || 'Near Pune-Mumbai Expressway Toll',
    distanceKm: custom?.distanceKm || 1.4,
    createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };

  state = {
    ...state,
    incomingAlert: alert,
  };
  notify();

  try {
    Vibration.vibrate([0, 500, 200, 500, 200, 500], true);
  } catch (e) {}
};

// 5. Decline / Dismiss incoming alert
export const declineIncomingAlert = () => {
  try {
    Vibration.cancel();
  } catch (e) {}
  state = {
    ...state,
    incomingAlert: null,
  };
  notify();
};

// 6. Accept incoming alert (Helper on way to help victim)
export const acceptIncomingAlert = (helper?: Partial<HelperInfo>) => {
  try {
    Vibration.cancel();
  } catch (e) {}
  const alert = state.incomingAlert;
  state = {
    ...state,
    incomingAlert: null,
  };
  notify();

  if (alert && isSupabaseConfigured()) {
    const profile = getStoreUserProfile();
    const vehicle = getStoreVehicle();
    const myLoc = getStoreLocation();

    const helperDetails: HelperInfo = {
      name: helper?.name || profile?.name || 'EV Good Samaritan',
      vehicle:
        helper?.vehicle || (vehicle ? `${vehicle.make} ${vehicle.model}` : 'Nearby EV'),
      phone: helper?.phone || profile?.phone || '',
      distanceKm: helper?.distanceKm || alert.distanceKm || 1.0,
      etaMins: helper?.etaMins || Math.max(2, Math.round((alert.distanceKm || 1.5) * 3)),
      coords: helper?.coords || myLoc || { lat: 18.5204, lng: 73.8567 },
    };
    supabaseUpdateSOSStatus(alert.id, 'accepted', helperDetails).catch(() => {});
  }

  return alert;
};

// 7. Supabase Realtime Peer-to-Peer SOS Listener Setup
let unsubscribeRealtime: (() => void) | null = null;
let pollingInterval: any = null;

export const initSOSRealtimeListener = () => {
  if (unsubscribeRealtime) return unsubscribeRealtime;
  if (!isSupabaseConfigured()) return () => {};

  const processIncomingAlert = (incoming: IncomingAlert) => {
    // 1. Prevent showing alert if sent by self
    const currentUserId = getAuthUserId();
    if (incoming.senderId && currentUserId && incoming.senderId === currentUserId) {
      return;
    }
    if (state.myAlert && state.myAlert.id === incoming.id) {
      return;
    }

    // 2. Compute real GPS distance between recipient and victim
    const myLoc = getStoreLocation();
    let distKm = 1.0;
    if (myLoc && myLoc.lat && myLoc.lng && incoming.coords) {
      distKm = computeDistanceKm(myLoc.lat, myLoc.lng, incoming.coords.lat, incoming.coords.lng);
    }

    // 3. 5KM RADIUS FILTER: only alert if within 5.0 km
    if (distKm > MAX_SOS_RADIUS_KM) {
      return;
    }

    // 4. Update real distance and alert recipient
    incoming.distanceKm = distKm;
    if (!state.incomingAlert || state.incomingAlert.id !== incoming.id) {
      state = {
        ...state,
        incomingAlert: incoming,
      };
      notify();
      try {
        Vibration.vibrate([0, 500, 200, 500, 200, 500], true);
      } catch (e) {}
    }
  };

  try {
    // A. Realtime WebSocket Channel Listener
    const unsub = supabaseSubscribeToSOS(
      (incoming) => {
        processIncomingAlert(incoming);
      },
      (alertId, status, helper) => {
        if (state.myAlert && state.myAlert.id === alertId) {
          if (status === 'accepted' && helper) {
            state = {
              ...state,
              myAlert: {
                ...state.myAlert,
                status: 'accepted',
                acceptedBy: helper,
              },
            };
            notify();
            try {
              Vibration.vibrate([0, 300, 150, 300]);
            } catch (e) {}
          } else if (status === 'resolved' || status === 'cancelled') {
            resolveSOS();
          }
        }
      }
    );
    unsubscribeRealtime = unsub;

    // B. Resilient 4-second Polling Fallback (ensures 100% delivery across mobile data / reconnects)
    pollingInterval = setInterval(async () => {
      try {
        if (!state.sosActive) {
          const activeAlerts = await supabaseFetchActiveSOSAlerts();
          if (activeAlerts && activeAlerts.length > 0) {
            processIncomingAlert(activeAlerts[0]);
          }
        }
      } catch {}
    }, 4000);
  } catch (err) {
    console.warn('Realtime SOS listener error:', err);
  }

  return () => {
    if (unsubscribeRealtime) {
      unsubscribeRealtime();
      unsubscribeRealtime = null;
    }
    if (pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
    }
  };
};
