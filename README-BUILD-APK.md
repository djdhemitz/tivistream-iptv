# TiviStream — Auto-Build APK via GitHub Actions

Proyek ini sudah dilengkapi workflow **GitHub Actions** (`.github/workflows/build-apk.yml`), konfigurasi **Capacitor Android** (`capacitor.config.json`), dan skrip konfigurasi Android TV (`scripts/configure-android.mjs`).

## Cara Build APK Otomatis di GitHub (Gratis, Tanpa Android Studio)
1. **Push ke GitHub** (langsung lewat tombol *Export / Push to GitHub* atau unggah isi file `TiviStream-Android-APK-Kit.zip` ke repository GitHub baru).
2. Buka tab **Actions** di repository GitHub Anda.
3. Workflow **Build TiviStream Android APK** akan berjalan otomatis setiap kali ada `push` ke branch `main`/`master` (atau klik **Run workflow** secara manual untuk memilih `debug` atau `release`).
4. Setelah selesai (~2–3 menit), unduh file **`.apk`** siap pasang dari:
   - Tab **Actions → Build TiviStream Android APK → Artifacts → `TiviStream-Android-APK`**, atau
   - Menu **Releases** di halaman kanan repository GitHub (jika opsi *Publish APK to GitHub Releases* aktif).
5. Transfer file `TiviStream-IPTV-*.apk` ke HP Android atau Android TV (Google TV / Mi Box / STB), lalu install.

## Cara Build APK Lokal (Jika Punya Node.js & Android SDK)
```bash
npm install
npm install @capacitor/core@^7.0.0 @capacitor/cli@^7.0.0 @capacitor/android@^7.0.0
npm run build
npx cap add android
node scripts/configure-android.mjs
npx cap sync android
cd android && ./gradlew assembleDebug
```
File APK hasil kompilasi akan berada di `android/app/build/outputs/apk/debug/app-debug.apk`.
