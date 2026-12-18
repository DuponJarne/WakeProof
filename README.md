# WakeProof

A personal iOS alarm clock app built with React Native (Expo) as a replacement for the default iOS Clock alarm.

## Features

### Wake-Up Missions (stack up to 5 per alarm)
- **Math Problems:** Arithmetic equations from Easy up to Hell Mode, with up to 99 problems per mission.
- **Memory Game:** Memorize and match highlighted tiles on 3x3 to 5x5 grids across multiple rounds.
- **Shake:** Shake the phone a set number of times at a chosen sensitivity level (Hard, Normal, Light).
- **Photo Match:** Take a photo matching a pre-registered reference photo (with on-device comparison and optional overlay).
- **QR / Barcode:** Scan a pre-registered barcode or QR code to dismiss the alarm.

### Anti-Snooze & Stay-Awake Protections
- **Wake Up Check:** Sends a silent check a few minutes after finishing a mission; failing to confirm within the countdown restarts the alarm and missions.
- **Custom Snooze Limits:** Cap the maximum number of snoozes, adjust snooze intervals, or disable snooze completely.
- **Prevent Last-Minute Edits:** Optional per-alarm and global lock that prevents turning off or editing an alarm shortly before it rings.

### Audio, Visuals & Power-Ups
- **Sound Library & Custom Audio:** 20 built-in tones (gentle, classic, energetic, loud, sirens) plus custom audio file import (MP3, M4A, WAV).
- **Extra Loud Effect:** Triggers a maximum-volume siren boost after 40 seconds with no response.
- **Gentle Wake:** Gradually ramps up alarm volume.
- **Mute During Mission:** Temporarily mutes alarm audio while actively solving a mission and resumes automatically on inactivity.
- **Custom Ringing Screen:** Choose between color themes, motivational quotes, personal photos, or video backgrounds.

### Scheduling & Extras
- **Flexible Scheduling:** One-time alarms, custom recurring weekday/weekend schedules, and Quick-Nap timers.
- **Live Preview / Test:** Test an alarm's sound, background, and missions before going to sleep.

---

## Installing on iPhone (Sideloadly)

1. Go to the **Actions** tab in this repository, open the latest successful **Build WakeProof iOS IPA (Sideloadly)** run, and download the **WakeProof-iOS-IPA** artifact.
2. Unzip the download to get `WakeProof.ipa`.
3. Install [Sideloadly](https://sideloadly.io/) on Windows (or macOS), connect your iPhone via USB, and trust the computer.
4. Drag `WakeProof.ipa` into Sideloadly, sign in with your Apple ID, and click **Start**.
5. On your iPhone, go to **Settings -> General -> VPN & Device Management** and trust your Apple ID profile.
6. Enable **Wi-Fi Refresh** in Sideloadly so the 7-day free Apple ID signature refreshes automatically on the same Wi-Fi network.

---

## Local Development

```bash
npm install
npm run typecheck
npm test
npm start
```
