import { getSyntheticHospitals } from '../data/defaults';
import { Coordinates, Hospital } from '../types/emergency';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

interface OverpassElement {
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: {
    name?: string;
    amenity?: string;
    phone?: string;
    'contact:phone'?: string;
    'addr:street'?: string;
    'addr:housenumber'?: string;
  };
}

export interface HospitalQueryResult {
  hospitals: Hospital[];
  source: 'overpass' | 'synthetic';
  reason?: string;
}

export async function fetchNearestHospitals(coords: Coordinates): Promise<HospitalQueryResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      hospitals: getSyntheticHospitals(coords),
      source: 'synthetic',
      reason: 'Offline mode — showing synthetic fallback hospitals',
    };
  }

  const query = `[out:json][timeout:6];(node["amenity"~"hospital|clinic"](around:5000,${coords.lat},${coords.lng});way["amenity"~"hospital|clinic"](around:5000,${coords.lat},${coords.lng}););out center 15;`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5500);

  try {
    const response = await fetch(OVERPASS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Overpass HTTP ${response.status}`);
    }

    const data = (await response.json()) as { elements?: OverpassElement[] };
    const elements = data.elements ?? [];

    const mapped: Hospital[] = elements
      .map((el): Hospital | null => {
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        if (typeof lat !== 'number' || typeof lng !== 'number') return null;
        const name = el.tags?.name?.trim();
        if (!name) return null;

        const amenity = el.tags?.amenity;
        const street = [el.tags?.['addr:housenumber'], el.tags?.['addr:street']].filter(Boolean).join(' ');

        return {
          id: `osm-${el.id}`,
          name,
          type: amenity === 'clinic' ? 'Clinic' : 'Hospital',
          distanceKm: haversineKm(coords.lat, coords.lng, lat, lng),
          lat,
          lng,
          phone: el.tags?.phone || el.tags?.['contact:phone'] || '+1-555-0111',
          address: street || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          isSynthetic: false,
        };
      })
      .filter((h): h is Hospital => h !== null)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 3);

    if (mapped.length === 0) {
      return {
        hospitals: getSyntheticHospitals(coords),
        source: 'synthetic',
        reason: 'No OSM facilities within 5km — showing synthetic fallback hospitals',
      };
    }

    return { hospitals: mapped, source: 'overpass' };
  } catch {
    return {
      hospitals: getSyntheticHospitals(coords),
      source: 'synthetic',
      reason: 'Overpass API unavailable or rate-limited — showing synthetic fallback hospitals',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

