import {
  CAR_SKINS,
  CUSTOM_LIVERIES,
  CarLiverySpec,
  CarSkinId,
  CarSpec,
  DailyChallengeSpec,
  DailyChallengeState,
  DailyRewardSpec,
  LiveryId,
  PLAYER_TITLES,
  TitleId,
} from '../types/game';

const DAILY_STORAGE_KEY = 'touge_drift_daily_challenge_v1';

export const DAILY_CHALLENGE_POOL: DailyChallengeSpec[] = [
  {
    id: 'akina_rain_score',
    title: 'Penari Hujan Akina',
    description: 'Kumpul 12,000 mata drift di Akina · Naik Gunung dalam cuaca Hujan.',
    metric: 'drift_score',
    target: 12000,
    unitLabel: 'mata',
    requiredMap: 'mountain',
    requiredWeather: 'rain',
    reward: { type: 'title', titleId: 'rain_dancer' },
  },
  {
    id: 'ae86_gold_combo',
    title: 'Roh Panda AE86',
    description: 'Hasilkan satu kombo drift bernilai 3,200+ mata menggunakan AE86.',
    metric: 'single_drift',
    target: 3200,
    unitLabel: 'mata/kombo',
    requiredCar: 'ae86',
    reward: { type: 'livery', liveryId: 'fujiwara_gold' },
  },
  {
    id: 'tokyo_apex_hunt',
    title: 'Pemburu Apex Shuto',
    description: 'Sentuh 6 zon Apex Drift di Tokyo · Jalan Bandar.',
    metric: 'apex_hits',
    target: 6,
    unitLabel: 'apex',
    requiredMap: 'city',
    reward: { type: 'livery', liveryId: 'tokyo_cyber' },
  },
  {
    id: 'fd3s_crimson_slide',
    title: 'Naga Merah Rotary',
    description: 'Drift selama 22 saat jumlah keseluruhan dengan RX-7 FD3S.',
    metric: 'drift_time_sec',
    target: 22,
    unitLabel: 'saat',
    requiredCar: 'fd3s',
    reward: { type: 'livery', liveryId: 'crimson_dragon' },
  },
  {
    id: 'combo_5x_master',
    title: 'Rantai Kombo 5x',
    description: 'Capai pengganda kombo 5x dalam satu larian drift di mana-mana litar.',
    metric: 'max_combo',
    target: 5,
    unitLabel: 'x kombo',
    reward: { type: 'title', titleId: 'smoke_emperor' },
  },
  {
    id: 'r34_midnight_win',
    title: 'Penguasa Malam GT-R',
    description: 'Menang 2 perlumbaan Lumba vs Bot menggunakan Skyline GT-R R34.',
    metric: 'race_wins',
    target: 2,
    unitLabel: 'menang',
    requiredCar: 'r34',
    reward: { type: 'livery', liveryId: 'midnight_purple' },
  },
  {
    id: 'hakone_touge_phantom',
    title: 'Bayangan Hakone',
    description: 'Kumpul 15,000 mata drift di Hakone · Jalan Biasa.',
    metric: 'drift_score',
    target: 15000,
    unitLabel: 'mata',
    requiredMap: 'circuit',
    reward: { type: 'title', titleId: 'touge_phantom' },
  },
  {
    id: 'akina_snow_frost',
    title: 'Cabaran Salji Gunung',
    description: 'Kumpul 8,000 mata drift di Akina semasa cuaca Salji.',
    metric: 'drift_score',
    target: 8000,
    unitLabel: 'mata',
    requiredMap: 'mountain',
    requiredWeather: 'snow',
    reward: { type: 'livery', liveryId: 'frost_akina' },
  },
  {
    id: 's15_sakura_angle',
    title: 'Sudut Tajam Silvia',
    description: 'Drift selama 18 saat pada sudut ≥28° menggunakan Silvia S15.',
    metric: 'drift_time_sec',
    target: 18,
    unitLabel: 'saat',
    requiredCar: 's15',
    minSlipAngleDeg: 28,
    reward: { type: 'livery', liveryId: 'sakura_bloom' },
  },
  {
    id: 'suzuka_apex_surgeon',
    title: 'Pakar Chicane Suzuka',
    description: 'Sentuh 7 zon Apex Drift di Suzuka GP · Litar F1.',
    metric: 'apex_hits',
    target: 7,
    unitLabel: 'apex',
    requiredMap: 'f1',
    reward: { type: 'title', titleId: 'apex_surgeon' },
  },
  {
    id: 'fog_stealth_run',
    title: 'Larian Kabus Senyap',
    description: 'Hasilkan satu kombo drift 2,800+ mata dalam cuaca Kabus.',
    metric: 'single_drift',
    target: 2800,
    unitLabel: 'mata/kombo',
    requiredWeather: 'fog',
    reward: { type: 'livery', liveryId: 'stealth_matte' },
  },
  {
    id: 'tokyo_outlaw_run',
    title: 'Penakluk Jalan Bandar',
    description: 'Kumpul 18,000 mata drift di Tokyo · Jalan Bandar.',
    metric: 'drift_score',
    target: 18000,
    unitLabel: 'mata',
    requiredMap: 'city',
    reward: { type: 'title', titleId: 'tokyo_outlaw' },
  },
  {
    id: 'emerald_viper_race',
    title: 'Pemburu Litar GP',
    description: 'Menang 2 perlumbaan Lumba vs Bot di Suzuka GP · Litar F1.',
    metric: 'race_wins',
    target: 2,
    unitLabel: 'menang',
    requiredMap: 'f1',
    reward: { type: 'livery', liveryId: 'emerald_viper' },
  },
  {
    id: 'initial_legend_run',
    title: 'Ujian Legenda Initial',
    description: 'Hasilkan satu kombo drift raksasa 5,000+ mata di mana-mana litar.',
    metric: 'single_drift',
    target: 5000,
    unitLabel: 'mata/kombo',
    reward: { type: 'title', titleId: 'drift_legend' },
  },
  {
    id: 'ice_king_slide',
    title: 'Pengawal Ais Touge',
    description: 'Drift selama 20 saat dalam cuaca Salji di mana-mana litar.',
    metric: 'drift_time_sec',
    target: 20,
    unitLabel: 'saat',
    requiredWeather: 'snow',
    reward: { type: 'title', titleId: 'ice_king' },
  },
  {
    id: 'sakura_drifter_combo',
    title: 'Alunan Sakura',
    description: 'Kumpul 14,000 mata drift tanpa mengira kereta atau cuaca.',
    metric: 'drift_score',
    target: 14000,
    unitLabel: 'mata',
    reward: { type: 'title', titleId: 'sakura_drifter' },
  },
];

export function getLocalDayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDayKey(now = new Date()): string {
  const prev = new Date(now);
  prev.setDate(prev.getDate() - 1);
  return getLocalDayKey(prev);
}

export function getMsUntilLocalMidnight(now = new Date()): number {
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0);
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

function hashDayKey(dayKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getChallengeForDay(
  dayKey: string,
  unlockedLiveries: LiveryId[],
  unlockedTitles: TitleId[],
): DailyChallengeSpec {
  const idx = hashDayKey(dayKey) % DAILY_CHALLENGE_POOL.length;
  const base = DAILY_CHALLENGE_POOL[idx];

  // If the day's scheduled reward is already owned, upgrade it to an unowned reward so players keep unlocking new items!
  let reward: DailyRewardSpec = base.reward;
  if (reward.type === 'livery' && unlockedLiveries.includes(reward.liveryId)) {
    const nextLivery = CUSTOM_LIVERIES.find((l) => !unlockedLiveries.includes(l.id));
    if (nextLivery) {
      reward = { type: 'livery', liveryId: nextLivery.id };
    } else {
      const nextTitle = PLAYER_TITLES.find((t) => !unlockedTitles.includes(t.id));
      if (nextTitle) reward = { type: 'title', titleId: nextTitle.id };
    }
  } else if (reward.type === 'title' && unlockedTitles.includes(reward.titleId)) {
    const nextTitle = PLAYER_TITLES.find((t) => !unlockedTitles.includes(t.id));
    if (nextTitle) {
      reward = { type: 'title', titleId: nextTitle.id };
    } else {
      const nextLivery = CUSTOM_LIVERIES.find((l) => !unlockedLiveries.includes(l.id));
      if (nextLivery) reward = { type: 'livery', liveryId: nextLivery.id };
    }
  }

  return { ...base, reward };
}

interface StoredDailyData {
  dayKey: string;
  challengeId: string;
  progress: number;
  completed: boolean;
  completedAt: number | null;
  streakDays: number;
  lastCompletedDayKey: string | null;
  totalCompleted: number;
  unlockedLiveries: LiveryId[];
  unlockedTitles: TitleId[];
  equippedLivery: LiveryId;
  equippedTitle: TitleId | null;
}

const VALID_LIVERY_IDS = new Set<LiveryId>([
  'default',
  ...CUSTOM_LIVERIES.map((l) => l.id),
]);

const VALID_TITLE_IDS = new Set<TitleId>(PLAYER_TITLES.map((t) => t.id));

export interface DailyChallengeManagerState {
  state: DailyChallengeState;
  lastCompletedDayKey: string | null;
}

export function loadDailyChallengeManagerState(now = new Date()): DailyChallengeManagerState {
  const todayKey = getLocalDayKey(now);
  const prevKey = getPreviousDayKey(now);
  const msUntilReset = getMsUntilLocalMidnight(now);

  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredDailyData>;
      const unlockedLiveries = Array.isArray(parsed.unlockedLiveries)
        ? parsed.unlockedLiveries.filter(
            (id): id is LiveryId => id !== 'default' && VALID_LIVERY_IDS.has(id),
          )
        : [];
      const unlockedTitles = Array.isArray(parsed.unlockedTitles)
        ? parsed.unlockedTitles.filter((id): id is TitleId => VALID_TITLE_IDS.has(id))
        : [];

      const equippedLivery: LiveryId =
        parsed.equippedLivery &&
        (parsed.equippedLivery === 'default' || unlockedLiveries.includes(parsed.equippedLivery))
          ? parsed.equippedLivery
          : 'default';

      const equippedTitle: TitleId | null =
        parsed.equippedTitle && unlockedTitles.includes(parsed.equippedTitle)
          ? parsed.equippedTitle
          : null;

      const lastCompletedDayKey =
        typeof parsed.lastCompletedDayKey === 'string' ? parsed.lastCompletedDayKey : null;

      const streakAlive =
        lastCompletedDayKey === todayKey || lastCompletedDayKey === prevKey;
      const streakDays =
        streakAlive && typeof parsed.streakDays === 'number'
          ? Math.max(0, Math.floor(parsed.streakDays))
          : 0;

      const totalCompleted =
        typeof parsed.totalCompleted === 'number'
          ? Math.max(0, Math.floor(parsed.totalCompleted))
          : 0;

      const isSameDay = parsed.dayKey === todayKey;
      const challenge = getChallengeForDay(todayKey, unlockedLiveries, unlockedTitles);

      if (isSameDay) {
        const progress =
          typeof parsed.progress === 'number' ? Math.max(0, parsed.progress) : 0;
        const completed = Boolean(parsed.completed);
        return {
          lastCompletedDayKey,
          state: {
            dayKey: todayKey,
            challenge,
            progress: completed ? challenge.target : Math.min(challenge.target, progress),
            completed,
            completedAt: typeof parsed.completedAt === 'number' ? parsed.completedAt : null,
            msUntilReset,
            streakDays,
            totalCompleted,
            unlockedLiveries,
            unlockedTitles,
            equippedLivery,
            equippedTitle,
          },
        };
      }

      return {
        lastCompletedDayKey,
        state: {
          dayKey: todayKey,
          challenge,
          progress: 0,
          completed: false,
          completedAt: null,
          msUntilReset,
          streakDays,
          totalCompleted,
          unlockedLiveries,
          unlockedTitles,
          equippedLivery,
          equippedTitle,
        },
      };
    }
  } catch {
    // ignore corrupted local storage
  }

  const challenge = getChallengeForDay(todayKey, [], []);
  return {
    lastCompletedDayKey: null,
    state: {
      dayKey: todayKey,
      challenge,
      progress: 0,
      completed: false,
      completedAt: null,
      msUntilReset,
      streakDays: 0,
      totalCompleted: 0,
      unlockedLiveries: [],
      unlockedTitles: [],
      equippedLivery: 'default',
      equippedTitle: null,
    },
  };
}

export function saveDailyChallengeManagerState(mgr: DailyChallengeManagerState): void {
  const { state, lastCompletedDayKey } = mgr;
  const payload: StoredDailyData = {
    dayKey: state.dayKey,
    challengeId: state.challenge.id,
    progress: state.progress,
    completed: state.completed,
    completedAt: state.completedAt,
    streakDays: state.streakDays,
    lastCompletedDayKey,
    totalCompleted: state.totalCompleted,
    unlockedLiveries: state.unlockedLiveries,
    unlockedTitles: state.unlockedTitles,
    equippedLivery: state.equippedLivery,
    equippedTitle: state.equippedTitle,
  };
  try {
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function getLiverySpec(liveryId: LiveryId): CarLiverySpec | null {
  if (liveryId === 'default') return null;
  return CUSTOM_LIVERIES.find((l) => l.id === liveryId) ?? null;
}

export function applyLiveryToCarSpec(baseSpec: CarSpec, liveryId: LiveryId): CarSpec & { stripeColor?: number } {
  const livery = getLiverySpec(liveryId);
  if (!livery) return baseSpec;
  return {
    ...baseSpec,
    primaryColor: livery.primaryColor,
    secondaryColor: livery.secondaryColor,
    rimColor: livery.rimColor,
    caliperColor: livery.caliperColor,
    accentHex: livery.accentHex,
    stripeColor: livery.stripeColor,
  };
}

export function resolveCarRenderSpec(
  baseSpec: CarSpec,
  carSkinId: CarSkinId,
  liveryId: LiveryId,
): CarSpec & { stripeColor?: number } {
  if (liveryId !== 'default') {
    return applyLiveryToCarSpec(baseSpec, liveryId);
  }
  if (carSkinId === 'default') return baseSpec;
  const skin = CAR_SKINS.find((s) => s.id === carSkinId);
  if (!skin) return baseSpec;
  return {
    ...baseSpec,
    primaryColor: skin.primaryColor,
    secondaryColor: skin.secondaryColor,
    rimColor: skin.rimColor,
    caliperColor: skin.caliperColor,
    accentHex: skin.accentHex,
    stripeColor: skin.stripeColor,
  };
}

export function getRewardLabel(reward: DailyRewardSpec): {
  kindLabel: string;
  name: string;
  jpName: string;
  accentHex: string;
  livery: CarLiverySpec | null;
} {
  if (reward.type === 'livery') {
    const livery = CUSTOM_LIVERIES.find((l) => l.id === reward.liveryId) ?? CUSTOM_LIVERIES[0];
    return {
      kindLabel: 'Livery Kereta Unik',
      name: livery.name,
      jpName: livery.jpName,
      accentHex: livery.accentHex,
      livery,
    };
  }
  const title = PLAYER_TITLES.find((t) => t.id === reward.titleId) ?? PLAYER_TITLES[0];
  return {
    kindLabel: 'Gelaran Pemain',
    name: title.name,
    jpName: title.jpName,
    accentHex: title.accentHex,
    livery: null,
  };
}
