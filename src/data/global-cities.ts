/**
 * Owned Global Cities & World Map Vector Geometry for nMiti Core.
 *
 * 100% self-contained offline dataset — zero external map tile servers or APIs.
 * Combines all 77 Nepal districts (plus high-altitude mountain base points)
 * and 140+ major diaspora & global cities (220+ owned locations total across
 * 8 world regions), plus a validated `createCustomGlobalCity` factory for
 * pinning any arbitrary offline coordinates on Earth.
 *
 * @module data/global-cities
 */

import type { ObserverLocation } from '../types';
import { NEPAL_77_DISTRICTS } from './nepal-districts';

export type WorldRegion =
  | 'Nepal'
  | 'South Asia'
  | 'Middle East'
  | 'East & SE Asia'
  | 'Europe'
  | 'Africa'
  | 'Oceania'
  | 'Americas';

export interface GlobalCity extends ObserverLocation {
  country: string;
  region: WorldRegion;
  ianaTz: string;
  tzLabel: string;
  nameNe?: string;
  province?: string;
  /** Optional DST offset hours during Oct-Nov Dashain/Tihar window if applicable */
  autumnDstOffsetHours?: number;
  isCustom?: boolean;
}

const g = (
  id: string,
  name: string,
  country: string,
  region: WorldRegion,
  latDeg: number,
  lonDeg: number,
  tzOffsetHours: number,
  tzLabel: string,
  ianaTz: string,
  elevationM = 20,
  autumnDstOffsetHours?: number
): GlobalCity => ({
  id,
  name,
  country,
  region,
  latDeg,
  lonDeg,
  tzOffsetHours,
  tzLabel,
  ianaTz,
  elevationM,
  ...(autumnDstOffsetHours !== undefined ? { autumnDstOffsetHours } : {}),
});

const NEPAL_EXTRA_POINTS: readonly GlobalCity[] = [
  {
    id: 'ebc',
    name: 'Everest BC (5,364m)',
    nameNe: 'सगरमाथा आधार शिविर',
    country: 'Nepal',
    region: 'Nepal',
    province: 'Koshi',
    latDeg: 28.0026,
    lonDeg: 86.8528,
    tzOffsetHours: 5.75,
    tzLabel: 'NPT',
    ianaTz: 'Asia/Kathmandu',
    elevationM: 5364,
  },
];

const DIASPORA_GLOBAL_CITIES: readonly GlobalCity[] = [
  // South Asia (20)
  g('new-delhi', 'New Delhi', 'India', 'South Asia', 28.6139, 77.209, 5.5, 'IST', 'Asia/Kolkata', 216),
  g('varanasi', 'Varanasi', 'India', 'South Asia', 25.3176, 82.9739, 5.5, 'IST', 'Asia/Kolkata', 81),
  g('mumbai', 'Mumbai', 'India', 'South Asia', 19.076, 72.8777, 5.5, 'IST', 'Asia/Kolkata', 14),
  g('kolkata', 'Kolkata', 'India', 'South Asia', 22.5726, 88.3639, 5.5, 'IST', 'Asia/Kolkata', 9),
  g('bengaluru', 'Bengaluru', 'India', 'South Asia', 12.9716, 77.5946, 5.5, 'IST', 'Asia/Kolkata', 920),
  g('chennai', 'Chennai', 'India', 'South Asia', 13.0827, 80.2707, 5.5, 'IST', 'Asia/Kolkata', 6),
  g('hyderabad', 'Hyderabad', 'India', 'South Asia', 17.385, 78.4867, 5.5, 'IST', 'Asia/Kolkata', 542),
  g('pune', 'Pune', 'India', 'South Asia', 18.5204, 73.8567, 5.5, 'IST', 'Asia/Kolkata', 560),
  g('ahmedabad', 'Ahmedabad', 'India', 'South Asia', 23.0225, 72.5714, 5.5, 'IST', 'Asia/Kolkata', 53),
  g('jaipur', 'Jaipur', 'India', 'South Asia', 26.9124, 75.7873, 5.5, 'IST', 'Asia/Kolkata', 431),
  g('lucknow', 'Lucknow', 'India', 'South Asia', 26.8467, 80.9462, 5.5, 'IST', 'Asia/Kolkata', 123),
  g('patna', 'Patna', 'India', 'South Asia', 25.5941, 85.1376, 5.5, 'IST', 'Asia/Kolkata', 53),
  g('darjeeling', 'Darjeeling', 'India', 'South Asia', 27.041, 88.2663, 5.5, 'IST', 'Asia/Kolkata', 2042),
  g('gangtok', 'Gangtok (Sikkim)', 'India', 'South Asia', 27.3314, 88.6138, 5.5, 'IST', 'Asia/Kolkata', 1650),
  g('dehradun', 'Dehradun', 'India', 'South Asia', 30.3165, 78.0322, 5.5, 'IST', 'Asia/Kolkata', 640),
  g('guwahati', 'Guwahati', 'India', 'South Asia', 26.1445, 91.7362, 5.5, 'IST', 'Asia/Kolkata', 55),
  g('thimphu', 'Thimphu', 'Bhutan', 'South Asia', 27.4728, 89.639, 6, 'BTT', 'Asia/Thimphu', 2334),
  g('dhaka', 'Dhaka', 'Bangladesh', 'South Asia', 23.8103, 90.4125, 6, 'BST', 'Asia/Dhaka', 10),
  g('colombo', 'Colombo', 'Sri Lanka', 'South Asia', 6.9271, 79.8612, 5.5, 'SLST', 'Asia/Colombo', 5),
  g('karachi', 'Karachi', 'Pakistan', 'South Asia', 24.8607, 67.0011, 5, 'PKT', 'Asia/Karachi', 8),

  // Middle East (12)
  g('doha', 'Doha', 'Qatar', 'Middle East', 25.2854, 51.531, 3, 'AST', 'Asia/Qatar', 10),
  g('abu-dhabi', 'Abu Dhabi', 'UAE', 'Middle East', 24.4539, 54.3773, 4, 'GST', 'Asia/Dubai', 5),
  g('dubai', 'Dubai', 'UAE', 'Middle East', 25.2048, 55.2708, 4, 'GST', 'Asia/Dubai', 5),
  g('sharjah', 'Sharjah', 'UAE', 'Middle East', 25.3463, 55.4209, 4, 'GST', 'Asia/Dubai', 6),
  g('riyadh', 'Riyadh', 'Saudi Arabia', 'Middle East', 24.7136, 46.6753, 3, 'AST', 'Asia/Riyadh', 612),
  g('jeddah', 'Jeddah', 'Saudi Arabia', 'Middle East', 21.4858, 39.1925, 3, 'AST', 'Asia/Riyadh', 12),
  g('dammam', 'Dammam', 'Saudi Arabia', 'Middle East', 26.4207, 50.0888, 3, 'AST', 'Asia/Riyadh', 10),
  g('manama', 'Manama', 'Bahrain', 'Middle East', 26.2285, 50.586, 3, 'AST', 'Asia/Bahrain', 6),
  g('kuwait', 'Kuwait City', 'Kuwait', 'Middle East', 29.3759, 47.9774, 3, 'AST', 'Asia/Kuwait', 16),
  g('muscat', 'Muscat', 'Oman', 'Middle East', 23.588, 58.3829, 4, 'GST', 'Asia/Muscat', 15),
  g('amman', 'Amman', 'Jordan', 'Middle East', 31.9454, 35.9284, 3, 'EET', 'Asia/Amman', 773),
  g('tel-aviv', 'Tel Aviv', 'Israel', 'Middle East', 32.0853, 34.7818, 2, 'IST/IDT', 'Asia/Jerusalem', 15, 3),

  // East & Southeast Asia (22)
  g('tokyo', 'Tokyo (JST)', 'Japan', 'East & SE Asia', 35.6762, 139.6503, 9, 'JST', 'Asia/Tokyo', 40),
  g('osaka', 'Osaka', 'Japan', 'East & SE Asia', 34.6937, 135.5023, 9, 'JST', 'Asia/Tokyo', 20),
  g('nagoya', 'Nagoya', 'Japan', 'East & SE Asia', 35.1815, 136.9066, 9, 'JST', 'Asia/Tokyo', 15),
  g('fukuoka', 'Fukuoka', 'Japan', 'East & SE Asia', 33.5902, 130.4017, 9, 'JST', 'Asia/Tokyo', 10),
  g('sapporo', 'Sapporo', 'Japan', 'East & SE Asia', 43.0618, 141.3545, 9, 'JST', 'Asia/Tokyo', 26),
  g('seoul', 'Seoul', 'South Korea', 'East & SE Asia', 37.5665, 126.978, 9, 'KST', 'Asia/Seoul', 38),
  g('busan', 'Busan', 'South Korea', 'East & SE Asia', 35.1796, 129.0756, 9, 'KST', 'Asia/Seoul', 25),
  g('kuala-lumpur', 'Kuala Lumpur', 'Malaysia', 'East & SE Asia', 3.139, 101.6869, 8, 'MYT', 'Asia/Kuala_Lumpur', 66),
  g('penang', 'Penang', 'Malaysia', 'East & SE Asia', 5.4164, 100.3327, 8, 'MYT', 'Asia/Kuala_Lumpur', 12),
  g('johor-bahru', 'Johor Bahru', 'Malaysia', 'East & SE Asia', 1.4927, 103.7414, 8, 'MYT', 'Asia/Kuala_Lumpur', 18),
  g('singapore', 'Singapore', 'Singapore', 'East & SE Asia', 1.3521, 103.8198, 8, 'SGT', 'Asia/Singapore', 15),
  g('hong-kong', 'Hong Kong', 'Hong Kong', 'East & SE Asia', 22.3193, 114.1694, 8, 'HKT', 'Asia/Hong_Kong', 32),
  g('macau', 'Macau', 'Macau', 'East & SE Asia', 22.1987, 113.5439, 8, 'MOP', 'Asia/Macau', 12),
  g('bangkok', 'Bangkok', 'Thailand', 'East & SE Asia', 13.7563, 100.5018, 7, 'ICT', 'Asia/Bangkok', 2),
  g('chiang-mai', 'Chiang Mai', 'Thailand', 'East & SE Asia', 18.7883, 98.9853, 7, 'ICT', 'Asia/Bangkok', 310),
  g('beijing', 'Beijing', 'China', 'East & SE Asia', 39.9042, 116.4074, 8, 'CST', 'Asia/Shanghai', 43),
  g('shanghai', 'Shanghai', 'China', 'East & SE Asia', 31.2304, 121.4737, 8, 'CST', 'Asia/Shanghai', 4),
  g('guangzhou', 'Guangzhou', 'China', 'East & SE Asia', 23.1291, 113.2644, 8, 'CST', 'Asia/Shanghai', 21),
  g('taipei', 'Taipei', 'Taiwan', 'East & SE Asia', 25.033, 121.5654, 8, 'CST', 'Asia/Taipei', 10),
  g('jakarta', 'Jakarta', 'Indonesia', 'East & SE Asia', -6.2088, 106.8456, 7, 'WIB', 'Asia/Jakarta', 8),
  g('bali', 'Denpasar (Bali)', 'Indonesia', 'East & SE Asia', -8.6705, 115.2126, 8, 'WITA', 'Asia/Makassar', 10),
  g('manila', 'Manila', 'Philippines', 'East & SE Asia', 14.5995, 120.9842, 8, 'PHT', 'Asia/Manila', 16),

  // Europe & UK (30)
  g('london', 'London (UTC)', 'UK', 'Europe', 51.5074, -0.1278, 0, 'GMT/BST', 'Europe/London', 11, 1),
  g('manchester', 'Manchester', 'UK', 'Europe', 53.4808, -2.2426, 0, 'GMT/BST', 'Europe/London', 38, 1),
  g('birmingham', 'Birmingham', 'UK', 'Europe', 52.4862, -1.8904, 0, 'GMT/BST', 'Europe/London', 140, 1),
  g('aldershot', 'Aldershot / Farnborough', 'UK', 'Europe', 51.2484, -0.7559, 0, 'GMT/BST', 'Europe/London', 86, 1),
  g('edinburgh', 'Edinburgh', 'UK', 'Europe', 55.9533, -3.1883, 0, 'GMT/BST', 'Europe/London', 47, 1),
  g('dublin', 'Dublin', 'Ireland', 'Europe', 53.3498, -6.2603, 0, 'GMT/IST', 'Europe/Dublin', 20, 1),
  g('paris', 'Paris', 'France', 'Europe', 48.8566, 2.3522, 1, 'CET/CEST', 'Europe/Paris', 35, 2),
  g('lyon', 'Lyon', 'France', 'Europe', 45.764, 4.8357, 1, 'CET/CEST', 'Europe/Paris', 173, 2),
  g('lisbon', 'Lisbon', 'Portugal', 'Europe', 38.7223, -9.1393, 0, 'WET/WEST', 'Europe/Lisbon', 2, 1),
  g('porto', 'Porto', 'Portugal', 'Europe', 41.1579, -8.6291, 0, 'WET/WEST', 'Europe/Lisbon', 95, 1),
  g('madrid', 'Madrid', 'Spain', 'Europe', 40.4168, -3.7038, 1, 'CET/CEST', 'Europe/Madrid', 650, 2),
  g('barcelona', 'Barcelona', 'Spain', 'Europe', 41.3874, 2.1686, 1, 'CET/CEST', 'Europe/Madrid', 12, 2),
  g('berlin', 'Berlin', 'Germany', 'Europe', 52.52, 13.405, 1, 'CET/CEST', 'Europe/Berlin', 34, 2),
  g('munich', 'Munich', 'Germany', 'Europe', 48.1351, 11.582, 1, 'CET/CEST', 'Europe/Berlin', 519, 2),
  g('frankfurt', 'Frankfurt', 'Germany', 'Europe', 50.1109, 8.6821, 1, 'CET/CEST', 'Europe/Berlin', 112, 2),
  g('hamburg', 'Hamburg', 'Germany', 'Europe', 53.5511, 9.9937, 1, 'CET/CEST', 'Europe/Berlin', 6, 2),
  g('amsterdam', 'Amsterdam', 'Netherlands', 'Europe', 52.3676, 4.9041, 1, 'CET/CEST', 'Europe/Amsterdam', 2, 2),
  g('brussels', 'Brussels', 'Belgium', 'Europe', 50.8503, 4.3517, 1, 'CET/CEST', 'Europe/Brussels', 13, 2),
  g('geneva', 'Geneva', 'Switzerland', 'Europe', 46.2044, 6.1432, 1, 'CET/CEST', 'Europe/Zurich', 375, 2),
  g('zurich', 'Zurich', 'Switzerland', 'Europe', 47.3769, 8.5417, 1, 'CET/CEST', 'Europe/Zurich', 408, 2),
  g('vienna', 'Vienna', 'Austria', 'Europe', 48.2082, 16.3738, 1, 'CET/CEST', 'Europe/Vienna', 171, 2),
  g('rome', 'Rome', 'Italy', 'Europe', 41.9028, 12.4964, 1, 'CET/CEST', 'Europe/Rome', 21, 2),
  g('milan', 'Milan', 'Italy', 'Europe', 45.4642, 9.19, 1, 'CET/CEST', 'Europe/Rome', 120, 2),
  g('copenhagen', 'Copenhagen', 'Denmark', 'Europe', 55.6761, 12.5683, 1, 'CET/CEST', 'Europe/Copenhagen', 14, 2),
  g('oslo', 'Oslo', 'Norway', 'Europe', 59.9139, 10.7522, 1, 'CET/CEST', 'Europe/Oslo', 23, 2),
  g('stockholm', 'Stockholm', 'Sweden', 'Europe', 59.3293, 18.0686, 1, 'CET/CEST', 'Europe/Stockholm', 28, 2),
  g('helsinki', 'Helsinki', 'Finland', 'Europe', 60.1699, 24.9384, 2, 'EET/EEST', 'Europe/Helsinki', 17, 3),
  g('warsaw', 'Warsaw', 'Poland', 'Europe', 52.2297, 21.0122, 1, 'CET/CEST', 'Europe/Warsaw', 100, 2),
  g('prague', 'Prague', 'Czechia', 'Europe', 50.0755, 14.4378, 1, 'CET/CEST', 'Europe/Prague', 235, 2),
  g('athens', 'Athens', 'Greece', 'Europe', 37.9838, 23.7275, 2, 'EET/EEST', 'Europe/Athens', 70, 3),

  // Africa (10)
  g('cairo', 'Cairo', 'Egypt', 'Africa', 30.0444, 31.2357, 2, 'EET', 'Africa/Cairo', 23),
  g('nairobi', 'Nairobi', 'Kenya', 'Africa', -1.2921, 36.8219, 3, 'EAT', 'Africa/Nairobi', 1795),
  g('addis-ababa', 'Addis Ababa', 'Ethiopia', 'Africa', 9.032, 38.7469, 3, 'EAT', 'Africa/Addis_Ababa', 2355),
  g('dar-es-salaam', 'Dar es Salaam', 'Tanzania', 'Africa', -6.7924, 39.2083, 3, 'EAT', 'Africa/Dar_es_Salaam', 12),
  g('kampala', 'Kampala', 'Uganda', 'Africa', 0.3476, 32.5825, 3, 'EAT', 'Africa/Kampala', 1190),
  g('johannesburg', 'Johannesburg', 'South Africa', 'Africa', -26.2041, 28.0473, 2, 'SAST', 'Africa/Johannesburg', 1753),
  g('cape-town', 'Cape Town', 'South Africa', 'Africa', -33.9249, 18.4241, 2, 'SAST', 'Africa/Johannesburg', 25),
  g('lagos', 'Lagos', 'Nigeria', 'Africa', 6.5244, 3.3792, 1, 'WAT', 'Africa/Lagos', 41),
  g('accra', 'Accra', 'Ghana', 'Africa', 5.6037, -0.187, 0, 'GMT', 'Africa/Accra', 61),
  g('casablanca', 'Casablanca', 'Morocco', 'Africa', 33.5731, -7.5898, 1, 'WEST', 'Africa/Casablanca', 50),

  // Oceania (12)
  g('sydney', 'Sydney (AEST)', 'Australia', 'Oceania', -33.8688, 151.2093, 10, 'AEST/AEDT', 'Australia/Sydney', 58, 11),
  g('melbourne', 'Melbourne', 'Australia', 'Oceania', -37.8136, 144.9631, 10, 'AEST/AEDT', 'Australia/Melbourne', 31, 11),
  g('brisbane', 'Brisbane', 'Australia', 'Oceania', -27.4698, 153.0251, 10, 'AEST', 'Australia/Brisbane', 27),
  g('adelaide', 'Adelaide', 'Australia', 'Oceania', -34.9285, 138.6007, 9.5, 'ACST/ACDT', 'Australia/Adelaide', 50, 10.5),
  g('perth', 'Perth', 'Australia', 'Oceania', -31.9505, 115.8605, 8, 'AWST', 'Australia/Perth', 20),
  g('canberra', 'Canberra', 'Australia', 'Oceania', -35.2809, 149.13, 10, 'AEST/AEDT', 'Australia/Sydney', 578, 11),
  g('darwin', 'Darwin', 'Australia', 'Oceania', -12.4634, 130.8456, 9.5, 'ACST', 'Australia/Darwin', 30),
  g('hobart', 'Hobart', 'Australia', 'Oceania', -42.8821, 147.3272, 10, 'AEST/AEDT', 'Australia/Hobart', 17, 11),
  g('gold-coast', 'Gold Coast', 'Australia', 'Oceania', -28.0167, 153.4, 10, 'AEST', 'Australia/Brisbane', 10),
  g('auckland', 'Auckland', 'New Zealand', 'Oceania', -36.8485, 174.7633, 12, 'NZST/NZDT', 'Pacific/Auckland', 26, 13),
  g('wellington', 'Wellington', 'New Zealand', 'Oceania', -41.2865, 174.7762, 12, 'NZST/NZDT', 'Pacific/Auckland', 15, 13),
  g('christchurch', 'Christchurch', 'New Zealand', 'Oceania', -43.5321, 172.6362, 12, 'NZST/NZDT', 'Pacific/Auckland', 20, 13),

  // Americas (38)
  g('new-york', 'New York (EST)', 'USA', 'Americas', 40.7128, -74.006, -5, 'EST/EDT', 'America/New_York', 10, -4),
  g('washington-dc', 'Washington, D.C.', 'USA', 'Americas', 38.9072, -77.0369, -5, 'EST/EDT', 'America/New_York', 7, -4),
  g('baltimore', 'Baltimore', 'USA', 'Americas', 39.2904, -76.6122, -5, 'EST/EDT', 'America/New_York', 10, -4),
  g('boston', 'Boston', 'USA', 'Americas', 42.3601, -71.0589, -5, 'EST/EDT', 'America/New_York', 14, -4),
  g('philadelphia', 'Philadelphia', 'USA', 'Americas', 39.9526, -75.1652, -5, 'EST/EDT', 'America/New_York', 12, -4),
  g('pittsburgh', 'Pittsburgh', 'USA', 'Americas', 40.4406, -79.9959, -5, 'EST/EDT', 'America/New_York', 370, -4),
  g('atlanta', 'Atlanta', 'USA', 'Americas', 33.749, -84.388, -5, 'EST/EDT', 'America/New_York', 320, -4),
  g('miami', 'Miami', 'USA', 'Americas', 25.7617, -80.1918, -5, 'EST/EDT', 'America/New_York', 2, -4),
  g('charlotte', 'Charlotte', 'USA', 'Americas', 35.2271, -80.8431, -5, 'EST/EDT', 'America/New_York', 229, -4),
  g('columbus', 'Columbus (Ohio)', 'USA', 'Americas', 39.9612, -82.9988, -5, 'EST/EDT', 'America/New_York', 275, -4),
  g('cincinnati', 'Cincinnati', 'USA', 'Americas', 39.1031, -84.512, -5, 'EST/EDT', 'America/New_York', 147, -4),
  g('detroit', 'Detroit', 'USA', 'Americas', 42.3314, -83.0458, -5, 'EST/EDT', 'America/Detroit', 183, -4),
  g('chicago', 'Chicago', 'USA', 'Americas', 41.8781, -87.6298, -6, 'CST/CDT', 'America/Chicago', 181, -5),
  g('minneapolis', 'Minneapolis', 'USA', 'Americas', 44.9778, -93.265, -6, 'CST/CDT', 'America/Chicago', 260, -5),
  g('dallas', 'Dallas / Irving (Texas)', 'USA', 'Americas', 32.7767, -96.797, -6, 'CST/CDT', 'America/Chicago', 131, -5),
  g('houston', 'Houston', 'USA', 'Americas', 29.7604, -95.3698, -6, 'CST/CDT', 'America/Chicago', 15, -5),
  g('austin', 'Austin', 'USA', 'Americas', 30.2672, -97.7431, -6, 'CST/CDT', 'America/Chicago', 149, -5),
  g('denver', 'Denver / Boulder', 'USA', 'Americas', 39.7392, -104.9903, -7, 'MST/MDT', 'America/Denver', 1609, -6),
  g('phoenix', 'Phoenix', 'USA', 'Americas', 33.4484, -112.074, -7, 'MST', 'America/Phoenix', 331),
  g('salt-lake-city', 'Salt Lake City', 'USA', 'Americas', 40.7608, -111.891, -7, 'MST/MDT', 'America/Denver', 1288, -6),
  g('san-francisco', 'California (SF Bay)', 'USA', 'Americas', 37.7749, -122.4194, -8, 'PST/PDT', 'America/Los_Angeles', 16, -7),
  g('san-jose', 'San Jose / Silicon Valley', 'USA', 'Americas', 37.3382, -121.8863, -8, 'PST/PDT', 'America/Los_Angeles', 25, -7),
  g('los-angeles', 'Los Angeles', 'USA', 'Americas', 34.0522, -118.2437, -8, 'PST/PDT', 'America/Los_Angeles', 89, -7),
  g('san-diego', 'San Diego', 'USA', 'Americas', 32.7157, -117.1611, -8, 'PST/PDT', 'America/Los_Angeles', 19, -7),
  g('seattle', 'Seattle', 'USA', 'Americas', 47.6062, -122.3321, -8, 'PST/PDT', 'America/Los_Angeles', 56, -7),
  g('portland', 'Portland', 'USA', 'Americas', 45.5152, -122.6784, -8, 'PST/PDT', 'America/Los_Angeles', 15, -7),
  g('honolulu', 'Honolulu', 'USA', 'Americas', 21.3069, -157.8583, -10, 'HST', 'Pacific/Honolulu', 6),
  g('toronto', 'Toronto', 'Canada', 'Americas', 43.6532, -79.3832, -5, 'EST/EDT', 'America/Toronto', 76, -4),
  g('ottawa', 'Ottawa', 'Canada', 'Americas', 45.4215, -75.6972, -5, 'EST/EDT', 'America/Toronto', 70, -4),
  g('montreal', 'Montreal', 'Canada', 'Americas', 45.5017, -73.5673, -5, 'EST/EDT', 'America/Toronto', 36, -4),
  g('calgary', 'Calgary', 'Canada', 'Americas', 51.0447, -114.0719, -7, 'MST/MDT', 'America/Edmonton', 1045, -6),
  g('edmonton', 'Edmonton', 'Canada', 'Americas', 53.5461, -113.4938, -7, 'MST/MDT', 'America/Edmonton', 645, -6),
  g('vancouver', 'Vancouver', 'Canada', 'Americas', 49.2827, -123.1207, -8, 'PST/PDT', 'America/Vancouver', 2, -7),
  g('mexico-city', 'Mexico City', 'Mexico', 'Americas', 19.4326, -99.1332, -6, 'CST', 'America/Mexico_City', 2240),
  g('bogota', 'Bogota', 'Colombia', 'Americas', 4.711, -74.0721, -5, 'COT', 'America/Bogota', 2640),
  g('lima', 'Lima', 'Peru', 'Americas', -12.0464, -77.0428, -5, 'PET', 'America/Lima', 154),
  g('sao-paulo', 'Sao Paulo', 'Brazil', 'Americas', -23.5505, -46.6333, -3, 'BRT', 'America/Sao_Paulo', 760),
  g('buenos-aires', 'Buenos Aires', 'Argentina', 'Americas', -34.6037, -58.3816, -3, 'ART', 'America/Argentina/Buenos_Aires', 25),
];

export const GLOBAL_CITIES: readonly GlobalCity[] = [
  ...NEPAL_77_DISTRICTS,
  ...NEPAL_EXTRA_POINTS,
  ...DIASPORA_GLOBAL_CITIES,
];

/**
 * Self-contained owned equirectangular landmass polygons [lon, lat] for offline
 * SVG world mapping (no external tile servers or network requests).
 */
export interface WorldLandmass {
  id: string;
  name: string;
  coords: ReadonlyArray<readonly [number, number]>;
}

export const WORLD_LANDMASSES: readonly WorldLandmass[] = [
  {
    id: 'north-america',
    name: 'North America',
    coords: [
      [-168, 66], [-162, 55], [-152, 60], [-140, 59], [-130, 54], [-124, 48],
      [-124, 40], [-118, 33], [-110, 24], [-105, 20], [-96, 16], [-88, 14],
      [-83, 10], [-78, 9], [-83, 15], [-88, 21], [-97, 26], [-90, 29],
      [-82, 25], [-80, 31], [-75, 36], [-70, 42], [-66, 45], [-60, 46],
      [-55, 52], [-64, 60], [-78, 63], [-92, 69], [-115, 70], [-136, 70],
      [-156, 71], [-166, 68],
    ],
  },
  {
    id: 'greenland',
    name: 'Greenland',
    coords: [
      [-52, 60], [-43, 60], [-32, 68], [-20, 76], [-26, 82], [-52, 82],
      [-68, 76], [-56, 68],
    ],
  },
  {
    id: 'south-america',
    name: 'South America',
    coords: [
      [-78, 9], [-72, 11], [-62, 10], [-52, 4], [-48, -1], [-35, -6],
      [-38, -14], [-41, -22], [-48, -28], [-54, -34], [-62, -40], [-67, -50],
      [-68, -55], [-74, -52], [-74, -42], [-71, -30], [-70, -18], [-77, -12],
      [-81, -5], [-79, 2],
    ],
  },
  {
    id: 'europe',
    name: 'Europe',
    coords: [
      [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51], [8, 54], [9, 57],
      [5, 61], [14, 68], [28, 71], [42, 68], [58, 69], [60, 56], [48, 46],
      [38, 45], [29, 41], [23, 37], [16, 38], [12, 43], [8, 44], [3, 42],
      [-5, 36],
    ],
  },
  {
    id: 'uk-ireland',
    name: 'Great Britain & Ireland',
    coords: [
      [-6, 50], [-5, 55], [-6, 58], [-2, 58], [1, 53], [1, 51],
    ],
  },
  {
    id: 'africa',
    name: 'Africa',
    coords: [
      [-6, 35], [10, 37], [25, 32], [33, 31], [38, 22], [43, 12], [51, 12],
      [46, 2], [41, -5], [40, -15], [35, -25], [28, -33], [18, -34],
      [14, -22], [12, -6], [9, 4], [2, 6], [-8, 5], [-17, 15], [-17, 22],
      [-10, 30],
    ],
  },
  {
    id: 'madagascar',
    name: 'Madagascar',
    coords: [
      [49, -12], [50, -18], [47, -25], [44, -25], [44, -17],
    ],
  },
  {
    id: 'asia',
    name: 'Asia',
    coords: [
      [29, 41], [36, 37], [35, 31], [43, 13], [54, 17], [59, 22], [56, 26],
      [50, 29], [56, 27], [66, 25], [72, 20], [77, 8], [80, 14], [88, 22],
      [92, 20], [97, 16], [100, 13], [104, 2], [105, 10], [109, 13], [108, 21],
      [116, 23], [121, 30], [120, 37], [126, 35], [129, 38], [135, 44], [141, 52],
      [155, 59], [162, 60], [172, 65], [178, 67], [160, 70], [135, 72], [105, 76],
      [82, 73], [65, 70], [58, 69], [52, 52], [44, 42],
    ],
  },
  {
    id: 'japan',
    name: 'Japan',
    coords: [
      [130, 31], [135, 34], [140, 36], [142, 41], [145, 44], [141, 45],
      [138, 39], [133, 35],
    ],
  },
  {
    id: 'maritime-se-asia',
    name: 'Indonesia & Philippines',
    coords: [
      [96, 5], [105, -6], [114, -8], [118, -8], [116, 2], [110, 1], [104, -2],
    ],
  },
  {
    id: 'australia',
    name: 'Australia',
    coords: [
      [114, -22], [122, -17], [130, -12], [137, -12], [142, -11], [146, -18],
      [153, -26], [151, -34], [147, -38], [139, -36], [132, -32], [124, -34],
      [115, -34], [113, -26],
    ],
  },
  {
    id: 'new-zealand',
    name: 'New Zealand',
    coords: [
      [172, -35], [178, -38], [175, -42], [169, -46], [167, -45], [173, -40],
    ],
  },
];

export interface CustomCityInput {
  id?: string;
  name: string;
  country?: string;
  latDeg: number;
  lonDeg: number;
  tzOffsetHours: number;
  elevationM?: number;
  ianaTz?: string;
  tzLabel?: string;
}

/**
 * Create a validated custom offline observer city from arbitrary coordinates.
 */
export function createCustomGlobalCity(input: CustomCityInput): GlobalCity {
  const name = input.name.trim();
  if (!name) throw new Error('City name is required');
  if (!Number.isFinite(input.latDeg) || input.latDeg < -85 || input.latDeg > 85) {
    throw new Error('Latitude must be between -85 and +85 degrees');
  }
  if (!Number.isFinite(input.lonDeg) || input.lonDeg < -180 || input.lonDeg > 180) {
    throw new Error('Longitude must be between -180 and +180 degrees');
  }
  if (!Number.isFinite(input.tzOffsetHours) || input.tzOffsetHours < -12 || input.tzOffsetHours > 14) {
    throw new Error('UTC offset must be between -12 and +14 hours');
  }
  const elev = Number.isFinite(input.elevationM) ? Math.max(0, Math.min(8850, Number(input.elevationM))) : 100;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const id = input.id?.trim() || `custom-${slug || 'pin'}-${Math.round((input.latDeg + 90) * 100)}`;
  const region: WorldRegion =
    input.lonDeg < -30
      ? 'Americas'
      : input.lonDeg > 110 && input.latDeg < -10
        ? 'Oceania'
        : input.lonDeg >= 78 && input.lonDeg <= 91 && input.latDeg >= 25.5 && input.latDeg <= 31
          ? 'Nepal'
          : input.lonDeg >= 65 && input.lonDeg <= 97 && input.latDeg >= 5 && input.latDeg <= 36
            ? 'South Asia'
            : input.lonDeg >= 33 && input.lonDeg <= 64 && input.latDeg >= 12 && input.latDeg <= 40
              ? 'Middle East'
              : input.lonDeg >= -20 && input.lonDeg <= 55 && input.latDeg < 36
                ? 'Africa'
                : input.lonDeg >= -25 && input.lonDeg <= 60 && input.latDeg >= 35
                  ? 'Europe'
                  : 'East & SE Asia';

  const sign = input.tzOffsetHours >= 0 ? '+' : '-';
  const absH = Math.abs(input.tzOffsetHours);
  const hh = Math.floor(absH);
  const mm = Math.round((absH - hh) * 60);
  const tzLabel = input.tzLabel?.trim() || `UTC${sign}${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  return {
    id,
    name,
    country: input.country?.trim() || 'Custom Pin',
    region,
    latDeg: Number(input.latDeg.toFixed(4)),
    lonDeg: Number(input.lonDeg.toFixed(4)),
    tzOffsetHours: input.tzOffsetHours,
    tzLabel,
    ianaTz: input.ianaTz?.trim() || '',
    elevationM: elev,
    isCustom: true,
  };
}

/**
 * Search owned global cities + custom cities by name, country, province, or Nepali name.
 */
export function searchGlobalCities(
  query: string,
  extraCities: readonly GlobalCity[] = [],
  region?: WorldRegion | 'All'
): GlobalCity[] {
  const pool = [...extraCities, ...GLOBAL_CITIES];
  const q = query.trim().toLowerCase();
  return pool.filter((c) => {
    if (region && region !== 'All' && c.region !== region) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.country.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q) ||
      (c.province ? c.province.toLowerCase().includes(q) : false) ||
      (c.nameNe ? c.nameNe.includes(q) : false) ||
      c.id.includes(q)
    );
  });
}

/**
 * Resolve effective UTC offset hours for a global city on a given AD date.
 * Uses built-in IANA Intl timezone resolution when available in modern JS
 * runtimes, falling back deterministically to the city's standard offset.
 */
export function resolveCityUtcOffsetHours(
  city: Pick<GlobalCity, 'tzOffsetHours' | 'ianaTz'>,
  ad: { year: number; month: number; day: number },
  utcHour = 12
): number {
  if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function' && city.ianaTz) {
    try {
      const probe = new Date(Date.UTC(ad.year, ad.month - 1, ad.day, utcHour, 0, 0));
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: city.ianaTz,
        timeZoneName: 'shortOffset',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(probe);
      const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
      if (tzPart) {
        if (tzPart === 'GMT' || tzPart === 'UTC') return 0;
        const m = tzPart.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
        if (m) {
          const sign = m[1] === '-' ? -1 : 1;
          const hrs = Number(m[2]);
          const mins = Number(m[3] ?? '0');
          return sign * (hrs + mins / 60);
        }
      }
    } catch {
      // Fall back to static offset if runtime ICU lacks timezone
    }
  }
  return city.tzOffsetHours;
}

/**
 * Find a global city by ID (optionally checking custom cities first), falling back to Kathmandu.
 */
export function getGlobalCityById(
  id: string,
  extraCities: readonly GlobalCity[] = []
): GlobalCity {
  return (
    extraCities.find((c) => c.id === id) ??
    GLOBAL_CITIES.find((c) => c.id === id) ??
    GLOBAL_CITIES.find((c) => c.id === 'kathmandu') ??
    GLOBAL_CITIES[0]
  );
}

/**
 * Great-circle distance in kilometers between two WGS84 lat/lon points.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371.0088;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return R * c;
}

export interface NearestCityMatch {
  city: GlobalCity;
  distanceKm: number;
}

/**
 * Find the closest offline observer city to arbitrary WGS84 coordinates.
 * Validates coordinate bounds and checks custom cities alongside GLOBAL_CITIES.
 */
export function findNearestGlobalCity(
  latDeg: number,
  lonDeg: number,
  extraCities: readonly GlobalCity[] = []
): NearestCityMatch {
  if (!Number.isFinite(latDeg) || latDeg < -90 || latDeg > 90) {
    throw new Error('Latitude must be a finite number between -90 and 90.');
  }
  if (!Number.isFinite(lonDeg) || lonDeg < -180 || lonDeg > 180) {
    throw new Error('Longitude must be a finite number between -180 and 180.');
  }

  const pool = extraCities.length > 0 ? [...extraCities, ...GLOBAL_CITIES] : GLOBAL_CITIES;
  let best = pool[0];
  let bestDist = Infinity;

  for (const city of pool) {
    const dist = haversineDistanceKm(latDeg, lonDeg, city.latDeg, city.lonDeg);
    if (dist < bestDist) {
      bestDist = dist;
      best = city;
    }
  }

  return {
    city: best,
    distanceKm: Math.round(bestDist * 10) / 10,
  };
}

