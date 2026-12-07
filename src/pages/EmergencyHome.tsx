import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ExternalLink,
  Flame,
  HeartPulse,
  ShieldAlert,
  Siren,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ActiveEmergency } from '../components/ActiveEmergency';
import { CountdownRing } from '../components/CountdownRing';
import { IceProfileModal } from '../components/IceProfileModal';
import { SYNTHETIC_DEMO_COORDS } from '../data/defaults';
import { Coordinates, EventType, Hospital, IceProfile, SosBroadcastMessage, SosIncident } from '../types/emergency';
import { fetchNearestHospitals } from '../utils/overpass';
import {
  createSosChannel,
  ensureDefaultIceProfile,
  INCIDENTS_KEY,
  loadIncidents,
  postSosBroadcast,
  saveIceProfile,
  upsertIncident,
} from '../utils/storage';

export function EmergencyHome() {
  const [iceProfile, setIceProfile] = useState<IceProfile>(() => ensureDefaultIceProfile());
  const [isIceModalOpen, setIsIceModalOpen] = useState(false);
  const [pendingEvent, setPendingEvent] = useState<EventType | null>(null);
  const [activeIncident, setActiveIncident] = useState<SosIncident | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [hospitalSource, setHospitalSource] = useState<'overpass' | 'synthetic' | 'loading' | null>(null);
  const [hospitalReason, setHospitalReason] = useState<string | undefined>(undefined);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const channelRef = useRef<BroadcastChannel | null>(null);
  const activeIncidentRef = useRef<SosIncident | null>(null);
  activeIncidentRef.current = activeIncident;

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const channel = createSosChannel();
    channelRef.current = channel;

    const handleBroadcast = (event: MessageEvent<SosBroadcastMessage>) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === 'SOS_ACKNOWLEDGED' && activeIncidentRef.current?.id === msg.incidentId) {
        setActiveIncident((prev) =>
          prev ? { ...prev, acknowledged: true, acknowledgedAt: msg.acknowledgedAt } : prev
        );
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== INCIDENTS_KEY) return;
      const current = activeIncidentRef.current;
      if (!current) return;
      const updated = loadIncidents().find((item) => item.id === current.id);
      if (updated && updated.acknowledged && !current.acknowledged) {
        setActiveIncident(updated);
      }
    };

    channel?.addEventListener('message', handleBroadcast);
    window.addEventListener('storage', handleStorage);

    return () => {
      channel?.removeEventListener('message', handleBroadcast);
      channel?.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const syncIncident = useCallback((next: SosIncident, eventName: 'SOS_TRIGGERED' | 'SOS_UPDATED') => {
    setActiveIncident(next);
    upsertIncident(next);
    postSosBroadcast(channelRef.current, { type: eventName, incident: next });
  }, []);

  const resolveHospitalsForCoords = useCallback(
    async (coords: Coordinates, incidentSnapshot: SosIncident) => {
      if (incidentSnapshot.eventType !== 'medical') return;
      setHospitalSource('loading');
      setHospitalReason(undefined);
      const result = await fetchNearestHospitals(coords);
      setHospitals(result.hospitals);
      setHospitalSource(result.source);
      setHospitalReason(result.reason);

      setActiveIncident((prev) => {
        if (!prev || prev.id !== incidentSnapshot.id) return prev;
        const enriched: SosIncident = {
          ...prev,
          nearestHospital: result.hospitals[0] ?? null,
          hospitals: result.hospitals,
        };
        upsertIncident(enriched);
        postSosBroadcast(channelRef.current, { type: 'SOS_UPDATED', incident: enriched });
        return enriched;
      });
    },
    []
  );

  const requestGpsLock = useCallback(
    (incidentSnapshot: SosIncident) => {
      if (!('geolocation' in navigator)) {
        const failed: SosIncident = { ...incidentSnapshot, locationStatus: 'unavailable' };
        syncIncident(failed, 'SOS_UPDATED');
        if (failed.eventType === 'medical') {
          void resolveHospitalsForCoords(SYNTHETIC_DEMO_COORDS, failed);
        }
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: Coordinates = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            isSynthetic: false,
          };
          const updated: SosIncident = {
            ...incidentSnapshot,
            coordinates: coords,
            locationStatus: 'locked',
          };
          syncIncident(updated, 'SOS_UPDATED');
          if (updated.eventType === 'medical') {
            void resolveHospitalsForCoords(coords, updated);
          }
        },
        () => {
          const failed: SosIncident = {
            ...incidentSnapshot,
            locationStatus: 'unavailable',
          };
          syncIncident(failed, 'SOS_UPDATED');
          if (failed.eventType === 'medical') {
            void resolveHospitalsForCoords(SYNTHETIC_DEMO_COORDS, failed);
          }
        },
        { enableHighAccuracy: true, timeout: 7000, maximumAge: 10000 }
      );
    },
    [resolveHospitalsForCoords, syncIncident]
  );

  const handleConfirmSos = useCallback(() => {
    if (!pendingEvent) return;
    const eventType = pendingEvent;
    setPendingEvent(null);
    setHospitals([]);
    setHospitalSource(null);
    setHospitalReason(undefined);

    const newIncident: SosIncident = {
      id: `sos-${Date.now()}`,
      eventType,
      timestamp: new Date().toISOString(),
      coordinates: null,
      locationStatus: 'locating',
      iceProfile,
      nearestHospital: null,
      acknowledged: false,
    };

    syncIncident(newIncident, 'SOS_TRIGGERED');
    requestGpsLock(newIncident);
  }, [iceProfile, pendingEvent, requestGpsLock, syncIncident]);

  const handleUseSyntheticLocation = useCallback(() => {
    const current = activeIncidentRef.current;
    if (!current) return;
    const updated: SosIncident = {
      ...current,
      coordinates: SYNTHETIC_DEMO_COORDS,
      locationStatus: 'locked',
    };
    syncIncident(updated, 'SOS_UPDATED');
    if (updated.eventType === 'medical') {
      void resolveHospitalsForCoords(SYNTHETIC_DEMO_COORDS, updated);
    }
  }, [resolveHospitalsForCoords, syncIncident]);

  const handleRetryGps = useCallback(() => {
    const current = activeIncidentRef.current;
    if (!current) return;
    const locating: SosIncident = { ...current, coordinates: null, locationStatus: 'locating' };
    syncIncident(locating, 'SOS_UPDATED');
    requestGpsLock(locating);
  }, [requestGpsLock, syncIncident]);

  const handleDeactivate = useCallback(() => {
    if (activeIncidentRef.current) {
      postSosBroadcast(channelRef.current, {
        type: 'SOS_CLEARED',
        incidentId: activeIncidentRef.current.id,
      });
    }
    setActiveIncident(null);
    setHospitals([]);
    setHospitalSource(null);
    setHospitalReason(undefined);
  }, []);

  const handleSaveProfile = (next: IceProfile) => {
    setIceProfile(next);
    saveIceProfile(next);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-4 sm:px-6">
        {/* Top Utility Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 shadow-lg shadow-red-950/60">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">ResQTap</h1>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
                {isOnline ? (
                  <>
                    <Wifi className="h-3 w-3 text-emerald-400" />
                    <span>Local-First PWA</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3 w-3 text-amber-400" />
                    <span>Offline Mode Ready</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsIceModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-zinc-800"
            >
              <UserCheck className="h-4 w-4 text-red-400" />
              Medical ICE Profile
            </button>

            <a
              href="/responder"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-950/50 px-3.5 py-2.5 text-xs font-bold text-blue-200 transition hover:bg-blue-900/60"
            >
              Responder Console
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        {/* Main Content */}
        <main className="mt-5 flex-1 flex flex-col">
          {activeIncident ? (
            <ActiveEmergency
              incident={activeIncident}
              hospitals={hospitals}
              hospitalSource={hospitalSource}
              hospitalReason={hospitalReason}
              onUseSyntheticLocation={handleUseSyntheticLocation}
              onRetryGps={handleRetryGps}
              onDeactivate={handleDeactivate}
            />
          ) : (
            <div className="flex flex-1 flex-col justify-between gap-5 pb-4">
              <div>
                <p className="text-center text-xs font-bold uppercase tracking-widest text-zinc-400">
                  Zero-Typing Emergency Activation · 3s Safety Hold
                </p>

                <div className="mt-4 grid gap-4">
                  {/* Medical / Accident (Red) */}
                  <button
                    type="button"
                    onClick={() => setPendingEvent('medical')}
                    className="group relative flex min-h-[144px] w-full items-center gap-5 rounded-3xl border-2 border-red-500 bg-gradient-to-br from-red-600 to-red-800 p-6 text-left shadow-2xl shadow-red-950/60 transition hover:brightness-110 active:scale-[0.98]"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-black/25 ring-1 ring-white/20">
                      <HeartPulse className="h-10 w-10 text-white" />
                    </div>
                    <div>
                      <span className="block text-2xl sm:text-3xl font-black tracking-tight text-white">
                        Medical / Accident
                      </span>
                      <span className="mt-1 block text-sm font-semibold text-red-100">
                        Nearest hospitals, trauma steps &amp; ICE QR card
                      </span>
                    </div>
                  </button>

                  {/* Danger / Police (Amber/Blue) */}
                  <button
                    type="button"
                    onClick={() => setPendingEvent('danger')}
                    className="group relative flex min-h-[144px] w-full items-center gap-5 rounded-3xl border-2 border-blue-400 bg-gradient-to-br from-amber-500 via-amber-600 to-blue-800 p-6 text-left shadow-2xl shadow-amber-950/40 transition hover:brightness-110 active:scale-[0.98]"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-black/30 ring-1 ring-white/25">
                      <Siren className="h-10 w-10 text-white" />
                    </div>
                    <div>
                      <span className="block text-2xl sm:text-3xl font-black tracking-tight text-white">
                        Danger / Police
                      </span>
                      <span className="mt-1 block text-sm font-semibold text-amber-50">
                        Silent cover steps, GPS lock &amp; low-signal SMS
                      </span>
                    </div>
                  </button>

                  {/* Fire / Hazard (Orange) */}
                  <button
                    type="button"
                    onClick={() => setPendingEvent('fire')}
                    className="group relative flex min-h-[144px] w-full items-center gap-5 rounded-3xl border-2 border-orange-400 bg-gradient-to-br from-orange-500 to-orange-700 p-6 text-left shadow-2xl shadow-orange-950/50 transition hover:brightness-110 active:scale-[0.98]"
                  >
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-black/25 ring-1 ring-white/20">
                      <Flame className="h-10 w-10 text-white" />
                    </div>
                    <div>
                      <span className="block text-2xl sm:text-3xl font-black tracking-tight text-white">
                        Fire / Hazard
                      </span>
                      <span className="mt-1 block text-sm font-semibold text-orange-100">
                        Smoke evasion, exit checks &amp; responder alert
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Active ICE Profile Summary Strip */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-red-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Pre-Loaded Offline ICE Profile
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsIceModalOpen(true)}
                    className="text-xs font-bold text-red-400 hover:text-red-300"
                  >
                    Edit
                  </button>
                </div>
                <p className="mt-1.5 text-sm font-bold text-white">{iceProfile.name}</p>
                <p className="text-xs text-zinc-400">
                  Blood: <span className="font-bold text-zinc-200">{iceProfile.bloodType}</span> · Allergies:{' '}
                  <span className="font-bold text-zinc-200">{iceProfile.allergies}</span> · Contact:{' '}
                  <span className="font-mono font-bold text-zinc-200">{iceProfile.emergencyContact}</span>
                </p>
              </div>
            </div>
          )}
        </main>
      </div>

      {pendingEvent && (
        <CountdownRing
          eventType={pendingEvent}
          onConfirm={handleConfirmSos}
          onCancel={() => setPendingEvent(null)}
        />
      )}

      {isIceModalOpen && (
        <IceProfileModal
          profile={iceProfile}
          onSave={handleSaveProfile}
          onClose={() => setIsIceModalOpen(false)}
        />
      )}
    </div>
  );
}

