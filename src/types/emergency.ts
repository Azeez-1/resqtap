export type EventType = 'medical' | 'danger' | 'fire';

export interface IceProfile {
  name: string;
  bloodType: string;
  allergies: string;
  emergencyContact: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
  accuracy?: number;
  isSynthetic?: boolean;
  label?: string;
}

export interface Hospital {
  id: string;
  name: string;
  type: 'Hospital' | 'Clinic' | 'Emergency Center';
  distanceKm: number;
  lat: number;
  lng: number;
  phone: string;
  address: string;
  isSynthetic?: boolean;
}

export interface SurvivalStep {
  step: number;
  title: string;
  instruction: string;
}

export interface SosIncident {
  id: string;
  eventType: EventType;
  timestamp: string;
  coordinates: Coordinates | null;
  locationStatus: 'locating' | 'locked' | 'unavailable';
  iceProfile: IceProfile;
  nearestHospital: Hospital | null;
  hospitals?: Hospital[];
  acknowledged: boolean;
  acknowledgedAt?: string;
  isSyntheticIncident?: boolean;
}

export type SosBroadcastMessage =
  | { type: 'SOS_TRIGGERED'; incident: SosIncident }
  | { type: 'SOS_UPDATED'; incident: SosIncident }
  | { type: 'SOS_ACKNOWLEDGED'; incidentId: string; acknowledgedAt: string }
  | { type: 'SOS_CLEARED'; incidentId: string };

