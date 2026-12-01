// EvAtlas EV Charging & Trip Planning Data
export type Connector = {
  type: 'CCS2' | 'Type 2' | 'CHAdeMO';
  kw: number;
  status: 'available' | 'occupied' | 'faulted';
};

export type Station = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  price: number;
  hours: string;
  online: boolean;
  connectors: Connector[];
  image?: string;
  gallery?: string[];
  rating?: number;
  reviews?: number;
  operator?: string;
  amenities?: string[];
};

const k = (type: Connector['type'], kw: number, status: Connector['status'] = 'available'): Connector => ({
  type,
  kw,
  status,
});

export const STATIONS: Station[] = [
  {
    id: 's1',
    name: 'Shivajinagar Hub',
    address: 'FC Road, Shivajinagar, Pune',
    lat: 18.5308,
    lng: 73.8475,
    price: 18,
    hours: '24 hours',
    online: true,
    rating: 4.9,
    reviews: 124,
    operator: 'Tata Power EZ Charge',
    image: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80',
    ],
    amenities: ['Coffee Shop', 'Restroom', 'Free Wi-Fi', '24/7 Security'],
    connectors: [k('CCS2', 60), k('CCS2', 60, 'occupied'), k('Type 2', 22)],
  },
  {
    id: 's2',
    name: 'Hinjewadi Phase 1 Charge',
    address: 'Rajiv Gandhi IT Park, Hinjewadi, Pune',
    lat: 18.5912,
    lng: 73.7389,
    price: 16,
    hours: '06:00–23:00',
    online: true,
    rating: 4.8,
    reviews: 98,
    operator: 'Jio-bp pulse',
    image: 'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80',
    ],
    amenities: ['Food Court', 'ATM', 'Covered Parking'],
    connectors: [k('CCS2', 120, 'occupied'), k('CCS2', 120, 'occupied'), k('Type 2', 22, 'occupied')],
  },
  {
    id: 's3',
    name: 'Kothrud Charge Point',
    address: 'Paud Road, Kothrud, Pune',
    lat: 18.5074,
    lng: 73.8077,
    price: 15,
    hours: '24 hours',
    online: true,
    rating: 4.7,
    reviews: 64,
    operator: 'Kothrud EcoStation',
    image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80',
    ],
    amenities: ['Convenience Store', 'Air Pump'],
    connectors: [k('Type 2', 22), k('Type 2', 22, 'occupied')],
  },
  {
    id: 's4',
    name: 'Viman Nagar Fast Charge',
    address: 'Nagar Road, Viman Nagar, Pune',
    lat: 18.5679,
    lng: 73.9143,
    price: 19,
    hours: '24 hours',
    online: true,
    rating: 4.9,
    reviews: 142,
    operator: 'Statiq Hub',
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
    ],
    amenities: ['Mall Access', 'Restaurant', 'Washroom'],
    connectors: [k('CCS2', 60), k('CHAdeMO', 50)],
  },
  {
    id: 's5',
    name: 'Hadapsar Station',
    address: 'Solapur Road, Hadapsar, Pune',
    lat: 18.5089,
    lng: 73.926,
    price: 15,
    hours: '07:00–22:00',
    online: false,
    rating: 4.2,
    reviews: 31,
    operator: 'Mahavitaran EV',
    image: 'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=800&q=80',
    ],
    amenities: ['Maintenance Bay'],
    connectors: [k('CCS2', 30, 'faulted')],
  },
  {
    id: 's6',
    name: 'Lonavala Highway Plaza',
    address: 'Pune–Mumbai Expressway, Lonavala',
    lat: 18.7546,
    lng: 73.4062,
    price: 22,
    hours: '24 hours',
    online: true,
    rating: 4.9,
    reviews: 215,
    operator: 'Tata Power Highway Ultra',
    image: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
    ],
    amenities: ['Food Mall', 'Cafe Coffee Day', 'McDonalds', 'Clean Restrooms'],
    connectors: [k('CCS2', 120), k('CCS2', 120), k('Type 2', 22)],
  },
  {
    id: 's7',
    name: 'Khalapur Food Mall Charger',
    address: 'Expressway, Khalapur',
    lat: 18.8,
    lng: 73.2833,
    price: 21,
    hours: '24 hours',
    online: true,
    rating: 4.8,
    reviews: 180,
    operator: 'Jio-bp pulse Expressway',
    image: 'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1558441719-8b489c63f7d1?auto=format&fit=crop&w=800&q=80',
    ],
    amenities: ['Starbucks', 'Food Court', 'Restrooms'],
    connectors: [k('CCS2', 60), k('CCS2', 60, 'occupied')],
  },
  {
    id: 's8',
    name: 'Panvel Fast Charge',
    address: 'Sion–Panvel Hwy, Panvel',
    lat: 18.9894,
    lng: 73.1175,
    price: 20,
    hours: '24 hours',
    online: true,
    rating: 4.7,
    reviews: 110,
    operator: 'Adani TotalEnergies',
    image: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=1000&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=800&q=80',
    ],
    amenities: ['24/7 Mart', 'Tyre Pressure Check'],
    connectors: [k('CCS2', 60), k('CCS2', 60)],
  },
];

export const PLACES: Record<string, { lat: number; lng: number }> = {
  Pune: { lat: 18.5204, lng: 73.8567 },
  Lonavala: { lat: 18.7481, lng: 73.4072 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Nashik: { lat: 19.9975, lng: 73.7898 },
  Kolhapur: { lat: 16.705, lng: 74.2433 },
};

export const VEHICLE = {
  name: 'My EV',
  make: 'Tata',
  model: 'Nexon EV',
  year: 2024,
  batteryKwh: 40.5,
  rangeKm: 300,
  connectors: ['CCS2', 'Type 2'],
  image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
};

export const CATEGORIES = [
  { id: 'all', name: 'All Hubs', count: '8 stations', icon: 'grid' },
  { id: 'fast', name: 'Fast DC', count: '120 kW', icon: 'flash' },
  { id: 'ac', name: 'Type 2 AC', count: '22 kW', icon: 'car-outline' },
  { id: 'highway', name: 'Highway', count: 'Expressway', icon: 'navigate' },
];

export const SPECIAL_OFFER = {
  tag: 'SPECIAL OFFER',
  badge: 'Limited time',
  title: 'Charge Smart\nDrive Further',
  subtitle: 'Get up to 25% off on off-peak highway charging.',
  image: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1000&q=80',
};

export const USER_PROFILE = {
  name: '',
  email: '',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
  currentLocation: 'Detecting Location...',
  selectedConnector: 'CCS2 · Fast DC 60 kW',
};

export const status = (s: Station) => {
  if (!s.online) return { key: 'offline', label: 'Offline', color: '#8A9094' } as const;
  const a = s.connectors.filter((x) => x.status === 'available').length;
  if (a === 0) return { key: 'full', label: 'All in use', color: '#FF3B30' } as const;
  if (a <= 1 && s.connectors.length > 2) return { key: 'limited', label: 'Limited', color: '#E8A317' } as const;
  return { key: 'ok', label: 'Available', color: '#12B76A' } as const;
};

export const maxKw = (s: Station) => Math.max(...s.connectors.map((x) => x.kw));
export const avail = (s: Station) => s.connectors.filter((x) => x.status === 'available').length;

export const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const R = 6371;
  const t = (x: number) => (x * Math.PI) / 180;
  const dLa = t(b.lat - a.lat);
  const dLo = t(b.lng - a.lng);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
