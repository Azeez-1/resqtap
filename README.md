# ResQTap — Local-First Emergency SOS & Offline Medical ICE PWA

**ResQTap** is a 100% client-side, local-first, mobile-first Progressive Web App (PWA) built with Vite, React, TypeScript, and Tailwind CSS. Designed for high-stress, low-signal, or offline emergencies, it requires zero backend dependencies and zero typing to activate.

## Key Features

- **Zero-Typing Emergency Screen (`/`)**: Three high-contrast emergency buttons (**Medical / Accident**, **Danger / Police**, **Fire / Hazard**) protected by a **3-second countdown cancel ring** to prevent accidental taps.
- **Active Emergency & Triage Screen**:
  - Locks GPS via `navigator.geolocation` with a 1-click **Use Synthetic Demo Location** fallback for desktop testing.
  - For **Medical / Accident**, queries the OpenStreetMap Overpass API for the 3 nearest hospitals/clinics within 5km, with automatic fallback to 3 synthetic hospitals when offline or rate-limited, plus 1-tap **Directions** and simulated **Call** actions.
  - Displays 3 oversized, calm, event-specific survival steps.
  - Renders an **Offline First-Responder Medical ICE Card** with a live scannable QR code (`qrcode.react`) encoding the patient's JSON medical packet.
  - Includes a 1-tap **Send Low-Signal SMS Alert** (`sms:?body=...`) pre-filled with event type, GPS coordinates, and medical summary.
- **Responder & Trusted-Circle Console (`/responder`)**:
  - Connects to `/` in real time via `BroadcastChannel('resqtap_sos')`, `window` `storage` events, and `localStorage`.
  - Displays incoming SOS alerts with Event Type badge, timestamp, GPS coordinates, nearest hospital, full Medical ICE profile, and a **Mark Acknowledged** button.
- **Offline Ready**: Pre-populates `localStorage` with a sample ICE profile (`Jordan Taylor (Sample Profile)`, `O+`, `Penicillin`, `+1-555-0199`) and includes a Service Worker (`public/sw.js`) and `public/manifest.json`.

## Running Locally

```bash
npm install && npm run dev
```

To create a production build:

```bash
npm run build
```

## Testing the Split-Screen `/` & `/responder` Flow

1. Open `http://localhost:5173/` in your browser.
2. Click **Responder Console** in the top-right corner to open `http://localhost:5173/responder` in a second tab (arrange side-by-side).
3. On `/`, tap **Medical / Accident** (or **Danger / Police** / **Fire / Hazard**), wait 3 seconds for the countdown ring to confirm, and click **Use Synthetic Demo Location** if browser location permission is not granted.
4. Watch the SOS incident appear immediately in the `/responder` tab with GPS coordinates, nearest hospital, and Medical ICE profile.
5. Click **Mark Acknowledged** in `/responder` and see the main screen update to **Responder Acknowledged**.
6. You can also test `/responder` solo by clicking **Load Sample Synthetic Incident**.

## Honest Limitations

- **No Live 911 / 112 Dispatch Integration**: ResQTap is a client-side prototype and does not connect to official emergency dispatch centers or PSAPs. Hospital phone buttons trigger an in-app simulated call state, and SMS alerts rely on the device's native `sms:` handler.

## Credits

- Built with AI assistance from **Google Antigravity**.

