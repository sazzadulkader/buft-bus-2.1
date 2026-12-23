import type { Language, SightingTag, VehicleStatus } from './types';

export interface Translations {
  appName: string;
  campusName: string;
  campusAddress: string;
  refreshNow: string;
  syncing: string;
  tabFleet: string;
  tabNear: string;
  tabBoard: string;
  searchPlaceholder: string;
  filterAll: string;
  filterRunning: string;
  filterStopped: string;
  filterOffline: string;
  statusRunning: string;
  statusStopped: string;
  statusOffline: string;
  syncedLabel: string;
  liveFeedsHint: string;
  noSignalBannerTitle: string;
  noSignalBannerBody: string;
  openPortal: string;
  noMatchingBuses: string;
  clearFilters: string;
  speedUnit: string;
  toCampus: string;
  etaCampus: string;
  etaEstSuffix: string;
  lastUpdated: string;
  currentLocation: string;
  noLocationReported: string;
  heading: string;
  driver: string;
  callDriver: string;
  noDriverPhone: string;
  openQuickview: string;
  diagnosticNote: string;
  centerOnBus: string;
  close: string;
  fitFleet: string;
  centerCampus: string;
  locateMe: string;
  nearMeTitle: string;
  nearMeDesc: string;
  shareGps: string;
  updatingGps: string;
  gpsActive: string;
  gpsErrorDenied: string;
  gpsErrorUnavailable: string;
  closestBus: string;
  walkEstimate: string;
  noLiveBusesForNear: string;
  boardTitle: string;
  boardSubtitle: string;
  selectBus: string;
  allBusesOption: string;
  spotPlaceholder: string;
  notePlaceholder: string;
  authorPlaceholder: string;
  postSighting: string;
  posting: string;
  sightingPosted: string;
  sightingError: string;
  recentUpdates: string;
  officialRef: string;
  localOnlyHint: string;
  away: string;
  sinceLabel: string;
  darkMode: string;
  lightMode: string;
  toggleSheet: string;
  loadingFleet: string;
  networkError: string;
  retry: string;
  tags: Record<SightingTag, string>;
}

const EN: Translations = {
  appName: 'BUFT Bus Tracker',
  campusName: 'BUFT Campus',
  campusAddress: 'Nishatnagar, Turag, Dhaka 1230',
  refreshNow: 'Refresh',
  syncing: 'Syncing…',
  tabFleet: 'Fleet',
  tabNear: 'Near Me',
  tabBoard: 'Board',
  searchPlaceholder: 'Search bus, road, or driver…',
  filterAll: 'All',
  filterRunning: 'Running',
  filterStopped: 'Stopped',
  filterOffline: 'Offline',
  statusRunning: 'Running',
  statusStopped: 'Stopped',
  statusOffline: 'Offline',
  syncedLabel: 'Synced',
  liveFeedsHint: '25 live BongoIoT feeds',
  noSignalBannerTitle: 'No live GPS signal from BongoIoT yet',
  noSignalBannerBody:
    'Positions are never simulated. Open any bus card to check its sync status or launch the official Quickview directly.',
  openPortal: 'Official Portal',
  noMatchingBuses: 'No buses match this filter.',
  clearFilters: 'Clear filters',
  speedUnit: 'km/h',
  toCampus: 'To Campus',
  etaCampus: 'Est. ETA',
  etaEstSuffix: 'est.',
  lastUpdated: 'Updated',
  currentLocation: 'Location',
  noLocationReported: 'No live road address reported',
  heading: 'Heading',
  driver: 'Driver',
  callDriver: 'Call Driver',
  noDriverPhone: 'No driver phone provided',
  openQuickview: 'Open BongoIoT Quickview',
  diagnosticNote: 'Feed diagnostic',
  centerOnBus: 'Focus on map',
  close: 'Close',
  fitFleet: 'Fit all buses',
  centerCampus: 'BUFT Campus',
  locateMe: 'My location',
  nearMeTitle: 'Nearest Bus to You',
  nearMeDesc: 'Share your browser GPS to find the closest live BUFT bus and approximate walking distance.',
  shareGps: 'Share My Location',
  updatingGps: 'Locating…',
  gpsActive: 'GPS active',
  gpsErrorDenied: 'Location permission was denied. Enable GPS access in your browser settings.',
  gpsErrorUnavailable: 'Could not read your GPS position right now.',
  closestBus: 'Closest Live Bus',
  walkEstimate: 'walk',
  noLiveBusesForNear: 'No buses currently report valid live GPS coordinates to measure distance against.',
  boardTitle: 'Student Sightings & Notices',
  boardSubtitle: 'Share where you spotted a BUFT bus. Saved in memory and on your device.',
  selectBus: 'Bus',
  allBusesOption: 'All Buses / General Notice',
  spotPlaceholder: 'Spot or road (e.g. Uttara House Building)',
  notePlaceholder: 'Short update (optional, e.g. seats available, heavy traffic)',
  authorPlaceholder: 'Your name or dept (optional)',
  postSighting: 'Post Update',
  posting: 'Posting…',
  sightingPosted: 'Update shared to the board.',
  sightingError: 'Please enter a valid spot or road name.',
  recentUpdates: 'Recent Updates',
  officialRef: 'Official Tracking Portal',
  localOnlyHint: 'Also stored locally on this device so updates stay visible.',
  away: 'away',
  sinceLabel: 'Since',
  darkMode: 'Dark mode',
  lightMode: 'Light mode',
  toggleSheet: 'Toggle panel',
  loadingFleet: 'Syncing 25 BongoIoT feeds…',
  networkError: 'Unable to reach /api/fleet/live right now.',
  retry: 'Retry',
  tags: {
    moving: 'Moving',
    stopped: 'Stopped',
    crowded: 'Crowded',
    delay: 'Delayed',
    notice: 'Notice',
  },
};

const BN: Translations = {
  appName: 'বিইউএফটি বাস ট্র্যাকার',
  campusName: 'বিইউএফটি ক্যাম্পাস',
  campusAddress: 'নিশাত নগর, তুরাগ, ঢাকা ১২৩০',
  refreshNow: 'রিফ্রেশ',
  syncing: 'সিঙ্ক হচ্ছে…',
  tabFleet: 'বাস তালিকা',
  tabNear: 'আমার কাছে',
  tabBoard: 'বোর্ড',
  searchPlaceholder: 'বাস, রাস্তা বা ড্রাইভার খুঁজুন…',
  filterAll: 'সব',
  filterRunning: 'চলমান',
  filterStopped: 'থামানো',
  filterOffline: 'অফলাইন',
  statusRunning: 'চলমান',
  statusStopped: 'থামানো',
  statusOffline: 'অফলাইন',
  syncedLabel: 'আপডেট',
  liveFeedsHint: '২৫টি লাইভ BongoIoT ফিড',
  noSignalBannerTitle: 'BongoIoT থেকে এখনো লাইভ জিপিএস সিগন্যাল আসেনি',
  noSignalBannerBody:
    'কোনো ভুয়া অবস্থান দেখানো হয় না। যেকোনো বাসের কার্ড খুলে সিঙ্ক স্ট্যাটাস দেখুন বা সরাসরি Quickview লিংক খুলুন।',
  openPortal: 'অফিশিয়াল পোর্টাল',
  noMatchingBuses: 'এই ফিল্টারে কোনো বাস পাওয়া যায়নি।',
  clearFilters: 'ফিল্টার সরান',
  speedUnit: 'কিমি/ঘণ্টা',
  toCampus: 'ক্যাম্পাস দূরত্ব',
  etaCampus: 'আনুমানিক সময়',
  etaEstSuffix: 'আনুমানিক',
  lastUpdated: 'সর্বশেষ আপডেট',
  currentLocation: 'বর্তমান অবস্থান',
  noLocationReported: 'রাস্তার ঠিকানা পাওয়া যায়নি',
  heading: 'দিক',
  driver: 'চালক',
  callDriver: 'কল করুন',
  noDriverPhone: 'ড্রাইভারের নম্বর পাওয়া যায়নি',
  openQuickview: 'BongoIoT Quickview খুলুন',
  diagnosticNote: 'ফিড স্ট্যাটাস',
  centerOnBus: 'ম্যাপে দেখুন',
  close: 'বন্ধ করুন',
  fitFleet: 'সব বাস দেখুন',
  centerCampus: 'ক্যাম্পাস',
  locateMe: 'আমার অবস্থান',
  nearMeTitle: 'আপনার সবচেয়ে কাছের বাস',
  nearMeDesc: 'ব্রাউজার জিপিএস চালু করে সবচেয়ে কাছের লাইভ বিইউএফটি বাস ও দূরত্ব দেখুন।',
  shareGps: 'আমার লোকেশন দিন',
  updatingGps: 'খোঁজা হচ্ছে…',
  gpsActive: 'জিপিএস চালু',
  gpsErrorDenied: 'লোকেশন অনুমতি দেওয়া হয়নি। ব্রাউজার সেটিংস থেকে জিপিএস চালু করুন।',
  gpsErrorUnavailable: 'এই মুহূর্তে জিপিএস অবস্থান পড়া যায়নি।',
  closestBus: 'সবচেয়ে কাছের বাস',
  walkEstimate: 'হাঁটা',
  noLiveBusesForNear: 'দূরত্ব মাপার জন্য বর্তমানে কোনো বাসের বৈধ লাইভ জিপিএস নেই।',
  boardTitle: 'বাস সাইটিং ও নোটিশ বোর্ড',
  boardSubtitle: 'বাস কোথায় দেখেছেন তা সহপাঠীদের জানান।',
  selectBus: 'বাস',
  allBusesOption: 'সব বাস / সাধারণ নোটিশ',
  spotPlaceholder: 'স্থান বা রাস্তার নাম (যেমন: উত্তরা হাউজ বিল্ডিং)',
  notePlaceholder: 'সংক্ষিপ্ত তথ্য (ঐচ্ছিক, যেমন: সিট ফাঁকা আছে, জ্যাম)',
  authorPlaceholder: 'আপনার নাম বা বিভাগ (ঐচ্ছিক)',
  postSighting: 'পোস্ট করুন',
  posting: 'পোস্ট হচ্ছে…',
  sightingPosted: 'আপনার আপডেট বোর্ডে যোগ হয়েছে।',
  sightingError: 'অনুগ্রহ করে সঠিক স্থান বা রাস্তার নাম লিখুন।',
  recentUpdates: 'সাম্প্রতিক আপডেট',
  officialRef: 'অফিশিয়াল ট্র্যাকিং পোর্টাল',
  localOnlyHint: 'এই ডিভাইসেও সংরক্ষিত থাকে যাতে সহজে দেখা যায়।',
  away: 'দূরে',
  sinceLabel: 'সময়কাল',
  darkMode: 'ডার্ক মোড',
  lightMode: 'লাইট মোড',
  toggleSheet: 'প্যানেল টগল',
  loadingFleet: '২৫টি BongoIoT ফিড সিঙ্ক হচ্ছে…',
  networkError: 'এই মুহূর্তে /api/fleet/live থেকে ডেটা আনা যায়নি।',
  retry: 'আবার চেষ্টা করুন',
  tags: {
    moving: 'চলছে',
    stopped: 'থামানো',
    crowded: 'ভিড়',
    delay: 'বিলম্ব',
    notice: 'নোটিশ',
  },
};

export function getTranslations(lang: Language): Translations {
  return lang === 'bn' ? BN : EN;
}

export function getStatusLabel(status: VehicleStatus, t: Translations): string {
  if (status === 'active') return t.statusRunning;
  if (status === 'inactive') return t.statusStopped;
  return t.statusOffline;
}
