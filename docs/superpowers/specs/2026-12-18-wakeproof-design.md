# WakeProof — Ontwerp & Specificatie

## Doel & Achtergrond
**WakeProof** is een persoonlijke, Alarmy-geïnspireerde wekker-app voor iPhone (ontwikkeld vanaf Windows) voor iemand die moeilijk opstaat. De app dwingt de gebruiker wakker te worden met stapelbare missies, anti-snooze-bescherming en krachtige audio/visuele prikkels.

## Gekozen Aanpak
- **Platform & Stack:** React Native met **Expo (TypeScript)** — native iOS-app met echte toegang tot camera, barcode/QR-scanner, accelerometer, lokale notificaties, audio op achtergrond/vergrendelscherm en bestandsimport.
- **Bouwen & Installeren vanaf Windows:** GitHub Actions macOS-runner bouwt automatisch een ongetekende `.ipa` voor installatie op iPhone via **Sideloadly** (of later zonder codewijzigingen via TestFlight).
- **Afgewogen alternatieven:**
  - *PWA in Safari:* Afgevallen omdat iOS geen achtergrondwekkers toestaat bij vergrendeld scherm.
  - *Direct Xcode op Windows:* Niet mogelijk zonder macOS; cloud-build via GitHub Actions lost dit gratis op.

## Functionele Onderdelen

### 1. Wake-Up Missions (tot 5 stapelbaar per wekker)
- **Math Problems:** Rekenopgaven van *Easy* tot *Hell Mode* (meerdere bewerkingen/haakjes/kwadraten), 1 t/m 99 opgaven.
- **Memory Game:** Geheugengrid met oplichtende tegels over meerdere rondes en moeilijkheidsgraden (3x3 t/m 5x5).
- **Shake:** Schudden met instelbaar aantal (5–200) en gevoeligheid (Laag / Normaal / Hoog) via de accelerometer.
- **Photo Match:** Foto maken die overeenkomt met een vooraf geregistreerde referentiefoto (bijv. wasbak, koffiezetapparaat) met on-device visuele gelijkenisscore (kleurhistogram + structuurvergelijking).
- **QR / Barcode:** Scannen van een vooraf geregistreerde barcode of QR-code (bijv. shampoo/tandpasta).

### 2. Anti-Snooze & Stay-Awake Protections
- **Wake Up Check:** Stille melding/prompt X minuten (1–15 min) na afronden van de missies met aftelklok (30–120s). Geen bevestiging op tijd -> wekker gaat opnieuw af en missies herstarten.
- **Custom Snooze Limits:** Maximaal aantal snoozes (0 = volledig uitgeschakeld, 1–10 of onbeperkt) en snooze-interval (1–30 min).
- **Prevent Last-Minute Edits:** Optionele schakelaar (per wekker én globaal) die wekkers vergrendelt binnen X minuten (bijv. 15–60 min) voor wektijd, zodat uitschakelen of verlagen van moeilijkheid niet meer kan.

### 3. Audio, Visuals & Power-Ups
- **Sound Library & Custom Audio:** Ingebouwde gevarieerde geluidsbibliotheek (zachte natuurgeluiden/chimes tot harde sirenes/bellen — lokaal gegenereerde WAV-tonen zodat alles 100% offline werkt zonder externe licenties) + eigen audiobestanden importeren vanaf iPhone.
- **Extra Loud Effect:** Schakelt na 40 seconden zonder reactie over naar maximaal volume + intense alarm-boost.
- **Gentle Wake / Volume Ramp:** Geleidelijke volume-opbouw over instelbare duur (15–120s).
- **Mute During Mission:** Dempt alarmgeluid tijdelijk zolang de gebruiker actief bezig is met een missie; hervat automatisch bij inactiviteit (timeout) of pauzeren.
- **Video & Custom Backgrounds:** Aanpasbaar wekscherm met motiverende quotes, eigen foto's of video-achtergrond.

### 4. Scheduling & Morning Screen Extras
- **Flexible Scheduling:** Eenmalige wekkers, herhalende dagen (werkdagen/weekend/aangepast) en Quick-Nap timers (bijv. 15, 20, 30, 45, 60, 90 min of aangepast).
- **Alarm Preview / Test:** Live proefdraaien van geluid, achtergrond en complete missiestapel voor het slapengaan.

## UI & Visuele Stijl
Alarmy-geïnspireerd donker thema (`#0D0F14` achtergrond, `#161A23` kaarten, vurig koraalrood `#FF3B5C` als primaire wekker-accentkleur, heldere typografie met grote cijfers voor tijden en duidelijke afteltimers).
