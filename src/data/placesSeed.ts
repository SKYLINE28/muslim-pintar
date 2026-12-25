import { haversineDistanceKm } from '../engines/prayerEngine';

export type PlaceCategory = 'mosque' | 'halal_restaurant';

export interface PlaceSeed {
  id: string;
  osmType: 'node' | 'way' | 'relation';
  osmId: number;
  category: PlaceCategory;
  name: string;
  cityKey: string;
  latitude: number;
  longitude: number;
  address: string;
  tags: Record<string, string>;
}

/**
 * Sample OSM-tagged mosques and halal restaurants for offline demonstration
 * and fallback when Overpass API is unreachable or rate-limited.
 */
export const PLACES_SEED: readonly PlaceSeed[] = [
  // Jakarta
  {
    id: 'way:100101',
    osmType: 'way',
    osmId: 100101,
    category: 'mosque',
    name: 'Masjid Istiqlal',
    cityKey: 'jakarta',
    latitude: -6.1702,
    longitude: 106.8314,
    address: 'Jl. Taman Wijaya Kusuma, Pasar Baru, Jakarta Pusat',
    tags: { amenity: 'place_of_worship', religion: 'muslim', denomination: 'sunni' },
  },
  {
    id: 'way:100102',
    osmType: 'way',
    osmId: 100102,
    category: 'mosque',
    name: 'Masjid Agung Sunda Kelapa',
    cityKey: 'jakarta',
    latitude: -6.2007,
    longitude: 106.8303,
    address: 'Jl. Taman Sunda Kelapa No.16, Menteng, Jakarta Pusat',
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'way:100103',
    osmType: 'way',
    osmId: 100103,
    category: 'mosque',
    name: 'Masjid Agung Al-Azhar',
    cityKey: 'jakarta',
    latitude: -6.2355,
    longitude: 106.7992,
    address: 'Jl. Sisingamangaraja, Kebayoran Baru, Jakarta Selatan',
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'node:200101',
    osmType: 'node',
    osmId: 200101,
    category: 'halal_restaurant',
    name: 'Warung Nusantara Menteng',
    cityKey: 'jakarta',
    latitude: -6.1972,
    longitude: 106.8371,
    address: 'Jl. H. Agus Salim, Menteng, Jakarta Pusat',
    tags: { amenity: 'restaurant', 'diet:halal': 'only', cuisine: 'indonesian' },
  },
  {
    id: 'node:200102',
    osmType: 'node',
    osmId: 200102,
    category: 'halal_restaurant',
    name: 'RM Padang Sederhana Thamrin',
    cityKey: 'jakarta',
    latitude: -6.1912,
    longitude: 106.8235,
    address: 'Jl. M.H. Thamrin, Jakarta Pusat',
    tags: { amenity: 'restaurant', 'diet:halal': 'yes', cuisine: 'padang' },
  },
  // Bandar Lampung
  {
    id: 'way:100201',
    osmType: 'way',
    osmId: 100201,
    category: 'mosque',
    name: 'Masjid Agung Al-Furqan',
    cityKey: 'bandar lampung',
    latitude: -5.4256,
    longitude: 105.2655,
    address: 'Jl. Diponegoro, Gulak Galik, Bandar Lampung',
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'way:100202',
    osmType: 'way',
    osmId: 100202,
    category: 'mosque',
    name: 'Masjid Al-Ikhlas Way Huwi',
    cityKey: 'bandar lampung',
    latitude: -5.3601,
    longitude: 105.3145,
    address: 'Jl. Terusan Ryacudu, Way Huwi, Lampung Selatan',
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'node:200201',
    osmType: 'node',
    osmId: 200201,
    category: 'halal_restaurant',
    name: 'Pindang Riu Way Halim',
    cityKey: 'bandar lampung',
    latitude: -5.3888,
    longitude: 105.2742,
    address: 'Jl. Sultan Agung, Way Halim, Bandar Lampung',
    tags: { amenity: 'restaurant', 'diet:halal': 'only', cuisine: 'indonesian' },
  },
  // Bandung
  {
    id: 'way:100301',
    osmType: 'way',
    osmId: 100301,
    category: 'mosque',
    name: 'Masjid Raya Bandung',
    cityKey: 'bandung',
    latitude: -6.9218,
    longitude: 107.606,
    address: 'Jl. Dalem Kaum No.14, Alun-Alun Bandung',
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'way:100302',
    osmType: 'way',
    osmId: 100302,
    category: 'mosque',
    name: 'Masjid Salman ITB',
    cityKey: 'bandung',
    latitude: -6.8935,
    longitude: 107.6114,
    address: 'Jl. Ganesa No.7, Coblong, Bandung',
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'node:200301',
    osmType: 'node',
    osmId: 200301,
    category: 'halal_restaurant',
    name: 'Dapur Sunda Dago',
    cityKey: 'bandung',
    latitude: -6.8972,
    longitude: 107.6134,
    address: 'Jl. Ir. H. Juanda, Coblong, Bandung',
    tags: { amenity: 'restaurant', 'diet:halal': 'only', cuisine: 'sundanese' },
  },
  // Surabaya
  {
    id: 'way:100401',
    osmType: 'way',
    osmId: 100401,
    category: 'mosque',
    name: 'Masjid Nasional Al-Akbar Surabaya',
    cityKey: 'surabaya',
    latitude: -7.3364,
    longitude: 112.7155,
    address: 'Jl. Masjid Al-Akbar Timur No.1, Pagesangan, Surabaya',
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'node:200401',
    osmType: 'node',
    osmId: 200401,
    category: 'halal_restaurant',
    name: 'Depot Rawon Timur Surabaya',
    cityKey: 'surabaya',
    latitude: -7.2654,
    longitude: 112.7521,
    address: 'Jl. Embong Malang, Genteng, Surabaya',
    tags: { amenity: 'restaurant', 'diet:halal': 'only', cuisine: 'javanese' },
  },
  // Kuala Lumpur
  {
    id: 'way:100501',
    osmType: 'way',
    osmId: 100501,
    category: 'mosque',
    name: 'Masjid Negara Malaysia',
    cityKey: 'kuala lumpur',
    latitude: 3.1419,
    longitude: 101.6917,
    address: 'Jalan Perdana, Tasik Perdana, Kuala Lumpur',
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'node:200501',
    osmType: 'node',
    osmId: 200501,
    category: 'halal_restaurant',
    name: 'Kafe Melayu Kampung Baru',
    cityKey: 'kuala lumpur',
    latitude: 3.1628,
    longitude: 101.7035,
    address: 'Jalan Raja Muda Musa, Kampung Baru, Kuala Lumpur',
    tags: { amenity: 'restaurant', 'diet:halal': 'only', cuisine: 'malay' },
  },
  // London
  {
    id: 'way:100601',
    osmType: 'way',
    osmId: 100601,
    category: 'mosque',
    name: 'London Central Mosque',
    cityKey: 'london',
    latitude: 51.5245,
    longitude: -0.1653,
    address: "146 Park Rd, Regent's Park, London NW8 7RG",
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'way:100602',
    osmType: 'way',
    osmId: 100602,
    category: 'mosque',
    name: 'East London Mosque',
    cityKey: 'london',
    latitude: 51.5176,
    longitude: -0.0656,
    address: '82–92 Whitechapel Rd, London E1 1JQ',
    tags: { amenity: 'place_of_worship', religion: 'muslim' },
  },
  {
    id: 'node:200601',
    osmType: 'node',
    osmId: 200601,
    category: 'halal_restaurant',
    name: 'Whitechapel Halal Kitchen',
    cityKey: 'london',
    latitude: 51.5186,
    longitude: -0.0642,
    address: 'Whitechapel Rd, Tower Hamlets, London',
    tags: { amenity: 'restaurant', 'diet:halal': 'only', cuisine: 'south_asian' },
  },
] as const;

export function calculatePlaceDistanceKm(
  originLat: number,
  originLng: number,
  place: Pick<PlaceSeed, 'latitude' | 'longitude'>,
): number {
  return haversineDistanceKm(originLat, originLng, place.latitude, place.longitude);
}

/**
 * Build an Overpass QL query for nearby mosques and/or halal restaurants
 * respecting OpenStreetMap ODbL community tags.
 */
export function buildOverpassQuery(
  latitude: number,
  longitude: number,
  radiusMeters = 5000,
  category: 'all' | PlaceCategory = 'all',
): string {
  const safeRadius = Math.max(500, Math.min(20000, Math.round(radiusMeters)));
  const lat = latitude.toFixed(5);
  const lng = longitude.toFixed(5);

  const clauses: string[] = [];
  if (category === 'all' || category === 'mosque') {
    clauses.push(`  nwr["amenity"="place_of_worship"]["religion"="muslim"](around:${safeRadius},${lat},${lng});`);
  }
  if (category === 'all' || category === 'halal_restaurant') {
    clauses.push(`  nwr["amenity"~"restaurant|cafe|fast_food"]["diet:halal"~"yes|only"](around:${safeRadius},${lat},${lng});`);
  }

  return [
    '[out:json][timeout:15];',
    '(',
    ...clauses,
    ');',
    'out center tags 60;',
  ].join('\n');
}
