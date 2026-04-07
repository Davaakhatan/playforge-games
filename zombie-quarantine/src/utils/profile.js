const PROFILE_KEY = 'playforge-zombie-quarantine-profile';

function createProfile() {
  return {
    stats: {
      runs: 0,
      bestWave: 0,
      bestScore: 0,
      bestKills: 0,
      wins: 0
    }
  };
}

export function loadProfile() {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      return createProfile();
    }

    const parsed = JSON.parse(raw);
    return {
      stats: {
        ...createProfile().stats,
        ...parsed.stats
      }
    };
  } catch {
    return createProfile();
  }
}

export function saveProfile(profile) {
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function applyRunResult(profile, result) {
  const next = loadProfile();
  next.stats.runs += 1;
  next.stats.bestWave = Math.max(next.stats.bestWave, result.wave);
  next.stats.bestScore = Math.max(next.stats.bestScore, result.score);
  next.stats.bestKills = Math.max(next.stats.bestKills, result.kills);
  if (result.won) {
    next.stats.wins += 1;
  }
  saveProfile(next);
  return next;
}
