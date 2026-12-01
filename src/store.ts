import { useSyncExternalStore } from 'react';
import { VEHICLE, STATIONS, Station, USER_PROFILE } from './data';
import {
  isSupabaseConfigured,
  supabase,
  supabaseGetCurrentUser,
  supabaseFetchProfile,
  supabaseUpdateProfile,
  supabaseFetchVehicles,
  supabaseInsertVehicle,
  supabaseDeleteVehicle,
  supabaseSaveTrip,
  supabaseDeleteSavedTrip,
  supabaseFetchSavedTrips,
  supabaseSaveEmergencyContact,
  supabaseDeleteEmergencyContact,
  supabaseFetchEmergencyContacts,
  supabaseFetchSavedLocations,
} from './supabase';

export type Session = {
  stationId: string;
  connector: number;
  kw: number;
  price: number;
  soc: number;
  kwh: number;
  minutes: number;
};

export type Done = Session & {
  id: string;
  at: string;
  cost: number;
};

export type ActiveTrip = {
  id: string;
  originName: string;
  destName: string;
  totalDistanceKm: number;
  remainingKm: number;
  startingSoc: number;
  currentSoc: number;
  arrivalSoc: number;
  isSufficient: boolean;
  needsCharging: boolean;
  nextStopName?: string;
  chargeTimeMin?: number;
  startedAt: string;
  status: 'running' | 'completed' | 'stopped';
};

export type Vehicle = {
  id: string;
  name: string;
  make: string;
  model: string;
  year: number;
  batteryKwh: number;
  rangeKm: number;
  connectors: string[];
  image: string;
  regNumber?: string;
};

export type UserProfile = {
  name: string;
  email: string;
  phone: string;
  avatar: string;
  currentLocation: string;
  selectedConnector: string;
};

export type SavedLocation = {
  id: string;
  title: string;
  address: string;
  icon: string;
  lat: number;
  lng: number;
};

export type EmergencyContact = {
  id: string;
  name: string;
  phone: string;
  relation: string;
};

export type TowingService = {
  id: string;
  name: string;
  phone: string;
  serviceType: string;
  note?: string;
};

export type ServiceCentre = {
  id: string;
  name: string;
  phone: string;
  address: string;
  brand: string;
};

export type SavedTrip = {
  id: string;
  origin: string;
  destination: string;
  distanceKm: number;
  driveMin: number;
  kwhUsed: number;
  createdAt: string;
};

export type NotificationItem = {
  id: string;
  title: string;
  desc: string;
  time: string;
  read: boolean;
  type: 'offer' | 'charging' | 'alert' | 'system';
};

type State = {
  vehicles: Vehicle[];
  vehicle: Vehicle;
  userProfile: UserProfile;
  soc: number;
  session: Session | null;
  activeTrip: ActiveTrip | null;
  history: Done[];
  trips: any[];
  savedTrips: SavedTrip[];
  favs: string[];
  selectedCategory: string;
  activeFilter: 'recommended' | 'price' | 'kw';
  loc: { lat: number; lng: number };
  locReal: boolean;
  userAddress: string;
  liveStations: Station[];
  visitedStations: Station[];
  savedLocations: SavedLocation[];
  emergencyContacts: EmergencyContact[];
  towingServices: TowingService[];
  serviceCentres: ServiceCentre[];
  notifications: NotificationItem[];
  notifSettings: {
    pushAlerts: boolean;
    chargingDone: boolean;
    lowBatteryAlert: boolean;
    sosRadiusAlert: boolean;
  };
};

const DEFAULT_VEHICLES: Vehicle[] = [
  {
    id: 'v1',
    name: 'Primary Nexon EV',
    make: 'Tata',
    model: 'Nexon EV Max',
    year: 2024,
    batteryKwh: 40.5,
    rangeKm: 300,
    connectors: ['CCS2', 'Type 2'],
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
    regNumber: 'MH 12 EV 8899',
  },
  {
    id: 'v2',
    name: 'Family ZS EV',
    make: 'MG',
    model: 'ZS EV Excite',
    year: 2024,
    batteryKwh: 50.3,
    rangeKm: 461,
    connectors: ['CCS2', 'Type 2'],
    image: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80',
    regNumber: 'MH 14 EV 4420',
  },
  {
    id: 'v3',
    name: 'City XUV400',
    make: 'Mahindra',
    model: 'XUV400 EL Pro',
    year: 2024,
    batteryKwh: 39.4,
    rangeKm: 375,
    connectors: ['CCS2', 'Type 2'],
    image: 'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=800&q=80',
    regNumber: 'MH 02 EV 2024',
  },
];

let state: State = {
  vehicles: DEFAULT_VEHICLES,
  vehicle: DEFAULT_VEHICLES[0],
  userProfile: {
    name: USER_PROFILE.name || '',
    email: USER_PROFILE.email || '',
    phone: '',
    avatar: USER_PROFILE.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
    currentLocation: USER_PROFILE.currentLocation || 'Detecting Location...',
    selectedConnector: USER_PROFILE.selectedConnector || 'CCS2 · Fast DC 60 kW',
  },
  soc: 68,
  session: null,
  activeTrip: null,
  history: [],
  trips: [],
  savedTrips: [],
  favs: [],
  selectedCategory: 'all',
  activeFilter: 'recommended',
  loc: { lat: 18.5204, lng: 73.8567 },
  locReal: false,
  userAddress: 'Detecting GPS location...',
  liveStations: [...STATIONS],
  visitedStations: [],
  savedLocations: [],
  emergencyContacts: [],
  towingServices: [],
  serviceCentres: [],
  notifications: [
    {
      id: 'n1',
      title: 'Welcome to EvAtlas',
      desc: 'Smart EV Navigation, Verified Chargers & Realtime Emergency Mesh.',
      time: 'Just now',
      read: false,
      type: 'system',
    },
  ],
  notifSettings: {
    pushAlerts: true,
    chargingDone: true,
    lowBatteryAlert: true,
    sosRadiusAlert: true,
  },
};

const subscribers = new Set<() => void>();
let timer: any = null;

export const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  subscribers.forEach((fn) => fn());
};

export const useStore = () =>
  useSyncExternalStore(
    (notify) => {
      subscribers.add(notify);
      return () => subscribers.delete(notify);
    },
    () => state
  );

export const toggleFav = (stationId: string) => {
  const isFav = state.favs.includes(stationId);
  set({
    favs: isFav ? state.favs.filter((id) => id !== stationId) : [...state.favs, stationId],
  });
};

export const setSelectedCategory = (catId: string) => set({ selectedCategory: catId });
export const setActiveFilter = (filter: State['activeFilter']) => set({ activeFilter: filter });

export const setLiveStations = (stations: Station[]) => {
  set({ liveStations: stations });
};

export const setUserLocation = (loc: { lat: number; lng: number }, address?: string) => {
  set({
    loc,
    locReal: true,
    userAddress: address || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`,
  });
};

export const findStation = (id: string): Station | undefined => {
  return state.liveStations.find((s) => s.id === id) || STATIONS.find((s) => s.id === id);
};

// Active Supabase Auth User ID cache
let currentAuthUserId: string | null = null;

export const setAuthUserId = (id: string | null) => {
  currentAuthUserId = id;
};

export const getAuthUserId = () => currentAuthUserId;
export const getStoreLocation = () => state.loc;
export const getStoreUserProfile = () => state.userProfile;
export const getStoreVehicle = () => state.vehicle;
export const getStoreState = () => state;

// Synchronize store with Supabase on start or after login
export async function syncStoreWithSupabase() {
  if (!isSupabaseConfigured()) return;
  try {
    const user = await supabaseGetCurrentUser();
    if (user?.id) {
      currentAuthUserId = user.id;

      // Hydrate profile
      const prof = await supabaseFetchProfile(user.id);
      if (prof) {
        set({ userProfile: { ...state.userProfile, ...prof } });
      } else {
        set({
          userProfile: {
            ...state.userProfile,
            email: user.email || state.userProfile.email,
            name: user.user_metadata?.name || user.email?.split('@')[0] || state.userProfile.name,
          },
        });
      }

      // Hydrate vehicles
      const vehs = await supabaseFetchVehicles(user.id);
      if (vehs && vehs.length > 0) {
        set({ vehicles: vehs, vehicle: vehs[0] });
      }

      // Hydrate real saved trips from Supabase
      const trips = await supabaseFetchSavedTrips(user.id);
      if (trips && trips.length > 0) {
        set({ savedTrips: trips });
      } else {
        set({ savedTrips: [] });
      }

      // Hydrate real emergency contacts from Supabase
      const contacts = await supabaseFetchEmergencyContacts(user.id);
      if (contacts && contacts.length > 0) {
        set({ emergencyContacts: contacts });
      }

      // Hydrate real saved locations from Supabase
      const locs = await supabaseFetchSavedLocations(user.id);
      if (locs && locs.length > 0) {
        set({ savedLocations: locs });
      }
    }
  } catch (err) {
    console.warn('Store Supabase hydration warning:', err);
  }
}

// Profile & Vehicle Management
export const updateUserProfile = (patch: Partial<UserProfile>) => {
  set({ userProfile: { ...state.userProfile, ...patch } });
  if (isSupabaseConfigured() && currentAuthUserId) {
    supabaseUpdateProfile(currentAuthUserId, patch).catch(() => {});
  }
};

export const switchVehicle = (vehicleId: string) => {
  const found = state.vehicles.find((v) => v.id === vehicleId);
  if (found) {
    set({ vehicle: found });
  }
};

export const addVehicle = (vehicle: Vehicle) => {
  const updated = [...state.vehicles, vehicle];
  set({ vehicles: updated, vehicle });
  if (isSupabaseConfigured()) {
    supabaseInsertVehicle(vehicle, currentAuthUserId || undefined).catch(() => {});
  }
};

export const setVehicleOnRegister = (vehicle: Vehicle) => {
  set({ vehicles: [vehicle], vehicle });
  if (isSupabaseConfigured()) {
    supabaseInsertVehicle(vehicle, currentAuthUserId || undefined).catch(() => {});
  }
};

export const updateVehicle = (id: string, patch: Partial<Vehicle>) => {
  const updated = state.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v));
  const current = id === state.vehicle.id ? { ...state.vehicle, ...patch } : state.vehicle;
  set({ vehicles: updated, vehicle: current });
};

export const deleteVehicle = (id: string) => {
  if (state.vehicles.length <= 1) return; // Keep at least one
  const updated = state.vehicles.filter((v) => v.id !== id);
  const nextActive = id === state.vehicle.id ? updated[0] : state.vehicle;
  set({ vehicles: updated, vehicle: nextActive });
  if (isSupabaseConfigured()) {
    supabaseDeleteVehicle(id).catch(() => {});
  }
};

// Saved Locations
export const addSavedLocation = (loc: SavedLocation) => {
  set({ savedLocations: [loc, ...state.savedLocations] });
};

export const deleteSavedLocation = (id: string) => {
  set({ savedLocations: state.savedLocations.filter((l) => l.id !== id) });
};

// Emergency Contacts
export const addEmergencyContact = (contact: EmergencyContact) => {
  set({ emergencyContacts: [contact, ...state.emergencyContacts] });
  if (isSupabaseConfigured()) {
    supabaseSaveEmergencyContact(contact, currentAuthUserId || undefined).catch(() => {});
  }
};

export const deleteEmergencyContact = (id: string) => {
  set({ emergencyContacts: state.emergencyContacts.filter((c) => c.id !== id) });
  if (isSupabaseConfigured()) {
    supabaseDeleteEmergencyContact(id).catch(() => {});
  }
};

// 24/7 Towing Services & RSA
export const addTowingService = (service: TowingService) => {
  set({ towingServices: [service, ...state.towingServices] });
};

export const deleteTowingService = (id: string) => {
  set({ towingServices: state.towingServices.filter((s) => s.id !== id) });
};

// EV Authorised Service Centres
export const addServiceCentre = (centre: ServiceCentre) => {
  set({ serviceCentres: [centre, ...state.serviceCentres] });
};

export const deleteServiceCentre = (id: string) => {
  set({ serviceCentres: state.serviceCentres.filter((s) => s.id !== id) });
};

// Saved Trips
export const saveTrip = (trip: SavedTrip) => {
  set({ savedTrips: [trip, ...state.savedTrips] });
  if (isSupabaseConfigured()) {
    supabaseSaveTrip(trip, currentAuthUserId || undefined).catch(() => {});
  }
};

export const deleteSavedTrip = (id: string) => {
  set({ savedTrips: state.savedTrips.filter((t) => t.id !== id) });
  if (isSupabaseConfigured()) {
    supabaseDeleteSavedTrip(id).catch(() => {});
  }
};

// Notification Settings
export const updateNotifSettings = (patch: Partial<State['notifSettings']>) => {
  set({ notifSettings: { ...state.notifSettings, ...patch } });
};

// Charging Simulation
export function startCharging(stationId: string, connector: number) {
  if (state.session) return;
  const st = findStation(stationId) || STATIONS[0];
  const conn = st.connectors[connector] || st.connectors[0];
  const kw = Math.min(conn.kw || 50, 60);

  // Add to visited stations
  if (!state.visitedStations.some((v) => v.id === st.id)) {
    set({ visitedStations: [st, ...state.visitedStations] });
  }

  set({
    session: {
      stationId,
      connector,
      kw,
      price: st.price,
      soc: state.soc,
      kwh: 0,
      minutes: 0,
    },
  });

  timer = setInterval(() => {
    if (!state.session) return;
    const x = state.session;
    const add = kw / 60;
    const kwh = +(x.kwh + add).toFixed(2);
    const soc = Math.min(100, Math.round(x.soc + (add / state.vehicle.batteryKwh) * 100));

    set({
      session: { ...x, kwh, soc, minutes: x.minutes + 1 },
      soc,
    });

    if (soc >= 100) stopCharging();
  }, 1000);
}

export function stopCharging() {
  if (timer) clearInterval(timer);
  const x = state.session;
  if (!x) return;
  set({
    session: null,
    history: [
      {
        ...x,
        id: String(Date.now()),
        at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        cost: +(x.kwh * x.price).toFixed(2),
      },
      ...state.history,
    ],
  });
}

// Active Real Trip Tracking
export function startActiveTrip(trip: Omit<ActiveTrip, 'id' | 'remainingKm' | 'currentSoc' | 'startedAt' | 'status'>) {
  const initialTrip: ActiveTrip = {
    ...trip,
    id: `trip_${Date.now()}`,
    remainingKm: trip.totalDistanceKm,
    currentSoc: trip.startingSoc,
    startedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    status: 'running',
  };

  set({ activeTrip: initialTrip });
}

export function stopActiveTrip(completed = false) {
  if (!state.activeTrip) return;
  const t = state.activeTrip;
  set({
    activeTrip: null,
    trips: [
      {
        ...t,
        status: completed ? 'completed' : 'stopped',
        endedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...state.trips,
    ],
  });
}
