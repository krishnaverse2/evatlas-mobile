import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import type { Vehicle, UserProfile, SavedTrip, SavedLocation, EmergencyContact } from './store';
import type { SOSAlert, IncomingAlert, HelperInfo, SOSType } from './sosStore';

// Complete auth session if web browser was opened
WebBrowser.maybeCompleteAuthSession();

// ============================================================================
// 1. SUPABASE CONFIGURATION
// ============================================================================
// Replace these with your live project credentials from:
// https://app.supabase.com -> Project Settings -> API
export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://hzgpvgzlgbdehupxtzwy.supabase.co';

export const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_KEY ||
  'sb_publishable_EI1aJoh-BfHE9YnxrpEOOg_wRpwV-ag';

// Check if valid credentials are provided
export const isSupabaseConfigured = (): boolean => {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    !SUPABASE_URL.includes('xyzcompany') &&
    SUPABASE_URL.startsWith('https://')
  );
};

// Safe storage adapter with Web & in-memory fallbacks
const memoryStorage: Record<string, string> = {};

const safeStorage = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return await AsyncStorage.getItem(key);
    } catch {
      return memoryStorage[key] || null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
      await AsyncStorage.setItem(key, value);
    } catch {
      memoryStorage[key] = value;
    }
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
      await AsyncStorage.removeItem(key);
    } catch {
      delete memoryStorage[key];
    }
  },
};

// Initialize Supabase Client
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: safeStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

// ============================================================================
// 1.1 LOCAL AUTH PERSISTENCE (Safe Multi-Layer Storage)
// ============================================================================
export type StoredAuthSession = {
  userId: string;
  email: string;
  name: string;
  phone?: string;
  lastLoginAt: string;
};

const LOCAL_SESSION_KEY = '@evatlas_auth_session';
const LAST_EMAIL_KEY = '@evatlas_last_email';

export async function saveLocalUserSession(session: StoredAuthSession): Promise<void> {
  try {
    await safeStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
    if (session.email) {
      await safeStorage.setItem(LAST_EMAIL_KEY, session.email);
    }
  } catch (err) {
    console.warn('Error saving local user session:', err);
  }
}

export async function loadLocalUserSession(): Promise<StoredAuthSession | null> {
  try {
    const raw = await safeStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function clearLocalUserSession(): Promise<void> {
  try {
    await safeStorage.removeItem(LOCAL_SESSION_KEY);
  } catch (err) {
    console.warn('Error clearing local user session:', err);
  }
}

export async function loadLastEmail(): Promise<string | null> {
  try {
    return await safeStorage.getItem(LAST_EMAIL_KEY);
  } catch {
    return null;
  }
}

// ============================================================================
// 2. AUTHENTICATION SERVICES
// ============================================================================

export async function supabaseSignUp(email: string, pass: string, name?: string, phone?: string) {
  if (!isSupabaseConfigured()) {
    return {
      data: {
        user: {
          id: 'mock-user-1',
          email,
          user_metadata: { name: name || email.split('@')[0], phone: phone || '' },
        } as any,
        session: null,
      },
      error: null,
    };
  }
  const res = await supabase.auth.signUp({
    email,
    password: pass,
    options: {
      data: {
        name: name || email.split('@')[0],
        phone: phone || '',
      },
    },
  });

  if (res.data.user) {
    // If Supabase returns identities: [], the user is already registered in Auth!
    if (Array.isArray(res.data.user.identities) && res.data.user.identities.length === 0) {
      return {
        data: { user: null, session: null },
        error: {
          name: 'AuthApiError',
          message: 'User already registered. Please switch to Sign In.',
          status: 400,
          code: 'user_already_exists',
        } as any,
      };
    }

    // Automatically initialize user profile row in database
    await supabase.from('profiles').upsert({
      id: res.data.user.id,
      name: name || email.split('@')[0],
      email,
      phone: phone || '',
    });
  }

  return res;
}

export async function supabaseSignIn(email: string, pass: string) {
  if (!isSupabaseConfigured()) {
    return {
      data: {
        user: {
          id: 'mock-user-1',
          email,
          user_metadata: { name: email.split('@')[0] },
        } as any,
        session: null,
      },
      error: null,
    };
  }
  return await supabase.auth.signInWithPassword({
    email,
    password: pass,
  });
}

export async function supabaseSignInWithGoogle() {
  if (!isSupabaseConfigured()) {
    return {
      data: {
        user: {
          id: 'mock-google-user',
          email: 'driver@gmail.com',
          user_metadata: {
            name: 'Google EV Driver',
            avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
          },
        } as any,
        session: {} as any,
      },
      error: null,
    };
  }

  try {
    const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';
    const redirectUrl = isWeb ? window.location.origin : Linking.createURL('/');

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        skipBrowserRedirect: true,
      },
    });

    if (error || !data?.url) {
      return { data: null, error: error || new Error('No OAuth URL returned from Supabase') };
    }

    // Pre-flight check: verify if the Google OAuth provider is enabled in Supabase GoTrue
    // before opening the browser/redirecting, preventing the raw JSON 400 error page
    try {
      const preflight = await fetch(data.url, { method: 'GET' });
      if (!preflight.ok) {
        const errJson = await preflight.json().catch(() => ({}));
        const errMsg = errJson.msg || errJson.message || errJson.error_description || '';
        const errCode = errJson.error_code || errJson.code || '';
        if (
          preflight.status === 400 ||
          errCode === 'validation_failed' ||
          errMsg.toLowerCase().includes('provider is not enabled') ||
          errMsg.toLowerCase().includes('unsupported provider')
        ) {
          return {
            data: null,
            error: {
              code: errCode || 'validation_failed',
              message: errMsg || 'Unsupported provider: provider is not enabled',
            },
          };
        }
      }
    } catch {
      // In case of CORS or offline in restricted environments, proceed with standard flow
    }

    if (isWeb) {
      window.location.assign(data.url);
      return { data, error: null };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);

    if (result.type === 'success' && result.url) {
      const parsed = Linking.parse(result.url);
      const fragment = result.url.split('#')[1] || '';
      const params = new URLSearchParams(fragment || result.url.split('?')[1] || '');

      // PKCE flow support (code exchange)
      const code = (params.get('code') || parsed.queryParams?.code) as string;
      if (code) {
        return await supabase.auth.exchangeCodeForSession(code);
      }

      // Implicit flow support (access_token & refresh_token)
      const accessToken = (params.get('access_token') || parsed.queryParams?.access_token) as string;
      const refreshToken = (params.get('refresh_token') || parsed.queryParams?.refresh_token) as string;

      if (accessToken && refreshToken) {
        return await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
      }
    }

    return { data: null, error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

export async function supabaseSignOut() {
  if (!isSupabaseConfigured()) return { error: null };
  return await supabase.auth.signOut();
}

export async function supabaseGetCurrentUser() {
  if (!isSupabaseConfigured()) return null;
  const { data } = await supabase.auth.getUser();
  return data.user;
}

// ============================================================================
// 3. VEHICLE FLEET MANAGEMENT
// ============================================================================

export async function supabaseFetchVehicles(userId?: string): Promise<Vehicle[] | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    let query = supabase.from('vehicles').select('*');
    if (userId) query = query.eq('user_id', userId);
    const { data, error } = await query;
    if (error || !data) return null;

    return data.map((row: any) => ({
      id: row.id,
      name: row.name || `${row.make} ${row.model}`,
      make: row.make,
      model: row.model,
      year: row.year || 2024,
      batteryKwh: Number(row.battery_kwh) || 45,
      rangeKm: Number(row.range_km) || 350,
      connectors: row.connectors || ['CCS2', 'Type 2'],
      image: row.image || 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
      regNumber: row.reg_number,
    }));
  } catch {
    return null;
  }
}

export async function supabaseInsertVehicle(v: Vehicle, userId?: string) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('vehicles').insert({
      id: v.id.startsWith('v_') ? undefined : v.id,
      user_id: userId,
      make: v.make,
      model: v.model,
      year: v.year,
      battery_kwh: v.batteryKwh,
      range_km: v.rangeKm,
      connectors: v.connectors,
      reg_number: v.regNumber,
      image: v.image,
    });
  } catch (err) {
    console.warn('Supabase vehicle insert warning:', err);
  }
}

export async function supabaseDeleteVehicle(vehicleId: string) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('vehicles').delete().eq('id', vehicleId);
  } catch (err) {
    console.warn('Supabase vehicle delete warning:', err);
  }
}

// ============================================================================
// 4. REALTIME PEER-TO-PEER SOS EMERGENCY NETWORK
// ============================================================================

export async function supabaseBroadcastSOS(alert: SOSAlert, userId?: string) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('sos_alerts').insert({
      id: alert.id,
      sender_id: userId,
      sender_name: alert.senderName,
      sender_vehicle: alert.senderVehicle,
      sender_phone: alert.senderPhone,
      type: alert.type,
      label: alert.label,
      note: alert.note,
      lat: alert.coords.lat,
      lng: alert.coords.lng,
      address: alert.address,
      status: 'broadcasting',
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Supabase SOS broadcast warning:', err);
  }
}

export async function supabaseUpdateSOSStatus(
  alertId: string,
  status: 'broadcasting' | 'accepted' | 'resolved' | 'cancelled',
  helper?: HelperInfo
) {
  if (!isSupabaseConfigured()) return;
  try {
    const payload: any = { status };
    if (helper) {
      payload.accepted_by_name = helper.name;
      payload.accepted_by_vehicle = helper.vehicle;
      payload.accepted_by_phone = helper.phone;
      payload.accepted_by_eta = helper.etaMins;
      payload.accepted_by_distance = helper.distanceKm;
    }
    await supabase.from('sos_alerts').update(payload).eq('id', alertId);
  } catch (err) {
    console.warn('Supabase SOS status update warning:', err);
  }
}

// Fetch active broadcasting alerts (used for initial sync & fallback polling)
export async function supabaseFetchActiveSOSAlerts(): Promise<IncomingAlert[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await supabase
      .from('sos_alerts')
      .select('*')
      .eq('status', 'broadcasting')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error || !data) return [];
    return data.map((row: any) => ({
      id: row.id,
      senderId: row.sender_id || undefined,
      senderName: row.sender_name || 'Nearby Driver',
      senderVehicle: row.sender_vehicle || 'EV Vehicle',
      senderPhone: row.sender_phone || '',
      type: (row.type as SOSType) || 'battery',
      label: row.label || 'Roadside Emergency',
      note: row.note || '',
      coords: { lat: Number(row.lat) || 18.52, lng: Number(row.lng) || 73.85 },
      address: row.address || 'Nearby Location',
      distanceKm: 0,
      createdAt: new Date(row.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }));
  } catch {
    return [];
  }
}

// Subscribe to live incoming emergency alerts from other nearby EV drivers
export function supabaseSubscribeToSOS(
  onNewAlert: (incoming: IncomingAlert) => void,
  onAlertStatusChanged?: (alertId: string, status: string, helper?: HelperInfo) => void
) {
  if (!isSupabaseConfigured()) return () => {};

  const channel = supabase
    .channel('public:sos_alerts')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'sos_alerts' },
      (payload: any) => {
        const row = payload.new;
        if (row && row.status === 'broadcasting') {
          const incoming: IncomingAlert = {
            id: row.id,
            senderId: row.sender_id || undefined,
            senderName: row.sender_name || 'Nearby Driver',
            senderVehicle: row.sender_vehicle || 'EV Vehicle',
            senderPhone: row.sender_phone || '',
            type: (row.type as SOSType) || 'battery',
            label: row.label || 'Roadside Emergency',
            note: row.note || '',
            coords: { lat: Number(row.lat) || 18.52, lng: Number(row.lng) || 73.85 },
            address: row.address || 'Nearby Location',
            distanceKm: 0,
            createdAt: new Date(row.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
          onNewAlert(incoming);
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'sos_alerts' },
      (payload: any) => {
        const row = payload.new;
        if (row && onAlertStatusChanged) {
          const helper: HelperInfo | undefined = row.accepted_by_name
            ? {
                name: row.accepted_by_name,
                vehicle: row.accepted_by_vehicle || 'Nearby EV',
                phone: row.accepted_by_phone || '',
                etaMins: row.accepted_by_eta || 5,
                distanceKm: row.accepted_by_distance || 1.5,
                coords: { lat: Number(row.lat), lng: Number(row.lng) },
              }
            : undefined;

          onAlertStatusChanged(row.id, row.status, helper);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ============================================================
// 5. USER PROFILE & SAVED DATA
// ============================================================

export async function supabaseFetchProfile(userId: string): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error || !data) return null;
    return {
      name: data.name || '',
      email: data.email || '',
      phone: data.phone || '',
      avatar: data.avatar_url || '',
      currentLocation: data.location || 'Pune, India',
      selectedConnector: data.selected_connector || 'CCS2 · Fast DC 60 kW',
    };
  } catch {
    return null;
  }
}

export async function supabaseUpdateProfile(userId: string, patch: Partial<UserProfile>) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('profiles').update({
      name: patch.name,
      email: patch.email,
      phone: patch.phone,
      avatar_url: patch.avatar,
    }).eq('id', userId);
  } catch (err) {
    console.warn('Supabase update profile warning:', err);
  }
}

// Saved Trips
export async function supabaseSaveTrip(trip: SavedTrip, userId?: string) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('saved_trips').insert({
      id: trip.id,
      user_id: userId,
      origin: trip.origin,
      destination: trip.destination,
      distance_km: trip.distanceKm,
      drive_min: trip.driveMin,
      kwh_used: trip.kwhUsed,
      created_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Supabase save trip warning:', err);
  }
}

export async function supabaseDeleteSavedTrip(tripId: string) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('saved_trips').delete().eq('id', tripId);
  } catch (err) {
    console.warn('Supabase delete trip warning:', err);
  }
}

export async function supabaseFetchSavedTrips(userId: string): Promise<SavedTrip[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await supabase
      .from('saved_trips')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row: any) => ({
      id: row.id,
      origin: row.origin,
      destination: row.destination,
      distanceKm: Number(row.distance_km) || 0,
      driveMin: Number(row.drive_min) || 0,
      kwhUsed: Number(row.kwh_used) || 0,
      createdAt: new Date(row.created_at || Date.now()).toLocaleDateString([], {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    }));
  } catch {
    return [];
  }
}

// Emergency Contacts
export async function supabaseSaveEmergencyContact(ct: EmergencyContact, userId?: string) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('emergency_contacts').insert({
      id: ct.id,
      user_id: userId,
      name: ct.name,
      phone: ct.phone,
      relation: ct.relation,
    });
  } catch (err) {
    console.warn('Supabase save contact warning:', err);
  }
}

export async function supabaseFetchEmergencyContacts(userId: string): Promise<EmergencyContact[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await supabase
      .from('emergency_contacts')
      .select('*')
      .eq('user_id', userId);

    if (error || !data) return [];
    return data.map((row: any) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      relation: row.relation || 'Contact',
    }));
  } catch {
    return [];
  }
}

export async function supabaseDeleteEmergencyContact(contactId: string) {
  if (!isSupabaseConfigured()) return;
  try {
    await supabase.from('emergency_contacts').delete().eq('id', contactId);
  } catch (err) {
    console.warn('Supabase delete contact warning:', err);
  }
}

export async function supabaseFetchSavedLocations(userId: string): Promise<SavedLocation[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await supabase
      .from('saved_locations')
      .select('*')
      .eq('user_id', userId);

    if (error || !data) return [];
    return data.map((row: any) => ({
      id: row.id,
      title: row.title,
      address: row.address,
      icon: row.icon || 'location',
      lat: Number(row.lat) || 18.52,
      lng: Number(row.lng) || 73.85,
    }));
  } catch {
    return [];
  }
}
