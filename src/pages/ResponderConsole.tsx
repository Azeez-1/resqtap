import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FlaskConical,
  Hospital,
  MapPin,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import { createSampleSyntheticIncident, EVENT_META } from '../data/defaults';
import { SosBroadcastMessage, SosIncident } from '../types/emergency';
import {
  acknowledgeIncidentInStorage,
  createSosChannel,
  ensureDefaultIceProfile,
  INCIDENTS_KEY,
  loadIncidents,
  postSosBroadcast,
  upsertIncident,
} from '../utils/storage';

export function ResponderConsole() {
  const [incidents, setIncidents] = useState<SosIncident[]>(() => loadIncidents());
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const channel = createSosChannel();
    channelRef.current = channel;

    const handleBroadcast = (event: MessageEvent<SosBroadcastMessage>) => {
      const msg = event.data;
      if (!msg) return;

      if (msg.type === 'SOS_TRIGGERED' || msg.type === 'SOS_UPDATED') {
        setIncidents((prev) => {
          const exists = prev.some((item) => item.id === msg.incident.id);
          return exists
            ? prev.map((item) => (item.id === msg.incident.id ? msg.incident : item))
            : [msg.incident, ...prev];
        });
      } else if (msg.type === 'SOS_ACKNOWLEDGED') {
        setIncidents((prev) =>
          prev.map((item) =>
            item.id === msg.incidentId
              ? { ...item, acknowledged: true, acknowledgedAt: msg.acknowledgedAt }
              : item
          )
        );
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === INCIDENTS_KEY) {
        setIncidents(loadIncidents());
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

  const handleAcknowledge = (incidentId: string) => {
    const acknowledgedAt = new Date().toISOString();
    const next = acknowledgeIncidentInStorage(incidentId, acknowledgedAt);
    setIncidents(next);
    postSosBroadcast(channelRef.current, {
      type: 'SOS_ACKNOWLEDGED',
      incidentId,
      acknowledgedAt,
    });
  };

  const handleLoadSyntheticIncident = () => {
    const profile = ensureDefaultIceProfile();
    const synthetic = createSampleSyntheticIncident(profile);
    const next = upsertIncident(synthetic);
    setIncidents(next);
    postSosBroadcast(channelRef.current, {
      type: 'SOS_TRIGGERED',
      incident: synthetic,
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-950/60">
              <Radio className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">
                Responder &amp; Trusted-Circle Console
              </h1>
              <p className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Listening live via BroadcastChannel (&apos;resqtap_sos&apos;) &amp; storage sync
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSyntheticIncident}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/15 px-3.5 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
            >
              <FlaskConical className="h-4 w-4" />
              Load Sample Synthetic Incident
            </button>

            <a
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs font-bold text-zinc-200 transition hover:bg-zinc-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Emergency App
            </a>
          </div>
        </header>

        {/* Incidents Feed */}
        <main className="mt-6">
          {incidents.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 text-center">
              <Activity className="mx-auto h-10 w-10 text-zinc-500" />
              <h2 className="mt-3 text-lg font-bold text-white">No Active SOS Alerts</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-zinc-400">
                Trigger an emergency on the main screen (<code className="text-zinc-200">/</code>) in another tab, or click{' '}
                <strong className="text-amber-300">Load Sample Synthetic Incident</strong> above to test this console solo.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {incidents.map((incident) => {
                const meta = EVENT_META[incident.eventType];
                const formattedTime = new Date(incident.timestamp).toLocaleString();

                return (
                  <article
                    key={incident.id}
                    className={`rounded-3xl border-2 ${
                      incident.acknowledged ? 'border-emerald-600/50 bg-zinc-900/60' : `${meta.cardBorder} bg-zinc-900`
                    } p-5 shadow-xl`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className={`rounded-full border px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        {incident.isSyntheticIncident && (
                          <span className="rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-300">
                            Synthetic Demo
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                          <Clock className="h-3.5 w-3.5" />
                          {formattedTime}
                        </span>
                      </div>

                      {incident.acknowledged ? (
                        <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/60 bg-emerald-950 px-3.5 py-2 text-xs font-bold text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" />
                          Acknowledged
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAcknowledge(incident.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow transition hover:bg-emerald-500 active:scale-95"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark Acknowledged
                        </button>
                      )}
                    </div>

                    <div className="mt-4 grid gap-4 md:grid-cols-3">
                      {/* GPS Coordinates */}
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
                          <MapPin className="h-4 w-4 text-emerald-400" />
                          GPS Coordinates
                        </div>
                        {incident.coordinates ? (
                          <div className="mt-2">
                            <p className="font-mono text-sm font-bold text-white">
                              {incident.coordinates.lat.toFixed(5)}, {incident.coordinates.lng.toFixed(5)}
                            </p>
                            <a
                              href={`https://www.google.com/maps?q=${incident.coordinates.lat},${incident.coordinates.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-block text-xs font-bold text-blue-400 hover:text-blue-300"
                            >
                              Open in Maps &rarr;
                            </a>
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-amber-300">
                            {incident.locationStatus === 'locating'
                              ? 'Acquiring GPS lock...'
                              : 'GPS unavailable'}
                          </p>
                        )}
                      </div>

                      {/* Nearest Hospital */}
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
                          <Hospital className="h-4 w-4 text-red-400" />
                          Nearest Hospital
                        </div>
                        {incident.nearestHospital ? (
                          <div className="mt-2">
                            <p className="text-sm font-bold text-white">
                              {incident.nearestHospital.name}
                            </p>
                            <p className="mt-1 text-xs text-zinc-400">
                              {incident.nearestHospital.distanceKm} km · {incident.nearestHospital.phone}
                            </p>
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-zinc-400">
                            {incident.eventType === 'medical'
                              ? 'Resolving nearest medical facility...'
                              : 'N/A for non-medical event'}
                          </p>
                        )}
                      </div>

                      {/* Medical ICE Profile */}
                      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
                          <ShieldAlert className="h-4 w-4 text-amber-400" />
                          Medical ICE Profile
                        </div>
                        <div className="mt-2 space-y-1 text-xs">
                          <p className="text-sm font-bold text-white">{incident.iceProfile.name}</p>
                          <p className="text-zinc-300">
                            Blood Type: <span className="font-extrabold text-red-300">{incident.iceProfile.bloodType}</span>
                          </p>
                          <p className="text-zinc-300">
                            Allergies: <span className="font-bold text-amber-300">{incident.iceProfile.allergies}</span>
                          </p>
                          <p className="text-zinc-300">
                            ICE Contact: <span className="font-mono font-bold text-emerald-300">{incident.iceProfile.emergencyContact}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

