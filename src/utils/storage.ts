import { createDefaultAppState } from '../data/defaultData';
import { AppState } from '../types';
import { parseAndNormalizeImportedJson } from './jsonImport';
import { upgradeCachedRkasIfLegacy } from './rkasUpdates';
import { mergeRealisasiReport } from './realisasiReporting';
import { mergeStrategicPlan } from './strategicPlan';

const STORAGE_KEY = 'sim_bosp_alsix_2027_v8';
const PREV_STORAGE_KEY = 'sim_bosp_alsix_2027_v7';

export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const defaults = createDefaultAppState();
      const prevRaw = window.localStorage.getItem(PREV_STORAGE_KEY);
      if (prevRaw) {
        try {
          const prevParsed = JSON.parse(prevRaw) as Partial<AppState>;
          if (prevParsed?.manualChecklist) {
            return {
              ...defaults,
              manualChecklist: {
                ...defaults.manualChecklist,
                ...prevParsed.manualChecklist,
              },
            };
          }
        } catch {
          // Ignore malformed legacy storage
        }
      }
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createDefaultAppState();
    if (!parsed || typeof parsed !== 'object' || !parsed.school || !parsed.meeting) {
      return defaults;
    }
    const rawItems = Array.isArray(parsed.rkasItems)
      ? parsed.rkasItems
      : defaults.rkasItems;

    return {
      ...defaults,
      ...parsed,
      school: { ...defaults.school, ...parsed.school },
      meeting: { ...defaults.meeting, ...parsed.meeting },
      sisaDana2026: { ...defaults.sisaDana2026, ...parsed.sisaDana2026 },
      manualChecklist: {
        ...defaults.manualChecklist,
        ...parsed.manualChecklist,
      },
      staff: Array.isArray(parsed.staff) ? parsed.staff : defaults.staff,
      participants: Array.isArray(parsed.participants)
        ? parsed.participants
        : defaults.participants,
      raporPendidikan: Array.isArray(parsed.raporPendidikan)
        ? parsed.raporPendidikan
        : defaults.raporPendidikan,
      rkasItems: upgradeCachedRkasIfLegacy(rawItems, defaults.rkasItems),
      notulenAgendas: Array.isArray(parsed.notulenAgendas)
        ? parsed.notulenAgendas
        : defaults.notulenAgendas,
      calendarMilestones: Array.isArray(parsed.calendarMilestones)
        ? parsed.calendarMilestones
        : defaults.calendarMilestones,
      strategicPlan: mergeStrategicPlan(parsed.strategicPlan),
      realisasiReport: mergeRealisasiReport(parsed.realisasiReport, {
        school: { ...defaults.school, ...parsed.school },
        sisaDana2026: { ...defaults.sisaDana2026, ...parsed.sisaDana2026 },
      }),
    };
  } catch {
    return createDefaultAppState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Gagal menyimpan state ke LocalStorage:', err);
  }
}

export function resetAppStateStorage(): AppState {
  const fresh = createDefaultAppState();
  saveAppState(fresh);
  return fresh;
}

export function exportStateAsJson(state: AppState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `backup-sim-bosp-alsix-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function validateImportedJson(rawText: string): AppState {
  return parseAndNormalizeImportedJson(rawText);
}
