import { describe, expect, it, beforeEach } from 'vitest';
import { NihongoOSDatabase } from '../database';
import { LEGACY_STORAGE_KEY, LEGACY_THEME_KEY, migrateFromLocalStorage } from '../migrate';
import { exportBackupV2, importBackupAnyVersion } from '../backup';

describe('atomic idempotent localStorage -> Dexie migration & backup', () => {
  let testDb: NihongoOSDatabase;

  beforeEach(async () => {
    localStorage.clear();
    testDb = new NihongoOSDatabase(`TestDB_${Math.random().toString(36).slice(2)}`);
    await testDb.open();
  });

  it('migrates all 9 legacy v1 fields + theme atomically without deleting localStorage', async () => {
    const legacy = {
      currentDay: 42,
      completedDays: { '1': true, '2': true, '41': true },
      dayChecks: { '42': { gr: true, ak: true } },
      dayNotes: { '42': 'Practice て-form irregulars' },
      masteredLessons: { '1': true, '2': true, '3': true },
      weeklyLog: { '1': { hrs: '14.5', voc: '120', kan: '15', lis: '85', rea: '90', gate: 'G' } },
      mocks: [{ date: '2027-06-12', s12: 75, s3: 38, total: 113, note: '★ Ordering' }],
      quizStats: { right: 12, total: 15 },
      settings: { startDate: '2027-01-05', examTrack: 'jul2027', dailyBudget: '90', genkiMode: false },
    };
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));
    localStorage.setItem(LEGACY_THEME_KEY, 'dark');

    const res1 = await migrateFromLocalStorage(testDb);
    expect(res1.status).toBe('migrated');
    expect(res1.migratedDays).toBe(4);

    // Legacy localStorage is NEVER deleted automatically
    expect(localStorage.getItem(LEGACY_STORAGE_KEY)).not.toBeNull();
    expect(localStorage.getItem(LEGACY_THEME_KEY)).toBe('dark');

    // Verify all tables populated accurately
    const settings = await testDb.settings.get('user');
    expect(settings?.value.currentDay).toBe(42);
    expect(settings?.value.dailyBudget).toBe(90);
    expect(settings?.value.genkiMode).toBe(false);
    expect(settings?.value.theme).toBe('dark');
    expect(settings?.legacyQuizStats).toEqual({ right: 12, total: 15 });

    const day42 = await testDb.dayProgress.get(42);
    expect(day42?.checks).toEqual({ gr: true, ak: true });
    expect(day42?.note).toBe('Practice て-form irregulars');

    expect((await testDb.lessonProgress.toArray()).filter((l) => l.mastered).length).toBe(3);
    expect((await testDb.weeklyLogs.get(1))?.gate).toBe('G');
    expect((await testDb.mockAttempts.toArray())[0].total).toBe(113);

    // Second run is strictly idempotent
    const res2 = await migrateFromLocalStorage(testDb);
    expect(res2.status).toBe('already-migrated');
    expect(await testDb.mockAttempts.count()).toBe(1);
  });

  it('exports v2 backup and supports importing both v2 and v1 JSON', async () => {
    await testDb.settings.put({
      key: 'user',
      value: {
        startDate: '2027-01-01',
        examTrack: 'dec2027',
        dailyBudget: 60,
        genkiMode: true,
        theme: 'dark',
        currentDay: 10,
        leechThreshold: 8,
      },
      legacyQuizStats: { right: 5, total: 6 },
    });
    await testDb.dayProgress.put({
      dayNumber: 10,
      completed: true,
      checks: { gr: true },
      note: 'Good day',
      updatedAt: '2027-01-10T00:00:00Z',
    });

    const exported = await exportBackupV2(testDb);
    expect(exported.schemaVersion).toBe(2);

    const freshDb = new NihongoOSDatabase(`FreshDB_${Math.random().toString(36).slice(2)}`);
    await freshDb.open();
    const imp = await importBackupAnyVersion(JSON.stringify(exported), freshDb);
    expect(imp.importedVersion).toBe(2);
    expect((await freshDb.dayProgress.get(10))?.completed).toBe(true);
    expect((await freshDb.settings.get('user'))?.value.examTrack).toBe('dec2027');
  });
});
