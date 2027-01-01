/**
 * Complete 77 Districts of Nepal (All 7 Provinces) for nMiti Core.
 *
 * Self-contained offline coordinates (district headquarters), elevations, and
 * Nepali names. Enables exact sunrise/sunset, local Panchang, Saait, and
 * birth Lagna / Cina accuracy across every district in Nepal without network calls.
 *
 * @module data/nepal-districts
 */

import type { GlobalCity } from './global-cities';

export interface NepalDistrictCity extends GlobalCity {
  province:
    | 'Koshi'
    | 'Madhesh'
    | 'Bagmati'
    | 'Gandaki'
    | 'Lumbini'
    | 'Karnali'
    | 'Sudurpashchim';
  districtHq: string;
  nameNe: string;
}

const d = (
  id: string,
  name: string,
  nameNe: string,
  districtHq: string,
  province: NepalDistrictCity['province'],
  latDeg: number,
  lonDeg: number,
  elevationM: number
): NepalDistrictCity => ({
  id,
  name,
  nameNe,
  districtHq,
  province,
  country: 'Nepal',
  region: 'Nepal',
  latDeg,
  lonDeg,
  tzOffsetHours: 5.75,
  tzLabel: 'NPT',
  ianaTz: 'Asia/Kathmandu',
  elevationM,
});

export const NEPAL_77_DISTRICTS: readonly NepalDistrictCity[] = [
  // Koshi Province (14 districts)
  d('taplejung', 'Taplejung (Phungling)', 'ताप्लेजुङ', 'Phungling', 'Koshi', 27.3547, 87.6675, 1785),
  d('panchthar', 'Panchthar (Phidim)', 'पाँचथर', 'Phidim', 'Koshi', 27.1436, 87.7658, 1210),
  d('ilam', 'Ilam', 'इलाम', 'Ilam Bazaar', 'Koshi', 26.9094, 87.9261, 1208),
  d('jhapa', 'Jhapa (Bhadrapur)', 'झापा', 'Bhadrapur', 'Koshi', 26.5453, 88.0942, 93),
  d('biratnagar', 'Biratnagar (Morang)', 'मोरङ · विराटनगर', 'Biratnagar', 'Koshi', 26.4525, 87.2718, 72),
  d('dharan', 'Sunsari (Dharan / Inaruwa)', 'सुनसरी · धरान', 'Inaruwa / Dharan', 'Koshi', 26.8125, 87.2833, 349),
  d('dhankuta', 'Dhankuta', 'धनकुटा', 'Dhankuta', 'Koshi', 26.9833, 87.3333, 1185),
  d('terhathum', 'Terhathum (Myanglung)', 'तेह्रथुम', 'Myanglung', 'Koshi', 27.1258, 87.5397, 1520),
  d('sankhuwasabha', 'Sankhuwasabha (Khandbari)', 'संखुवासभा', 'Khandbari', 'Koshi', 27.3764, 87.2064, 1060),
  d('bhojpur', 'Bhojpur', 'भोजपुर', 'Bhojpur', 'Koshi', 27.1714, 87.0503, 1545),
  d('solukhumbu', 'Solukhumbu (Salleri)', 'सोलुखुम्बु', 'Salleri', 'Koshi', 27.5056, 86.5872, 2365),
  d('okhaldhunga', 'Okhaldhunga', 'ओखलढुंगा', 'Siddhicharan', 'Koshi', 27.3125, 86.5019, 1730),
  d('khotang', 'Khotang (Diktel)', 'खोटाङ', 'Diktel', 'Koshi', 27.2133, 86.7911, 1595),
  d('udayapur', 'Udayapur (Gaighat)', 'उदयपुर', 'Gaighat', 'Koshi', 26.7917, 86.6989, 145),

  // Madhesh Province (8 districts)
  d('saptari', 'Saptari (Rajbiraj)', 'सप्तरी', 'Rajbiraj', 'Madhesh', 26.5419, 86.7483, 80),
  d('siraha', 'Siraha', 'सिरहा', 'Siraha', 'Madhesh', 26.6542, 86.2089, 75),
  d('janakpur', 'Janakpur (Dhanusha)', 'धनुषा · जनकपुर', 'Janakpurdham', 'Madhesh', 26.7288, 85.925, 74),
  d('mahottari', 'Mahottari (Jaleshwar)', 'महोत्तरी', 'Jaleshwar', 'Madhesh', 26.6472, 85.8008, 63),
  d('sarlahi', 'Sarlahi (Malangwa)', 'सर्लाही', 'Malangwa', 'Madhesh', 26.8569, 85.5586, 78),
  d('rautahat', 'Rautahat (Gaur)', 'रौतहट', 'Gaur', 'Madhesh', 26.7644, 85.2783, 74),
  d('bara', 'Bara (Kalaiya)', 'बारा', 'Kalaiya', 'Madhesh', 27.0306, 85.0025, 92),
  d('parsa', 'Parsa (Birgunj)', 'पर्सा · वीरगन्ज', 'Birgunj', 'Madhesh', 27.0104, 84.8774, 86),

  // Bagmati Province (13 districts)
  d('dolakha', 'Dolakha (Charikot)', 'दोलखा', 'Charikot', 'Bagmati', 27.6694, 86.0469, 1980),
  d('sindhupalchok', 'Sindhupalchok (Chautara)', 'सिन्धुपाल्चोक', 'Chautara', 'Bagmati', 27.7722, 85.7131, 1418),
  d('rasuwa', 'Rasuwa (Dhunche)', 'रसुवा', 'Dhunche', 'Bagmati', 28.1119, 85.2947, 1960),
  d('dhading', 'Dhading (Dhading Besi)', 'धादिङ', 'Dhading Besi', 'Bagmati', 27.9136, 84.8925, 640),
  d('nuwakot', 'Nuwakot (Bidur)', 'नुवाकोट', 'Bidur', 'Bagmati', 27.9044, 85.1456, 580),
  d('kathmandu', 'Kathmandu', 'काठमाडौं', 'Kathmandu', 'Bagmati', 27.7172, 85.324, 1400),
  d('bhaktapur', 'Bhaktapur', 'भक्तपुर', 'Bhaktapur', 'Bagmati', 27.671, 85.4298, 1340),
  d('lalitpur', 'Lalitpur (Patan)', 'ललितपुर', 'Lalitpur', 'Bagmati', 27.6644, 85.3188, 1350),
  d('kavrepalanchok', 'Kavrepalanchok (Dhulikhel)', 'काभ्रेपलाञ्चोक', 'Dhulikhel', 'Bagmati', 27.6221, 85.5428, 1550),
  d('ramechhap', 'Ramechhap (Manthali)', 'रामेछाप', 'Manthali', 'Bagmati', 27.3944, 86.0619, 495),
  d('sindhuli', 'Sindhuli (Sindhulimadhi)', 'सिन्धुली', 'Kamalamai', 'Bagmati', 27.2133, 85.9219, 470),
  d('makwanpur', 'Makwanpur (Hetauda)', 'मकवानपुर · हेटौंडा', 'Hetauda', 'Bagmati', 27.4287, 85.0322, 465),
  d('chitwan', 'Chitwan (Bharatpur)', 'चितवन · भरतपुर', 'Bharatpur', 'Bagmati', 27.6766, 84.4359, 208),

  // Gandaki Province (11 districts)
  d('gorkha', 'Gorkha', 'गोरखा', 'Gorkha Bazaar', 'Gandaki', 28.0, 84.6333, 1135),
  d('lamjung', 'Lamjung (Besisahar)', 'लमजुङ', 'Besisahar', 'Gandaki', 28.2344, 84.3772, 760),
  d('tanahun', 'Tanahun (Damauli)', 'तनहुँ', 'Damauli', 'Gandaki', 27.9772, 84.2708, 358),
  d('syangja', 'Syangja (Putalibazar)', 'स्याङ्जा', 'Putalibazar', 'Gandaki', 28.0969, 83.8714, 850),
  d('pokhara', 'Pokhara (Kaski)', 'कास्की · पोखरा', 'Pokhara', 'Gandaki', 28.2096, 83.9856, 822),
  d('manang', 'Manang (Chame)', 'मनाङ', 'Chame', 'Gandaki', 28.5542, 84.2414, 2670),
  d('jomsom', 'Mustang (Jomsom)', 'मुस्ताङ · जोमसोम', 'Jomsom', 'Gandaki', 28.7805, 83.7229, 2743),
  d('myagdi', 'Myagdi (Beni)', 'म्याग्दी', 'Beni', 'Gandaki', 28.3472, 83.5625, 830),
  d('parbat', 'Parbat (Kusma)', 'पर्वत', 'Kusma', 'Gandaki', 28.2194, 83.6792, 895),
  d('baglung', 'Baglung', 'बागलुङ', 'Baglung', 'Gandaki', 28.2719, 83.5898, 985),
  d('nawalpur', 'Nawalpur (Kawasoti)', 'नवलपुर', 'Kawasoti', 'Gandaki', 27.6417, 84.1244, 178),

  // Lumbini Province (12 districts)
  d('parasi', 'Parasi (Ramgram)', 'परासी', 'Ramgram', 'Lumbini', 27.5306, 83.6725, 115),
  d('butwal', 'Rupandehi (Butwal / Bhairahawa)', 'रुपन्देही · बुटवल', 'Siddharthanagar', 'Lumbini', 27.7, 83.45, 183),
  d('lumbini', 'Kapilvastu / Lumbini (Taulihawa)', 'कपिलवस्तु · लुम्बिनी', 'Taulihawa', 'Lumbini', 27.4698, 83.2757, 150),
  d('palpa', 'Palpa (Tansen)', 'पाल्पा · तानसेन', 'Tansen', 'Lumbini', 27.8686, 83.5469, 1343),
  d('arghakhanchi', 'Arghakhanchi (Sandhikharka)', 'अर्घाखाँची', 'Sandhikharka', 'Lumbini', 27.9717, 83.1336, 970),
  d('gulmi', 'Gulmi (Tamghas)', 'गुल्मी', 'Tamghas', 'Lumbini', 28.0706, 83.2494, 1510),
  d('dang', 'Dang (Ghorahi / Tulsipur)', 'दाङ', 'Ghorahi', 'Lumbini', 28.0422, 82.4872, 701),
  d('nepalgunj', 'Banke (Nepalgunj)', 'बाँके · नेपालगन्ज', 'Nepalgunj', 'Lumbini', 28.05, 81.6167, 150),
  d('bardiya', 'Bardiya (Gulariya)', 'बर्दिया', 'Gulariya', 'Lumbini', 28.2108, 81.3458, 145),
  d('pyuthan', 'Pyuthan (Khalanga)', 'प्यूठान', 'Khalanga', 'Lumbini', 28.1014, 82.8669, 1270),
  d('rolpa', 'Rolpa (Liwang)', 'रोल्पा', 'Liwang', 'Lumbini', 28.3036, 82.6392, 1375),
  d('eastern-rukum', 'Eastern Rukum (Rukumkot)', 'पूर्वी रुकुम', 'Rukumkot', 'Lumbini', 28.6131, 82.6258, 1520),

  // Karnali Province (10 districts)
  d('western-rukum', 'Western Rukum (Musikot)', 'पश्चिम रुकुम', 'Musikot', 'Karnali', 28.6289, 82.4567, 1410),
  d('salyan', 'Salyan (Khalanga)', 'सल्यान', 'Khalanga', 'Karnali', 28.3747, 82.1642, 1480),
  d('surkhet', 'Surkhet (Birendranagar)', 'सुर्खेत', 'Birendranagar', 'Karnali', 28.6019, 81.6339, 680),
  d('dailekh', 'Dailekh', 'दैलेख', 'Narayan', 'Karnali', 28.8442, 81.7189, 1440),
  d('jajarkot', 'Jajarkot (Khalanga)', 'जाजरकोट', 'Khalanga', 'Karnali', 28.7022, 82.2039, 1265),
  d('dolpa', 'Dolpa (Dunai)', 'डोल्पा', 'Dunai', 'Karnali', 28.9531, 82.8936, 2090),
  d('jumla', 'Jumla (2,514m)', 'जुम्ला', 'Chandannath', 'Karnali', 29.2747, 82.1838, 2514),
  d('kalikot', 'Kalikot (Manma)', 'कालिकोट', 'Manma', 'Karnali', 29.1464, 81.6136, 1730),
  d('mugu', 'Mugu (Gamgadhi)', 'मुगु', 'Gamgadhi', 'Karnali', 29.5469, 82.1569, 2095),
  d('humla', 'Humla (Simikot)', 'हुम्ला', 'Simikot', 'Karnali', 29.9694, 81.8256, 2910),

  // Sudurpashchim Province (9 districts)
  d('bajura', 'Bajura (Martadi)', 'बाजुरा', 'Martadi', 'Sudurpashchim', 29.4525, 81.4719, 1590),
  d('bajhang', 'Bajhang (Chainpur)', 'बझाङ', 'Chainpur', 'Sudurpashchim', 29.5536, 81.1961, 1335),
  d('achham', 'Achham (Mangalsen)', 'अछाम', 'Mangalsen', 'Sudurpashchim', 29.1419, 81.2519, 1360),
  d('doti', 'Doti (Dipayal Silgadhi)', 'डोटी', 'Silgadhi', 'Sudurpashchim', 29.2611, 80.935, 1320),
  d('dhangadhi', 'Kailali (Dhangadhi)', 'कैलाली · धनगढी', 'Dhangadhi', 'Sudurpashchim', 28.6942, 80.5831, 186),
  d('kanchanpur', 'Kanchanpur (Mahendranagar)', 'कञ्चनपुर · महेन्द्रनगर', 'Bhimdatta', 'Sudurpashchim', 28.9639, 80.1778, 205),
  d('dadeldhura', 'Dadeldhura', 'डडेल्धुरा', 'Amargadhi', 'Sudurpashchim', 29.2981, 80.5858, 1845),
  d('baitadi', 'Baitadi (Dasharathchand)', 'बैतडी', 'Dasharathchand', 'Sudurpashchim', 29.5469, 80.4158, 1650),
  d('darchula', 'Darchula (Khalanga)', 'दार्चुला', 'Khalanga', 'Sudurpashchim', 30.0886, 80.5319, 920),
];
