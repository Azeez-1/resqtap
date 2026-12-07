import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crosshair,
  Hospital as HospitalIcon,
  MapPin,
  MessageSquareWarning,
  Navigation,
  Phone,
  QrCode,
  Radio,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { EVENT_META, SURVIVAL_STEPS } from '../data/defaults';
import { Hospital, SosIncident } from '../types/emergency';

interface ActiveEmergencyProps {
  incident: SosIncident;
  hospitals: Hospital[];
  hospitalSource: 'overpass' | 'synthetic' | 'loading' | null;
  hospitalReason?: string;
  onUseSyntheticLocation: () => void;
  onRetryGps: () => void;
  onDeactivate: () => void;
}

export function ActiveEmergency({
  incident,
  hospitals,
  hospitalSource,
  hospitalReason,
  onUseSyntheticLocation,
  onRetryGps,
  onDeactivate,
}: ActiveEmergencyProps) {
  const [simulatedCall, setSimulatedCall] = useState<Hospital | null>(null);
  const meta = EVENT_META[incident.eventType];
  const steps = SURVIVAL_STEPS[incident.eventType];

  const qrPayload = useMemo(() => {
    return JSON.stringify({
      app: 'ResQTap-ICE',
      event: incident.eventType.toUpperCase(),
      name: incident.iceProfile.name,
      bloodType: incident.iceProfile.bloodType,
      allergies: incident.iceProfile.allergies,
      emergencyContact: incident.iceProfile.emergencyContact,
      gps: incident.coordinates
        ? `${incident.coordinates.lat.toFixed(5)},${incident.coordinates.lng.toFixed(5)}`
        : 'pending',
      ts: incident.timestamp,
    });
  }, [incident]);

  const smsHref = useMemo(() => {
    const coordsText = incident.coordinates
      ? `${incident.coordinates.lat.toFixed(5)}, ${incident.coordinates.lng.toFixed(5)} (https://maps.google.com/?q=${incident.coordinates.lat.toFixed(5)},${incident.coordinates.lng.toFixed(5)})`
      : 'GPS pending/unavailable';
    const body = [
      `RESQTAP SOS [${meta.shortLabel}]`,
      `Location: ${coordsText}`,
      `Name: ${incident.iceProfile.name}`,
      `Blood: ${incident.iceProfile.bloodType} | Allergies: ${incident.iceProfile.allergies}`,
      `ICE Contact: ${incident.iceProfile.emergencyContact}`,
    ].join('\n');
    return `sms:?body=${encodeURIComponent(body)}`;
  }, [incident, meta.shortLabel]);

  return (
    <div className="space-y-5 pb-10">
      {/* Status Banner */}
      <div className={`rounded-3xl border-2 ${meta.cardBorder} bg-zinc-900/90 p-5 shadow-xl`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500" />
            </span>
            <span className={`rounded-full border px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${meta.badgeClass}`}>
              {meta.label} ACTIVE
            </span>
          </div>

          {incident.acknowledged ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/60 bg-emerald-950/80 px-3 py-1 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Responder Acknowledged
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-xs font-semibold text-zinc-300">
              <Radio className="h-3.5 w-3.5 text-emerald-400" />
              Broadcasting to Responder Console
            </span>
          )}
        </div>

        {/* GPS Lock Card */}
        <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  GPS Coordinates
                </p>
                {incident.coordinates ? (
                  <>
                    <p className="mt-0.5 font-mono text-base font-bold text-white">
                      {incident.coordinates.lat.toFixed(5)}, {incident.coordinates.lng.toFixed(5)}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {incident.coordinates.isSynthetic
                        ? incident.coordinates.label
                        : `Live GPS locked (±${Math.round(incident.coordinates.accuracy ?? 15)}m)`}
                    </p>
                  </>
                ) : (
                  <p className="mt-0.5 text-sm font-medium text-amber-300">
                    {incident.locationStatus === 'locating'
                      ? 'Acquiring GPS signal...'
                      : 'Location permission denied or unavailable'}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {!incident.coordinates?.isSynthetic ? (
                <button
                  type="button"
                  onClick={onUseSyntheticLocation}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                >
                  <Crosshair className="h-4 w-4" />
                  Use Synthetic Demo Location
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRetryGps}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
                >
                  <Crosshair className="h-4 w-4" />
                  Retry Live GPS
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 1-Tap Low-Signal SMS Alert */}
        <a
          href={smsHref}
          className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-5 py-4 text-base font-extrabold text-white shadow-lg transition hover:bg-emerald-500 active:scale-[0.99]"
        >
          <MessageSquareWarning className="h-5 w-5" />
          Send Low-Signal SMS Alert
        </a>
      </div>

      {/* Nearest Hospitals (Medical / Accident only) */}
      {incident.eventType === 'medical' && (
        <section aria-label="Nearest Hospitals and Clinics" className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <HospitalIcon className="h-5 w-5 text-red-400" />
              <h2 className="text-lg font-extrabold text-white">Nearest Hospitals &amp; Clinics (5km)</h2>
            </div>
            {hospitalSource === 'overpass' && (
              <span className="rounded-full bg-emerald-950 border border-emerald-600/50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                Live OpenStreetMap
              </span>
            )}
            {hospitalSource === 'synthetic' && (
              <span className="rounded-full bg-amber-950 border border-amber-600/50 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                Offline / Synthetic Fallback
              </span>
            )}
          </div>

          {hospitalReason && (
            <p className="mt-1.5 text-xs text-zinc-400">{hospitalReason}</p>
          )}

          {simulatedCall && (
            <div className="mt-3 flex items-center justify-between rounded-2xl border border-emerald-500/60 bg-emerald-950/70 px-4 py-3 text-sm">
              <div>
                <p className="font-bold text-emerald-200">
                  Simulated Call: {simulatedCall.name}
                </p>
                <p className="font-mono text-xs text-emerald-300">
                  Dialing {simulatedCall.phone}...
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimulatedCall(null)}
                className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
              >
                End Call
              </button>
            </div>
          )}

          {hospitalSource === 'loading' ? (
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 animate-pulse rounded-2xl bg-zinc-800/70" />
              ))}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {hospitals.map((hospital) => (
                <div
                  key={hospital.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-white">{hospital.name}</h3>
                      <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-300">
                        {hospital.type}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      {hospital.distanceKm} km away · {hospital.address}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${hospital.lat},${hospital.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-blue-500"
                    >
                      <Navigation className="h-4 w-4" />
                      Directions
                    </a>
                    <button
                      type="button"
                      onClick={() => setSimulatedCall(hospital)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
                    >
                      <Phone className="h-4 w-4 text-emerald-400" />
                      Call
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3 Oversized Calm Survival Steps */}
      <section aria-label="Immediate Survival Steps" className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className={`h-5 w-5 ${meta.accentText}`} />
          <h2 className="text-lg font-extrabold text-white">3 Immediate Survival Steps</h2>
        </div>

        <div className="mt-4 space-y-3">
          {steps.map((item) => (
            <div
              key={item.step}
              className="flex gap-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-zinc-800 text-xl font-black text-white">
                {item.step}
              </div>
              <div>
                <h3 className="text-lg font-extrabold leading-snug text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-zinc-300">
                  {item.instruction}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Offline First-Responder Medical ICE Card + QR */}
      <section aria-label="Offline First-Responder Medical ICE Card" className="rounded-3xl border-2 border-zinc-700 bg-zinc-900 p-5 shadow-xl">
        <div className="flex items-center gap-2.5 border-b border-zinc-800 pb-3">
          <QrCode className="h-5 w-5 text-red-400" />
          <h2 className="text-lg font-extrabold text-white">
            Offline First-Responder Medical ICE Card
          </h2>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row items-center gap-5">
          <div className="rounded-2xl bg-white p-3.5 shadow-md shrink-0">
            <QRCodeSVG
              value={qrPayload}
              size={148}
              level="M"
              includeMargin={false}
              aria-label="Scannable Medical ICE QR Code"
            />
          </div>

          <div className="w-full space-y-2.5 text-left">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Patient Name</p>
              <p className="text-lg font-extrabold text-white">{incident.iceProfile.name}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-red-500/40 bg-red-950/40 px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-red-300">Blood Type</p>
                <p className="text-xl font-black text-white">{incident.iceProfile.bloodType}</p>
              </div>
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-3 py-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Severe Allergies</p>
                <p className="text-sm font-bold text-white">{incident.iceProfile.allergies}</p>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Emergency Contact</p>
              <p className="font-mono text-base font-bold text-emerald-300">
                {incident.iceProfile.emergencyContact}
              </p>
            </div>
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={onDeactivate}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 py-4 text-sm font-bold text-zinc-300 hover:bg-zinc-800 hover:text-white"
      >
        <RotateCcw className="h-4 w-4" />
        End Emergency &amp; Return to Home
      </button>
    </div>
  );
}

