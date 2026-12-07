import { Coordinates, EventType, Hospital, IceProfile, SosIncident, SurvivalStep } from '../types/emergency';

export const DEFAULT_ICE_PROFILE: IceProfile = {
  name: 'Jordan Taylor (Sample Profile)',
  bloodType: 'O+',
  allergies: 'Penicillin',
  emergencyContact: '+1-555-0199',
};

export const SYNTHETIC_DEMO_COORDS: Coordinates = {
  lat: 37.7749,
  lng: -122.4194,
  accuracy: 12,
  isSynthetic: true,
  label: 'Synthetic Demo Location (San Francisco, CA)',
};

export const EVENT_META: Record<
  EventType,
  {
    label: string;
    shortLabel: string;
    subtitle: string;
    badgeClass: string;
    ringColor: string;
    accentText: string;
    cardBorder: string;
  }
> = {
  medical: {
    label: 'Medical / Accident',
    shortLabel: 'MEDICAL',
    subtitle: 'Injury, chest pain, unconsciousness, or crash',
    badgeClass: 'bg-red-600 text-white border-red-400',
    ringColor: '#ef4444',
    accentText: 'text-red-400',
    cardBorder: 'border-red-500/60',
  },
  danger: {
    label: 'Danger / Police',
    shortLabel: 'DANGER',
    subtitle: 'Threat, assault, intrusion, or unsafe situation',
    badgeClass: 'bg-amber-500 text-zinc-950 border-blue-400',
    ringColor: '#f59e0b',
    accentText: 'text-amber-400',
    cardBorder: 'border-amber-500/60',
  },
  fire: {
    label: 'Fire / Hazard',
    shortLabel: 'FIRE',
    subtitle: 'Active fire, smoke, gas leak, or chemical spill',
    badgeClass: 'bg-orange-600 text-white border-orange-400',
    ringColor: '#f97316',
    accentText: 'text-orange-400',
    cardBorder: 'border-orange-500/60',
  },
};

export const SURVIVAL_STEPS: Record<EventType, SurvivalStep[]> = {
  medical: [
    {
      step: 1,
      title: 'Check Breathing & Stay Still',
      instruction: 'Keep the airway open. Do not move anyone with suspected neck or spine injury unless in immediate danger.',
    },
    {
      step: 2,
      title: 'Apply Firm Direct Pressure',
      instruction: 'If bleeding, press a clean cloth firmly on the wound continuously. Do not remove soaked layers—add more on top.',
    },
    {
      step: 3,
      title: 'Keep Warm & Show ICE Card',
      instruction: 'Cover with a jacket or blanket to prevent shock and keep this Medical ICE QR card visible for first responders.',
    },
  ],
  danger: [
    {
      step: 1,
      title: 'Move to Cover & Lock Entry',
      instruction: 'Put solid walls or locked doors between you and the threat immediately. Stay away from windows.',
    },
    {
      step: 2,
      title: 'Silence Device & Stay Low',
      instruction: 'Mute ringer, alarms, and notifications. Keep screen brightness low and remain quiet until safe.',
    },
    {
      step: 3,
      title: 'Share Location Silently',
      instruction: 'Use the Low-Signal SMS alert below to text your GPS coordinates silently to your emergency contact.',
    },
  ],
  fire: [
    {
      step: 1,
      title: 'Stay Low Under Smoke',
      instruction: 'Crawl or crouch close to the floor where air is cleaner. Cover nose and mouth with a damp cloth if available.',
    },
    {
      step: 2,
      title: 'Check Doors Before Opening',
      instruction: 'Touch door handles with the back of your hand. If hot, do not open—seal gaps and use an alternate exit.',
    },
    {
      step: 3,
      title: 'Evacuate & Never Re-Enter',
      instruction: 'Use stairs, never elevators. Move upwind at least 100 ft from the structure and wait for fire crews.',
    },
  ],
};

export function getSyntheticHospitals(coords: Coordinates | null): Hospital[] {
  const baseLat = coords?.lat ?? SYNTHETIC_DEMO_COORDS.lat;
  const baseLng = coords?.lng ?? SYNTHETIC_DEMO_COORDS.lng;

  return [
    {
      id: 'synth-hosp-1',
      name: 'St. Jude Metro Trauma Center (Synthetic)',
      type: 'Hospital',
      distanceKm: 1.2,
      lat: Number((baseLat + 0.0085).toFixed(5)),
      lng: Number((baseLng - 0.0062).toFixed(5)),
      phone: '+1-555-0142',
      address: '450 Civic Plaza Way',
      isSynthetic: true,
    },
    {
      id: 'synth-hosp-2',
      name: 'Bayview Urgent Care Clinic (Synthetic)',
      type: 'Clinic',
      distanceKm: 2.4,
      lat: Number((baseLat - 0.014).toFixed(5)),
      lng: Number((baseLng + 0.011).toFixed(5)),
      phone: '+1-555-0178',
      address: '1180 Market St, Suite B',
      isSynthetic: true,
    },
    {
      id: 'synth-hosp-3',
      name: 'Pacific General Emergency Hospital (Synthetic)',
      type: 'Emergency Center',
      distanceKm: 3.8,
      lat: Number((baseLat + 0.022).toFixed(5)),
      lng: Number((baseLng + 0.019).toFixed(5)),
      phone: '+1-555-0190',
      address: '900 Samaritan Ave',
      isSynthetic: true,
    },
  ];
}

export function createSampleSyntheticIncident(profile: IceProfile): SosIncident {
  const synthHospitals = getSyntheticHospitals(SYNTHETIC_DEMO_COORDS);
  return {
    id: `sos-demo-${Date.now()}`,
    eventType: 'medical',
    timestamp: new Date().toISOString(),
    coordinates: SYNTHETIC_DEMO_COORDS,
    locationStatus: 'locked',
    iceProfile: profile,
    nearestHospital: synthHospitals[0],
    hospitals: synthHospitals,
    acknowledged: false,
    isSyntheticIncident: true,
  };
}

