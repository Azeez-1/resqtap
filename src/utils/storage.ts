import { DEFAULT_ICE_PROFILE } from '../data/defaults';
import { IceProfile, SosBroadcastMessage, SosIncident } from '../types/emergency';

export const ICE_PROFILE_KEY = 'resqtap_ice_profile';
export const INCIDENTS_KEY = 'resqtap_incidents';
export const BROADCAST_CHANNEL_NAME = 'resqtap_sos';

export function ensureDefaultIceProfile(): IceProfile {
  try {
    const raw = localStorage.getItem(ICE_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<IceProfile>;
      if (parsed && typeof parsed.name === 'string') {
        return {
          name: parsed.name || DEFAULT_ICE_PROFILE.name,
          bloodType: parsed.bloodType || DEFAULT_ICE_PROFILE.bloodType,
          allergies: parsed.allergies || DEFAULT_ICE_PROFILE.allergies,
          emergencyContact: parsed.emergencyContact || DEFAULT_ICE_PROFILE.emergencyContact,
        };
      }
    }
    localStorage.setItem(ICE_PROFILE_KEY, JSON.stringify(DEFAULT_ICE_PROFILE));
    return DEFAULT_ICE_PROFILE;
  } catch {
    return DEFAULT_ICE_PROFILE;
  }
}

export function saveIceProfile(profile: IceProfile): void {
  try {
    localStorage.setItem(ICE_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in restricted modes
  }
}

export function loadIncidents(): SosIncident[] {
  try {
    const raw = localStorage.getItem(INCIDENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveIncidents(incidents: SosIncident[]): void {
  try {
    localStorage.setItem(INCIDENTS_KEY, JSON.stringify(incidents.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertIncident(incident: SosIncident): SosIncident[] {
  const existing = loadIncidents();
  const idx = existing.findIndex((item) => item.id === incident.id);
  const next =
    idx >= 0
      ? existing.map((item) => (item.id === incident.id ? incident : item))
      : [incident, ...existing];
  saveIncidents(next);
  return next;
}

export function acknowledgeIncidentInStorage(incidentId: string, acknowledgedAt: string): SosIncident[] {
  const existing = loadIncidents();
  const next = existing.map((item) =>
    item.id === incidentId ? { ...item, acknowledged: true, acknowledgedAt } : item
  );
  saveIncidents(next);
  return next;
}

export function createSosChannel(): BroadcastChannel | null {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    return new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  }
  return null;
}

export function postSosBroadcast(channel: BroadcastChannel | null, message: SosBroadcastMessage): void {
  try {
    channel?.postMessage(message);
  } catch {
    // Channel may be closed
  }
}

