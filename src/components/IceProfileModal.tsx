import { useState } from 'react';
import { RotateCcw, Save, ShieldAlert, X } from 'lucide-react';
import { DEFAULT_ICE_PROFILE } from '../data/defaults';
import { IceProfile } from '../types/emergency';

interface IceProfileModalProps {
  profile: IceProfile;
  onSave: (next: IceProfile) => void;
  onClose: () => void;
}

export function IceProfileModal({ profile, onSave, onClose }: IceProfileModalProps) {
  const [form, setForm] = useState<IceProfile>(profile);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: form.name.trim() || DEFAULT_ICE_PROFILE.name,
      bloodType: form.bloodType.trim() || DEFAULT_ICE_PROFILE.bloodType,
      allergies: form.allergies.trim() || 'None reported',
      emergencyContact: form.emergencyContact.trim() || DEFAULT_ICE_PROFILE.emergencyContact,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Medical ICE Profile"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-6 w-6 text-red-400" />
            <div>
              <h2 className="text-lg font-bold text-white">Medical ICE Profile</h2>
              <p className="text-xs text-zinc-400">Stored locally on this device for offline access</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Medical ICE Profile"
            className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="ice-name" className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Full Name
            </label>
            <input
              id="ice-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base font-medium text-white focus:border-red-500 focus:outline-none"
              placeholder="e.g. Jordan Taylor"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ice-blood" className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Blood Type
              </label>
              <input
                id="ice-blood"
                type="text"
                value={form.bloodType}
                onChange={(e) => setForm({ ...form, bloodType: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base font-bold text-white focus:border-red-500 focus:outline-none"
                placeholder="O+"
              />
            </div>

            <div>
              <label htmlFor="ice-contact" className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Emergency Contact
              </label>
              <input
                id="ice-contact"
                type="tel"
                value={form.emergencyContact}
                onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base font-medium text-white focus:border-red-500 focus:outline-none"
                placeholder="+1-555-0199"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ice-allergies" className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Severe Allergies / Conditions
            </label>
            <input
              id="ice-allergies"
              type="text"
              value={form.allergies}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base font-medium text-white focus:border-red-500 focus:outline-none"
              placeholder="Penicillin, Peanuts, Asthma"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setForm(DEFAULT_ICE_PROFILE)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm font-semibold text-zinc-300 hover:bg-zinc-800"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Sample
            </button>
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-base font-bold text-white hover:bg-red-500"
            >
              <Save className="h-5 w-5" />
              Save ICE Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

