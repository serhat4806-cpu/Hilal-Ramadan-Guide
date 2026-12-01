import quranPages from '@/data/quran_pages.json';
import { getSurahMushafPage } from '@/lib/surah-to-mushaf-page';

type PageEntry = { surah: number; ayah: number; x: number; y: number };
type QuranPagesData = Record<string, PageEntry[]>;

let _ayahPageMap: Record<string, number> | null = null;

function buildAyahPageMap(): Record<string, number> {
  if (_ayahPageMap) return _ayahPageMap;
  const map: Record<string, number> = {};
  const pages = quranPages as unknown as QuranPagesData;
  for (const [pageStr, ayahs] of Object.entries(pages)) {
    const page = Number(pageStr);
    for (const entry of ayahs) {
      const key = `${entry.surah}:${entry.ayah}`;
      if (!(key in map)) {
        map[key] = page;
      }
    }
  }
  _ayahPageMap = map;
  return map;
}

export function getAyahMushafPage(surahId: number, ayahNumber: number): number {
  const map = buildAyahPageMap();
  const key = `${surahId}:${ayahNumber}`;
  return map[key] ?? getSurahMushafPage(surahId);
}

export interface JuzInfo {
  juz: number;
  surah: number;
  ayah: number;
}

export const JUZ_DATA: JuzInfo[] = [
  { juz: 1,  surah: 1,  ayah: 1  },
  { juz: 2,  surah: 2,  ayah: 142 },
  { juz: 3,  surah: 2,  ayah: 253 },
  { juz: 4,  surah: 3,  ayah: 92  },
  { juz: 5,  surah: 4,  ayah: 24  },
  { juz: 6,  surah: 4,  ayah: 147 },
  { juz: 7,  surah: 5,  ayah: 82  },
  { juz: 8,  surah: 6,  ayah: 111 },
  { juz: 9,  surah: 7,  ayah: 88  },
  { juz: 10, surah: 8,  ayah: 41  },
  { juz: 11, surah: 9,  ayah: 93  },
  { juz: 12, surah: 11, ayah: 6   },
  { juz: 13, surah: 12, ayah: 53  },
  { juz: 14, surah: 15, ayah: 1   },
  { juz: 15, surah: 17, ayah: 1   },
  { juz: 16, surah: 18, ayah: 75  },
  { juz: 17, surah: 21, ayah: 1   },
  { juz: 18, surah: 23, ayah: 1   },
  { juz: 19, surah: 25, ayah: 21  },
  { juz: 20, surah: 27, ayah: 56  },
  { juz: 21, surah: 29, ayah: 46  },
  { juz: 22, surah: 33, ayah: 31  },
  { juz: 23, surah: 36, ayah: 28  },
  { juz: 24, surah: 39, ayah: 32  },
  { juz: 25, surah: 41, ayah: 47  },
  { juz: 26, surah: 46, ayah: 1   },
  { juz: 27, surah: 51, ayah: 31  },
  { juz: 28, surah: 58, ayah: 1   },
  { juz: 29, surah: 67, ayah: 1   },
  { juz: 30, surah: 78, ayah: 1   },
];

export function getJuzForSurah(surahId: number, surahJuzField: number): number {
  return surahJuzField;
}

export function getJuzStartPage(juz: number): number {
  const entry = JUZ_DATA.find(j => j.juz === juz);
  if (!entry) return 1;
  return getAyahMushafPage(entry.surah, entry.ayah);
}
