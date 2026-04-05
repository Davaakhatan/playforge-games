const STORAGE_KEY = 'playforge-streak-match-profile-v1';
const MAX_MASTERY = 4;

function makeDefaultProfile() {
  return {
    streak: {
      count: 0,
      lastActiveDate: null
    },
    tutorialsSeen: {
      match: false,
      flash: false
    },
    stats: {
      sessions: 0,
      totalCorrect: 0,
      bestByMode: {
        match: 0,
        flash: 0
      },
      bestDaily: 0
    },
    daily: {
      dateKey: null,
      best: 0
    },
    mastery: {}
  };
}

function cloneProfile(profile) {
  return JSON.parse(JSON.stringify(profile));
}

function pad(number) {
  return String(number).padStart(2, '0');
}

function getDateFromKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function isYesterday(lastDateKey, currentDateKey) {
  if (!lastDateKey || !currentDateKey) {
    return false;
  }

  const lastDate = getDateFromKey(lastDateKey);
  const currentDate = getDateFromKey(currentDateKey);
  const diff = currentDate.getTime() - lastDate.getTime();

  return diff === 24 * 60 * 60 * 1000;
}

export function getTodayKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function loadProfile() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return makeDefaultProfile();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return makeDefaultProfile();
    }

    return {
      ...makeDefaultProfile(),
      ...JSON.parse(raw)
    };
  } catch (error) {
    return makeDefaultProfile();
  }
}

export function saveProfile(profile) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

export function hasSeenTutorial(profile, mode) {
  return Boolean(profile.tutorialsSeen?.[mode]);
}

export function markTutorialSeen(profile, mode) {
  const next = cloneProfile(profile);
  next.tutorialsSeen[mode] = true;
  return next;
}

export function getMasteryValue(profile, deckId, cardId) {
  return profile.mastery?.[deckId]?.[cardId] ?? 0;
}

export function getDeckMasteryPercent(profile, deck) {
  const total = deck.cards.reduce((sum, card) => sum + getMasteryValue(profile, deck.id, card.id), 0);
  const max = deck.cards.length * MAX_MASTERY;

  return Math.round((total / max) * 100);
}

export function applySessionResult(profile, result) {
  const next = cloneProfile(profile);
  const {
    playedOn,
    deckId,
    mode,
    score,
    correctCount,
    correctIds,
    weakIds,
    daily
  } = result;

  if (next.streak.lastActiveDate !== playedOn) {
    next.streak.count = isYesterday(next.streak.lastActiveDate, playedOn)
      ? next.streak.count + 1
      : 1;
    next.streak.lastActiveDate = playedOn;
  }

  next.stats.sessions += 1;
  next.stats.totalCorrect += correctCount;
  next.stats.bestByMode[mode] = Math.max(next.stats.bestByMode[mode], score);

  if (daily) {
    if (next.daily.dateKey !== playedOn) {
      next.daily.dateKey = playedOn;
      next.daily.best = 0;
    }

    next.daily.best = Math.max(next.daily.best, score);
    next.stats.bestDaily = Math.max(next.stats.bestDaily, score);
  }

  next.mastery[deckId] ??= {};

  for (const cardId of weakIds) {
    next.mastery[deckId][cardId] = Math.max(0, (next.mastery[deckId][cardId] ?? 0) - 1);
  }

  for (const cardId of correctIds) {
    next.mastery[deckId][cardId] = Math.min(
      MAX_MASTERY,
      (next.mastery[deckId][cardId] ?? 0) + 1
    );
  }

  return next;
}
