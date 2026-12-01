/**
 * Merkezi Uygulama Kimlik ve İletişim Yapılandırması / Centralized App Identity Config
 *
 * Uygulama adı, geliştirici/proje künyesi ve iletişim bilgilerini tek noktadan yönetir.
 * Manages display name, project attribution, and contact metadata from a single file.
 */
export const BRAND = {
  /** Uygulama adı / Display name shown on Splash, About, Privacy Policy, and More screens */
  appName: 'Hilal',

  /** Paylaşım metni imzası / Signature appended when users share a Dua or Hadith */
  shareSignature: 'Hilal App',

  /** Geliştirici veya yayıncı adı / Publisher or studio name */
  developerName: 'Hilal Studio',

  /** Destek ve gizlilik iletişim e-postası / Support & privacy contact email (replace before store submission) */
  supportEmail: 'support@example.com',

  /** Telif yılı / Copyright year */
  copyrightYear: '2026',

  /** Gizlilik politikası son güncelleme tarihi / Privacy policy last updated labels */
  privacyLastUpdatedTr: 'Son güncelleme: Kasım 2026',
  privacyLastUpdatedEn: 'Last updated: November 2026',

  /**
   * OpenStreetMap Nominatim kullanım politikasına uygun User-Agent başlığı.
   * OSM Usage Policy requires an identifiable application name and contact address.
   */
  get nominatimUserAgent(): string {
    return `${this.appName.replace(/\s+/g, '')}/1.3 (${this.supportEmail})`;
  },
} as const;
