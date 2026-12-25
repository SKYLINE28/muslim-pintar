export interface CitySeed {
  geonameId: number;
  name: string;
  countryCode: string;
  countryName: string;
  admin1Name: string;
  latitude: number;
  longitude: number;
  timezoneIana: string;
}

export const DEFAULT_CITY_GEONAME_ID = 1642911; // Jakarta

/**
 * 48 curated Indonesian & global cities for 100% offline city selection.
 * Coordinates and IANA timezones sourced from standard public gazetteer references (GeoNames style).
 */
export const CITIES_SEED: readonly CitySeed[] = [
  // Indonesia (24)
  { geonameId: 1642911, name: 'Jakarta', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'DKI Jakarta', latitude: -6.2088, longitude: 106.8456, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1624917, name: 'Bandar Lampung', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Lampung', latitude: -5.3971, longitude: 105.2668, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1650357, name: 'Bandung', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Jawa Barat', latitude: -6.9175, longitude: 107.6191, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1625822, name: 'Surabaya', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Jawa Timur', latitude: -7.2575, longitude: 112.7521, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1621177, name: 'Yogyakarta', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'DI Yogyakarta', latitude: -7.7956, longitude: 110.3695, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1627896, name: 'Semarang', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Jawa Tengah', latitude: -6.9667, longitude: 110.4167, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1214520, name: 'Medan', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Sumatera Utara', latitude: 3.5952, longitude: 98.6722, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1622786, name: 'Makassar', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Sulawesi Selatan', latitude: -5.1477, longitude: 119.4327, timezoneIana: 'Asia/Makassar' },
  { geonameId: 1633070, name: 'Palembang', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Sumatera Selatan', latitude: -2.9761, longitude: 104.7754, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1645528, name: 'Denpasar', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Bali', latitude: -8.6705, longitude: 115.2126, timezoneIana: 'Asia/Makassar' },
  { geonameId: 1215502, name: 'Banda Aceh', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Aceh', latitude: 5.5483, longitude: 95.3238, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1633419, name: 'Padang', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Sumatera Barat', latitude: -0.9471, longitude: 100.4172, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1631761, name: 'Pekanbaru', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Riau', latitude: 0.5071, longitude: 101.4478, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1650527, name: 'Balikpapan', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Kalimantan Timur', latitude: -1.2379, longitude: 116.8529, timezoneIana: 'Asia/Makassar' },
  { geonameId: 1650213, name: 'Banjarmasin', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Kalimantan Selatan', latitude: -3.3186, longitude: 114.5944, timezoneIana: 'Asia/Makassar' },
  { geonameId: 1630789, name: 'Pontianak', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Kalimantan Barat', latitude: -0.0263, longitude: 109.3425, timezoneIana: 'Asia/Pontianak' },
  { geonameId: 1636544, name: 'Manado', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Sulawesi Utara', latitude: 1.4748, longitude: 124.8421, timezoneIana: 'Asia/Makassar' },
  { geonameId: 1636722, name: 'Malang', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Jawa Timur', latitude: -7.9666, longitude: 112.6326, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1625812, name: 'Surakarta (Solo)', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Jawa Tengah', latitude: -7.5755, longitude: 110.8243, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1648473, name: 'Bogor', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Jawa Barat', latitude: -6.5971, longitude: 106.806, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1645518, name: 'Depok', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Jawa Barat', latitude: -6.4025, longitude: 106.7942, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1625084, name: 'Tangerang', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Banten', latitude: -6.1783, longitude: 106.6319, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 1649378, name: 'Bekasi', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Jawa Barat', latitude: -6.2383, longitude: 106.9756, timezoneIana: 'Asia/Jakarta' },
  { geonameId: 2082600, name: 'Jayapura', countryCode: 'ID', countryName: 'Indonesia', admin1Name: 'Papua', latitude: -2.5916, longitude: 140.669, timezoneIana: 'Asia/Jayapura' },

  // Middle East & Holy Cities (6)
  { geonameId: 104515, name: 'Makkah', countryCode: 'SA', countryName: 'Saudi Arabia', admin1Name: 'Makkah Province', latitude: 21.4225, longitude: 39.8262, timezoneIana: 'Asia/Riyadh' },
  { geonameId: 109223, name: 'Madinah', countryCode: 'SA', countryName: 'Saudi Arabia', admin1Name: 'Al Madinah', latitude: 24.4672, longitude: 39.6112, timezoneIana: 'Asia/Riyadh' },
  { geonameId: 108410, name: 'Riyadh', countryCode: 'SA', countryName: 'Saudi Arabia', admin1Name: 'Riyadh', latitude: 24.7136, longitude: 46.6753, timezoneIana: 'Asia/Riyadh' },
  { geonameId: 292223, name: 'Dubai', countryCode: 'AE', countryName: 'United Arab Emirates', admin1Name: 'Dubai', latitude: 25.2048, longitude: 55.2708, timezoneIana: 'Asia/Dubai' },
  { geonameId: 290030, name: 'Doha', countryCode: 'QA', countryName: 'Qatar', admin1Name: 'Ad Dawhah', latitude: 25.2854, longitude: 51.531, timezoneIana: 'Asia/Qatar' },
  { geonameId: 360630, name: 'Cairo', countryCode: 'EG', countryName: 'Egypt', admin1Name: 'Cairo', latitude: 30.0444, longitude: 31.2357, timezoneIana: 'Africa/Cairo' },

  // Southeast Asia & East Asia (7)
  { geonameId: 1735161, name: 'Kuala Lumpur', countryCode: 'MY', countryName: 'Malaysia', admin1Name: 'Kuala Lumpur', latitude: 3.139, longitude: 101.6869, timezoneIana: 'Asia/Kuala_Lumpur' },
  { geonameId: 1880252, name: 'Singapore', countryCode: 'SG', countryName: 'Singapore', admin1Name: 'Singapore', latitude: 1.3521, longitude: 103.8198, timezoneIana: 'Asia/Singapore' },
  { geonameId: 1820906, name: 'Bandar Seri Begawan', countryCode: 'BN', countryName: 'Brunei', admin1Name: 'Brunei-Muara', latitude: 4.9031, longitude: 114.9398, timezoneIana: 'Asia/Brunei' },
  { geonameId: 1609350, name: 'Bangkok', countryCode: 'TH', countryName: 'Thailand', admin1Name: 'Bangkok', latitude: 13.7563, longitude: 100.5018, timezoneIana: 'Asia/Bangkok' },
  { geonameId: 1850147, name: 'Tokyo', countryCode: 'JP', countryName: 'Japan', admin1Name: 'Tokyo', latitude: 35.6762, longitude: 139.6503, timezoneIana: 'Asia/Tokyo' },
  { geonameId: 1835848, name: 'Seoul', countryCode: 'KR', countryName: 'South Korea', admin1Name: 'Seoul', latitude: 37.5665, longitude: 126.978, timezoneIana: 'Asia/Seoul' },
  { geonameId: 1701668, name: 'Manila', countryCode: 'PH', countryName: 'Philippines', admin1Name: 'Metro Manila', latitude: 14.5995, longitude: 120.9842, timezoneIana: 'Asia/Manila' },

  // Europe (5)
  { geonameId: 745044, name: 'Istanbul', countryCode: 'TR', countryName: 'Turkey', admin1Name: 'Istanbul', latitude: 41.0082, longitude: 28.9784, timezoneIana: 'Europe/Istanbul' },
  { geonameId: 2643743, name: 'London', countryCode: 'GB', countryName: 'United Kingdom', admin1Name: 'England', latitude: 51.5072, longitude: -0.1276, timezoneIana: 'Europe/London' },
  { geonameId: 2988507, name: 'Paris', countryCode: 'FR', countryName: 'France', admin1Name: 'Ile-de-France', latitude: 48.8566, longitude: 2.3522, timezoneIana: 'Europe/Paris' },
  { geonameId: 2950159, name: 'Berlin', countryCode: 'DE', countryName: 'Germany', admin1Name: 'Berlin', latitude: 52.52, longitude: 13.405, timezoneIana: 'Europe/Berlin' },
  { geonameId: 2759794, name: 'Amsterdam', countryCode: 'NL', countryName: 'Netherlands', admin1Name: 'North Holland', latitude: 52.3676, longitude: 4.9041, timezoneIana: 'Europe/Amsterdam' },

  // Americas & Oceania (6)
  { geonameId: 5128581, name: 'New York', countryCode: 'US', countryName: 'United States', admin1Name: 'New York', latitude: 40.7128, longitude: -74.006, timezoneIana: 'America/New_York' },
  { geonameId: 6167865, name: 'Toronto', countryCode: 'CA', countryName: 'Canada', admin1Name: 'Ontario', latitude: 43.6532, longitude: -79.3832, timezoneIana: 'America/Toronto' },
  { geonameId: 4887398, name: 'Chicago', countryCode: 'US', countryName: 'United States', admin1Name: 'Illinois', latitude: 41.8781, longitude: -87.6298, timezoneIana: 'America/Chicago' },
  { geonameId: 5368361, name: 'Los Angeles', countryCode: 'US', countryName: 'United States', admin1Name: 'California', latitude: 34.0522, longitude: -118.2437, timezoneIana: 'America/Los_Angeles' },
  { geonameId: 2147714, name: 'Sydney', countryCode: 'AU', countryName: 'Australia', admin1Name: 'New South Wales', latitude: -33.8688, longitude: 151.2093, timezoneIana: 'Australia/Sydney' },
  { geonameId: 2158177, name: 'Melbourne', countryCode: 'AU', countryName: 'Australia', admin1Name: 'Victoria', latitude: -37.8136, longitude: 144.9631, timezoneIana: 'Australia/Melbourne' },
] as const;

export function getDefaultCity(): CitySeed {
  return (
    CITIES_SEED.find((c) => c.geonameId === DEFAULT_CITY_GEONAME_ID) ??
    CITIES_SEED[0]
  );
}
