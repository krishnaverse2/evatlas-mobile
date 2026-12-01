import { Linking } from 'react-native';
import * as Location from 'expo-location';
import { STATIONS, Station, km, avail, maxKw, VEHICLE } from './data';

export interface LocationPlace {
  name: string;
  formattedAddress: string;
  lat: number;
  lng: number;
  isCustom?: boolean;
}

export interface ChargingStopInfo {
  stationName: string;
  address: string;
  lat: number;
  lng: number;
  arriveSoc: number;
  departSoc: number;
  chargeTimeMin: number;
  kw: number;
  cost: number;
  stationId?: string;
}

export interface TripPlanResult {
  distanceKm: number;
  driveTimeMin: number;
  totalChargeTimeMin: number;
  totalTripTimeMin: number;
  consumedSoc: number;
  arrivalSoc: number;
  startingSoc: number;
  needsCharging: boolean;
  cost: number;
  stops: ChargingStopInfo[];
  kwhUsed: number;
  googleMapsUrl: string;
}

export const POPULAR_DESTINATIONS: LocationPlace[] = [
  { name: 'Mumbai', formattedAddress: 'Mumbai, Maharashtra, India', lat: 19.076, lng: 72.8777 },
  { name: 'Pune', formattedAddress: 'Pune, Maharashtra, India', lat: 18.5204, lng: 73.8567 },
  { name: 'Lonavala', formattedAddress: 'Lonavala, Expressway, Maharashtra', lat: 18.7481, lng: 73.4072 },
  { name: 'Mahabaleshwar', formattedAddress: 'Mahabaleshwar, Satara, Maharashtra', lat: 17.9237, lng: 73.6586 },
  { name: 'Nashik', formattedAddress: 'Nashik, Maharashtra, India', lat: 19.9975, lng: 73.7898 },
  { name: 'Kolhapur', formattedAddress: 'Kolhapur, Maharashtra, India', lat: 16.705, lng: 74.2433 },
  { name: 'Goa', formattedAddress: 'Panaji, Goa, India', lat: 15.4909, lng: 73.8278 },
  { name: 'Bengaluru', formattedAddress: 'Bengaluru, Karnataka, India', lat: 12.9716, lng: 77.5946 },
  { name: 'Hyderabad', formattedAddress: 'Hyderabad, Telangana, India', lat: 17.385, lng: 78.4867 },
  { name: 'Delhi', formattedAddress: 'New Delhi, Delhi, India', lat: 28.6139, lng: 77.209 },
  { name: 'Ahmedabad', formattedAddress: 'Ahmedabad, Gujarat, India', lat: 23.0225, lng: 72.5714 },
  { name: 'Jaipur', formattedAddress: 'Jaipur, Rajasthan, India', lat: 26.9124, lng: 75.7873 },
];

// Search for real valid locations using Photon (OSM) + Expo Location geocoding + Preset hubs
export async function searchPlaces(query: string): Promise<LocationPlace[]> {
  const q = query.trim();
  if (!q) return POPULAR_DESTINATIONS.slice(0, 6);

  const matchedPresets = POPULAR_DESTINATIONS.filter(
    (p) =>
      p.name.toLowerCase().includes(q.toLowerCase()) ||
      p.formattedAddress.toLowerCase().includes(q.toLowerCase())
  );

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data.features && data.features.length > 0) {
        const fetched: LocationPlace[] = data.features.map((f: any) => {
          const props = f.properties || {};
          const name = props.name || props.street || props.city || q;
          const addressParts = [
            props.name,
            props.street,
            props.city,
            props.state,
            props.country,
          ].filter(Boolean);
          const formattedAddress = addressParts.join(', ') || name;
          return {
            name,
            formattedAddress,
            lat: f.geometry.coordinates[1],
            lng: f.geometry.coordinates[0],
            isCustom: true,
          };
        });

        // Merge fetched results with presets
        const combined = [...fetched];
        for (const preset of matchedPresets) {
          if (!combined.some((c) => c.name.toLowerCase() === preset.name.toLowerCase())) {
            combined.push(preset);
          }
        }
        return combined.slice(0, 6);
      }
    }
  } catch (e) {
    // Network fallback
  }

  // Fallback to Expo Location geocoding if online geocoding has issue
  try {
    const geo = await Location.geocodeAsync(q);
    if (geo && geo.length > 0) {
      return [
        {
          name: q,
          formattedAddress: `${q}`,
          lat: geo[0].latitude,
          lng: geo[0].longitude,
          isCustom: true,
        },
        ...matchedPresets,
      ].slice(0, 6);
    }
  } catch (e) {}

  return matchedPresets.length > 0
    ? matchedPresets
    : [
        {
          name: q,
          formattedAddress: `${q}, India`,
          lat: 18.5204 + (Math.random() - 0.5) * 0.1,
          lng: 73.8567 + (Math.random() - 0.5) * 0.1,
          isCustom: true,
        },
      ];
}

// Calculate comprehensive EV route plan
export function calculateTripPlan(
  origin: LocationPlace,
  destination: LocationPlace,
  startingSoc: number,
  reserveBufferSoc: number = 15,
  vehicle: typeof VEHICLE = VEHICLE
): TripPlanResult {
  if (!destination?.name || !destination?.lat || destination.lat === 0 || !origin?.name) {
    return {
      distanceKm: 0,
      driveTimeMin: 0,
      totalChargeTimeMin: 0,
      totalTripTimeMin: 0,
      consumedSoc: 0,
      arrivalSoc: startingSoc,
      startingSoc,
      needsCharging: false,
      cost: 0,
      stops: [],
      kwhUsed: 0,
      googleMapsUrl: '',
    };
  }

  const ROAD_FACTOR = 1.3;
  const straightKm = km(origin, destination);
  const distanceKm = Math.max(1, Math.round(straightKm * ROAD_FACTOR));

  // Average driving speed ~ 65 km/h
  const driveTimeMin = Math.round((distanceKm / 65) * 60);

  // Energy consumption calculation
  const kwhPerKm = vehicle.batteryKwh / vehicle.rangeKm;
  const kwhUsed = +(distanceKm * kwhPerKm).toFixed(1);
  const consumedSoc = Math.round((distanceKm / vehicle.rangeKm) * 100);

  // Available battery range from starting SOC
  const availableRangeKm = Math.round((startingSoc / 100) * vehicle.rangeKm);
  const safeRangeKm = Math.round(((startingSoc - reserveBufferSoc) / 100) * vehicle.rangeKm);

  const stops: ChargingStopInfo[] = [];
  let totalChargeTimeMin = 0;
  let totalCost = 0;
  let arrivalSoc = startingSoc - consumedSoc;

  // Does the vehicle need charging?
  const needsCharging = arrivalSoc < reserveBufferSoc || distanceKm > safeRangeKm;

  if (needsCharging) {
    const singleLegSafeKm = Math.max(80, Math.round(((80 - reserveBufferSoc) / 100) * vehicle.rangeKm));
    const numStops = Math.max(1, Math.ceil((distanceKm - safeRangeKm) / singleLegSafeKm));

    // Look for online stations in corridor
    const availableStations = STATIONS.filter((s) => s.online && avail(s) > 0);

    for (let i = 1; i <= numStops; i++) {
      const stopProgressRatio = i / (numStops + 1);
      const stopLat = origin.lat + (destination.lat - origin.lat) * stopProgressRatio;
      const stopLng = origin.lng + (destination.lng - origin.lng) * stopProgressRatio;
      const targetPoint = { lat: stopLat, lng: stopLng };

      // Find closest station to this corridor waypoint
      const matchedStation = availableStations
        .map((st) => ({ st, dist: km(targetPoint, st) }))
        .sort((a, b) => a.dist - b.dist)[0]?.st;

      const stationName = matchedStation
        ? matchedStation.name
        : `Expressway Fast Hub ${i} (${Math.round(distanceKm * stopProgressRatio)} km)`;
      const address = matchedStation
        ? matchedStation.address
        : `National Highway Corridor Stop ${i}`;
      const kw = matchedStation ? maxKw(matchedStation) : 60;
      const price = matchedStation ? matchedStation.price : 18;

      const arriveSoc = Math.max(12, Math.round(reserveBufferSoc + 2));
      const departSoc = 80;
      const chargedPct = departSoc - arriveSoc;
      const kwhCharged = (chargedPct / 100) * vehicle.batteryKwh;
      const chargeTime = Math.round((kwhCharged / kw) * 60) + 5;
      const stopCost = Math.round(kwhCharged * price);

      totalChargeTimeMin += chargeTime;
      totalCost += stopCost;

      stops.push({
        stationName,
        address,
        lat: matchedStation ? matchedStation.lat : stopLat,
        lng: matchedStation ? matchedStation.lng : stopLng,
        arriveSoc,
        departSoc,
        chargeTimeMin: chargeTime,
        kw,
        cost: stopCost,
        stationId: matchedStation?.id,
      });
    }

    // Final arrival battery after last charge
    const lastLegKm = Math.round(distanceKm / (numStops + 1));
    const lastLegConsumed = Math.round((lastLegKm / vehicle.rangeKm) * 100);
    arrivalSoc = Math.max(reserveBufferSoc, 80 - lastLegConsumed);
  } else {
    arrivalSoc = Math.max(0, startingSoc - consumedSoc);
  }

  const totalTripTimeMin = driveTimeMin + totalChargeTimeMin;

  let googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    origin.formattedAddress || origin.name
  )}&destination=${encodeURIComponent(
    destination.formattedAddress || destination.name
  )}&travelmode=driving`;

  if (stops.length > 0) {
    const waypoints = stops.map((s) => encodeURIComponent(s.address || s.stationName)).join('|');
    googleMapsUrl += `&waypoints=${waypoints}`;
  }

  return {
    distanceKm,
    driveTimeMin,
    totalChargeTimeMin,
    totalTripTimeMin,
    consumedSoc,
    arrivalSoc,
    startingSoc,
    needsCharging,
    cost: totalCost,
    stops,
    kwhUsed,
    googleMapsUrl,
  };
}

// Open Google Maps navigation app with turn-by-turn driving directions
export function startGoogleMapsNavigation(
  origin: LocationPlace,
  destination: LocationPlace,
  stops?: ChargingStopInfo[]
) {
  let url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    origin.formattedAddress || origin.name
  )}&destination=${encodeURIComponent(
    destination.formattedAddress || destination.name
  )}&travelmode=driving`;

  if (stops && stops.length > 0) {
    const waypoints = stops
      .map((s) => encodeURIComponent(s.address ? `${s.stationName}, ${s.address}` : s.stationName))
      .join('|');
    url += `&waypoints=${waypoints}`;
  }

  Linking.openURL(url).catch((err) => {
    console.warn('Cannot open Google Maps app, opening in browser', err);
    Linking.openURL(
      `https://www.google.com/maps/dir/${encodeURIComponent(origin.name)}/${encodeURIComponent(
        destination.name
      )}`
    );
  });
}

// Open navigation to a specific EV charging stop
export function navigateToStation(stop: ChargingStopInfo) {
  const query = encodeURIComponent(`${stop.stationName}, ${stop.address}`);
  const url = `https://www.google.com/maps/search/?api=1&query=${query}`;
  Linking.openURL(url).catch(() => {
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lng}`);
  });
}
