# Hilal — İslami Yaşam & Ramazan Rehberi (Islamic & Ramadan Companion)

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![Expo SDK](https://img.shields.io/badge/Expo-SDK%2054-000020.svg)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React%20Native-0.81.5-61DAFB.svg)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6.svg)](https://www.typescriptlang.org)

> **Çift Dilli Dokümantasyon / Bilingual Documentation:** Türkçe dokümantasyon aşağıda yer almaktadır. Scroll down for the **English README**.

---

## 🇹🇷 Türkçe Proje Tanıtımı

**Hilal**, Expo SDK 54 ve React Native (TypeScript) ile geliştirilmiş, **%100 sunucusuz (offline-first)** çalışan açık kaynaklı bir İslami yaşam, Kur'an-ı Kerim ve Ramazan rehberi mobil uygulamasıdır. Herhangi bir arka uç sunucusu, veritabanı veya ücretli API anahtarı gerektirmez; namaz vakitleri cihaz üzerinde astronomik olarak hesaplanır ve Kur'an/Mushaf veri setleri çevrimdışı olarak uygulamaya gömülüdür.

### Öne Çıkan Özellikler

- **Çevrimdışı Namaz Vakitleri & İmsakiye:** `adhan` kütüphanesi ile cihaz üzerinde hesaplama; Türkiye (Diyanet açı uyumlu), MWL, ISNA, Mısır, Mekke (Ummu'l-Kura), Karachi ve Tahran olmak üzere 7 hesaplama metodu + Türkiye'nin 81 ili ve tüm ilçeleri için gömülü koordinat veritabanı.
- **Akıllı Bildirimler & Ramazan Modu:** Vakit öncesi erken uyarılar (`0–30 dk`), Sahur (`30/45/60 dk`) ve İftar (`10/15/30 dk`) hatırlatıcıları ve ana ekranda canlı İftar/Sahur geri sayımı.
- **604 Sayfa Çevrimdışı Mushaf:** Yüksek çözünürlüklü `.webp` Mushaf sayfaları, `1x–4x` yakınlaştırma, cüz/sure/sayfa hızlı geçiş menüsü ve ayet koordinat haritası.
- **Çevrimdışı Kur'an-ı Kerim & Çift Dilli Meal Arama:** 114 sure / 6.236 ayet Arapça metin, **Türkçe Diyanet Meali** ve **İngilizce Saheeh International Meali** ile internet gerektirmeyen anlık kelime arama.
- **5 Kâri ile Arka Planda Sesli Kur'an:** Al-Afasy, Al-Husary, Abdul Basit, As-Sudais ve Al-Minshawi seslendirmeleri (`0.75x–1.5x` hız ve tekrar modlarıyla arka planda oynatma).
- **İbadet Takip Araçları:** 604 sayfalık **Hatim Takipçisi**, kaçırılan vakitleri Kaza sayacına senkronize eden **Günlük İbadet ve Oruç Çizelgesi**, canlı **Kıble Pusulası**, animasyonlu **Tesbih & Zikir Sayacı**, **130 Dua**, **100 Hadis**, **99 Esmaül Hüsna**, **Zekât & Fitre Hesaplayıcı** ve **Adım Adım Namaz & Abdest Rehberi**.
- **Çok Dilli Arayüz:** Türkçe (`tr`), İngilizce (`en`), Arapça (`ar` — RTL) ve Malayca (`ms`) arayüz desteği + Açık/Koyu tema.

### Hızlı Kurulum (Geliştirme Ortamı)

Gereksinimler: **Node.js 20+** ve **npm**.

```bash
# 1. Depoyu klonlayın
git clone https://github.com/serhat4806-cpu/Hilal-Ramadan-Guide.git
cd Hilal-Ramadan-Guide

# 2. Bağımlılıkları yükleyin
npm install

# 3. Tip kontrolü, lint ve birim testlerini çalıştırın
npm run verify

# 4. Expo geliştirme sunucusunu başlatın
npm start
```

### Klasör Yapısı

```text
├── app/                  # Expo Router v6 ekranları ve sekme navigasyonu
├── assets/               # Uygulama ikonları ve 604 sayfa .webp Mushaf görselleri
├── components/           # Yeniden kullanılabilir arayüz bileşenleri ve mini ses oynatıcı
├── constants/            # Renk paleti (colors.ts), vakit metodları ve uygulama yapılandırması
├── contexts/             # Tema, dil, ses oynatıcı ve uygulama içi durum yöneticileri
├── data/                 # Çevrimdışı Kur'an (AR/TR/EN), 81 il/ilçe, dua ve hadis veri setleri
├── i18n/                 # TR, EN, AR ve MS çeviri sözlükleri
├── lib/                  # Yerel depolama, bildirimler, hatim ve günlük takip yardımcıları
├── plugins/              # Android 15/16 medya ön plan servisi Expo eklentisi
├── services/             # Namaz vakti hesaplama, konum ve Kur'an arama servisleri
└── __tests__/            # Jest birim testleri (8 test paketi, 46 test)
```

### Derleme (EAS Build)

```bash
npm install -g eas-cli
eas login
eas init
eas build -p android --profile preview      # Test amaçlı Android APK
eas build -p android --profile production   # Google Play AAB
eas build -p ios --profile production       # Apple App Store IPA
```

### Veri Kaynakları ve Teşekkür

| Veri / Servis | Kaynak |
| :--- | :--- |
| **Namaz Vakitleri Hesaplama** | [`adhan`](https://github.com/batoulapps/adhan-js) (MIT) — %100 cihaz içi astronomik hesaplama |
| **Kur'an Arapça Metin** | Al-Quran Cloud / Tanzil (`quran-simple`, 6.236 ayet) |
| **Türkçe Meal** | Diyanet İşleri Başkanlığı Meali (Tanzil veri seti) |
| **İngilizce Meal** | Saheeh International (`en.sahih`, Al-Quran Cloud) |
| **Sesli Kur'an Akışı** | Islamic Network CDN (`cdn.islamic.network`) |
| **Yedek Konum İsimlendirme** | OpenStreetMap Nominatim (`nominatim.openstreetmap.org`) |

### Lisans

Bu proje [MIT Lisansı](./LICENSE) altında açık kaynak olarak sunulmaktadır.

---

## 🌍 English Overview

**Hilal** is an open-source, **100% serverless (offline-first)** Islamic lifestyle, Quran Mushaf, and Ramadan companion mobile application built with **Expo SDK 54**, **React Native 0.81.5**, and **TypeScript**. Prayer times and Qibla bearings are computed astronomically on-device, and the full Arabic Quran, English & Turkish translations, and 604 Mushaf pages work completely offline.

### Key Features

- **On-Device Prayer Times & Timetable:** Powered by `adhan` supporting 7 global calculation methods (ISNA, MWL, Umm al-Qura, Egypt, Karachi, Tehran, and Turkey Diyanet) with GPS and offline city selection.
- **Smart Notifications & Ramadan Reminders:** Pre-adhan alerts (`0–30 min`), Suhoor/Iftar reminders, and a live Suhoor/Iftar countdown card.
- **Offline 604-Page Mushaf:** High-resolution `.webp` Mushaf pages with `1x–4x` pinch zoom, Juz/Surah/Page quick jump, and ayah coordinate mapping.
- **Offline Bilingual Quran & Instant Search:** Complete 6,236 Arabic verses paired with **Saheeh International (English)** and **Diyanet (Turkish)** translations, including instant offline keyword search.
- **Background Audio Quran (5 Reciters):** Verse-by-verse streaming via `cdn.islamic.network` (Al-Afasy, Al-Husary, Abdul Basit, As-Sudais, Al-Minshawi) with speed (`0.75x–1.5x`) and repeat controls.
- **Worship & Retention Tools:** 604-page Hatim progress tracker, Daily Worship & Fasting log synced with a Qada missed-prayer counter, live Qibla compass, animated Tasbih & Dhikr counter, 130 Duas (EN/TR), 100 Hadiths (EN/TR), 99 Names of Allah (EN/TR), Zakat calculator, Step-by-Step Prayer & Ablution Guide (EN/TR), and a 4-language UI (`en`, `tr`, `ar`, `ms`).

### Getting Started

Prerequisites: **Node.js 20+** and **npm**.

```bash
git clone https://github.com/serhat4806-cpu/Hilal-Ramadan-Guide.git
cd Hilal-Ramadan-Guide
npm install
npm run verify   # Runs TypeScript check + ESLint + 46 Jest unit tests
npm start        # Starts Expo dev server
```

### License

Released under the [MIT License](./LICENSE).
