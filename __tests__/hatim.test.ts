jest.mock('@/lib/logger', () => ({ logError: jest.fn() }));

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  HATIM_TOTAL_PAGES,
  createDefaultHatimProgress,
  getJuzPageRange,
  getJuzStatus,
  loadHatimProgress,
  recordMushafPageVisit,
  recordPageRead,
  resetHatimProgress,
  toggleJuzRead,
} from '@/lib/hatim';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('getJuzPageRange', () => {
  it('spans pages 1..604 contiguously across all 30 juz', () => {
    const first = getJuzPageRange(1);
    const last = getJuzPageRange(30);
    expect(first.startPage).toBe(1);
    expect(last.endPage).toBe(HATIM_TOTAL_PAGES);

    for (let juz = 1; juz <= 30; juz++) {
      const range = getJuzPageRange(juz);
      expect(range.startPage).toBeLessThanOrEqual(range.endPage);
      if (juz > 1) {
        const prev = getJuzPageRange(juz - 1);
        expect(range.startPage).toBe(prev.endPage + 1);
      }
    }
  });
});

describe('recordPageRead', () => {
  it('marks each page once, updates lastPage, and resets daily count on a new date', () => {
    const day1 = createDefaultHatimProgress('2026-11-27');
    const after42 = recordPageRead(day1, 42, '2026-11-27');
    expect(after42.lastPage).toBe(42);
    expect(after42.readPages).toEqual([42]);
    expect(after42.todayPagesRead).toBe(1);

    // Revisiting page 42 does not double-count.
    const revisit = recordPageRead(after42, 42, '2026-11-27');
    expect(revisit.readPages).toEqual([42]);
    expect(revisit.todayPagesRead).toBe(1);

    // Next day resets todayPagesRead and counts the new page as 1 for the new day.
    const day2 = recordPageRead(revisit, 43, '2026-11-28');
    expect(day2.todayDate).toBe('2026-11-28');
    expect(day2.todayPagesRead).toBe(1);
    expect(day2.readPages).toEqual([42, 43]);
  });
});

describe('toggleJuzRead & resetHatimProgress', () => {
  it('toggles a full juz completed and back to empty', () => {
    const start = createDefaultHatimProgress('2026-11-27');
    expect(getJuzStatus(start, 1)).toBe('empty');

    const completed = toggleJuzRead(start, 1, '2026-11-27');
    expect(getJuzStatus(completed, 1)).toBe('completed');

    const cleared = toggleJuzRead(completed, 1, '2026-11-27');
    expect(getJuzStatus(cleared, 1)).toBe('empty');
  });

  it('preserves dailyGoal and increments completedHatims when reset with markCompleted=true', () => {
    const base = { ...createDefaultHatimProgress('2026-11-27'), dailyGoal: 30, readPages: [1, 2] };
    const next = resetHatimProgress(base, true, '2026-11-27');
    expect(next.readPages).toEqual([]);
    expect(next.lastPage).toBe(1);
    expect(next.dailyGoal).toBe(30);
    expect(next.completedHatims).toBe(1);
  });

  it('persists visited pages through AsyncStorage', async () => {
    await recordMushafPageVisit(15);
    const loaded = await loadHatimProgress();
    expect(loaded.lastPage).toBe(15);
    expect(loaded.readPages).toEqual([15]);
  });
});
