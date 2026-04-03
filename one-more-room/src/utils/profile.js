export const STORAGE_KEYS = {
  bestHaul: 'oneMoreRoomBestHaul',
  bestRoom: 'oneMoreRoomBestRoom',
  bestFlow: 'oneMoreRoomBestFlow',
  selectedSkin: 'oneMoreRoomSelectedSkin',
  unlockedSkins: 'oneMoreRoomUnlockedSkins'
};

export const SKINS = [
  {
    id: 'vault',
    name: 'Vault Standard',
    playerTint: 0xffffff,
    trailTint: 0xffd166,
    bulletTint: 0xfff1c0,
    uiAccent: '#ffd166',
    unlockText: 'Default issue',
    flavorText: 'Balanced issue shell with a gold wake.',
    unlockedWhen: () => true
  },
  {
    id: 'ember',
    name: 'Ember Shift',
    playerTint: 0xffb180,
    trailTint: 0xff8b3d,
    bulletTint: 0xffd0a6,
    uiAccent: '#ffb180',
    unlockText: 'Reach room 5',
    flavorText: 'Hot breach shell for close rooms.',
    unlockedWhen: (stats) => stats.bestRoom >= 5
  },
  {
    id: 'jade',
    name: 'Jade Wire',
    playerTint: 0x91ffd5,
    trailTint: 0x59d7aa,
    bulletTint: 0xb8fff0,
    uiAccent: '#91ffd5',
    unlockText: 'Best flow 3',
    flavorText: 'Perfect-clear casing for calm runs.',
    unlockedWhen: (stats) => stats.bestFlow >= 3
  },
  {
    id: 'violet',
    name: 'Violet Debt',
    playerTint: 0xd3a4ff,
    trailTint: 0x9464ff,
    bulletTint: 0xe6d1ff,
    uiAccent: '#d3a4ff',
    unlockText: 'Best haul $4,000',
    flavorText: 'Cold collector shell for greedy routes.',
    unlockedWhen: (stats) => stats.bestHaul >= 4000
  },
  {
    id: 'ghost',
    name: 'Ghost Audit',
    playerTint: 0xc7f4ff,
    trailTint: 0x72d8ff,
    bulletTint: 0xe6fcff,
    uiAccent: '#c7f4ff',
    unlockText: 'Room 10 + flow 4',
    flavorText: 'Whiteout plating for deep breaches.',
    unlockedWhen: (stats) => stats.bestRoom >= 10 && stats.bestFlow >= 4
  },
  {
    id: 'sunline',
    name: 'Sunline',
    playerTint: 0xffe37b,
    trailTint: 0xffb347,
    bulletTint: 0xfff3c5,
    uiAccent: '#ffe37b',
    unlockText: 'Reach room 14',
    flavorText: 'Solar-edged armor for flare dashes.',
    unlockedWhen: (stats) => stats.bestRoom >= 14
  },
  {
    id: 'toxic',
    name: 'Toxic Ledger',
    playerTint: 0xb8ff6f,
    trailTint: 0x63d94a,
    bulletTint: 0xe6ffc8,
    uiAccent: '#b8ff6f',
    unlockText: 'Best haul $9,000',
    flavorText: 'Hazard trim for reckless deep runs.',
    unlockedWhen: (stats) => stats.bestHaul >= 9000
  },
  {
    id: 'oracle',
    name: 'Oracle Thread',
    playerTint: 0xffb5de,
    trailTint: 0xff6ab2,
    bulletTint: 0xffe1f1,
    uiAccent: '#ffb5de',
    unlockText: 'Best flow 6',
    flavorText: 'Predictive weave for clean streaks.',
    unlockedWhen: (stats) => stats.bestFlow >= 6
  },
  {
    id: 'blacksite',
    name: 'Blacksite',
    playerTint: 0x9ea9ff,
    trailTint: 0x5f6eff,
    bulletTint: 0xd9deff,
    uiAccent: '#b7c0ff',
    unlockText: 'Room 18 + haul $12,000',
    flavorText: 'Sealed endgame frame for survivors.',
    unlockedWhen: (stats) => stats.bestRoom >= 18 && stats.bestHaul >= 12000
  }
];

function readNumber(key) {
  try {
    return Number(window.localStorage.getItem(key) || 0);
  } catch {
    return 0;
  }
}

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors to keep the game playable.
  }
}

export function getProfileStats() {
  return {
    bestHaul: readNumber(STORAGE_KEYS.bestHaul),
    bestRoom: readNumber(STORAGE_KEYS.bestRoom),
    bestFlow: readNumber(STORAGE_KEYS.bestFlow)
  };
}

export function getUnlockedSkinIds(stats = getProfileStats()) {
  const computed = SKINS.filter((skin) => skin.unlockedWhen(stats)).map((skin) => skin.id);
  const stored = readJson(STORAGE_KEYS.unlockedSkins, []);
  const merged = Array.from(new Set([...stored, ...computed])).filter((id) => SKINS.some((skin) => skin.id === id));
  writeJson(STORAGE_KEYS.unlockedSkins, merged);
  return merged;
}

export function getSkinById(id) {
  return SKINS.find((skin) => skin.id === id) ?? SKINS[0];
}

export function getSelectedSkinId() {
  const unlocked = getUnlockedSkinIds();
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.selectedSkin);
    if (stored && unlocked.includes(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage errors and use the fallback skin.
  }
  return SKINS[0].id;
}

export function saveSelectedSkin(id) {
  const unlocked = getUnlockedSkinIds();
  const safeId = unlocked.includes(id) ? id : SKINS[0].id;
  try {
    window.localStorage.setItem(STORAGE_KEYS.selectedSkin, safeId);
  } catch {
    // Ignore storage errors and continue with the in-memory selection.
  }
  return safeId;
}

export function getSelectedSkin() {
  return getSkinById(getSelectedSkinId());
}

export function getSkinCarouselData() {
  const stats = getProfileStats();
  const unlockedIds = getUnlockedSkinIds(stats);
  const selectedId = getSelectedSkinId();

  return {
    stats,
    unlockedIds,
    selectedId,
    skins: SKINS
  };
}

export function getNewlyUnlockedSkins(previousUnlockedIds, stats = getProfileStats()) {
  const nextUnlockedIds = getUnlockedSkinIds(stats);
  return nextUnlockedIds
    .filter((id) => !previousUnlockedIds.includes(id))
    .map((id) => getSkinById(id));
}
