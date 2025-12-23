/**
 * Achievement Manager - Tracks and displays achievements
 */

const ACHIEVEMENTS = [
  {
    id: 'first_blood',
    name: 'First Blood',
    description: 'Destroy your first enemy',
    icon: 'effect1',
    condition: (stats) => stats.totalKills >= 1
  },
  {
    id: 'wave_5',
    name: 'Survivor',
    description: 'Reach wave 5',
    icon: 'effect2',
    condition: (stats) => stats.highestWave >= 5
  },
  {
    id: 'wave_10',
    name: 'Veteran',
    description: 'Reach wave 10',
    icon: 'effect3',
    condition: (stats) => stats.highestWave >= 10
  },
  {
    id: 'boss_slayer',
    name: 'Boss Slayer',
    description: 'Defeat your first boss',
    icon: 'effect4',
    condition: (stats) => stats.bossesDefeated >= 1
  },
  {
    id: 'boss_master',
    name: 'Boss Master',
    description: 'Defeat 5 bosses',
    icon: 'effect5',
    condition: (stats) => stats.bossesDefeated >= 5
  },
  {
    id: 'rescue_hero',
    name: 'Rescue Hero',
    description: 'Rescue 10 astronauts',
    icon: 'astro1',
    condition: (stats) => stats.astronautsRescued >= 10
  },
  {
    id: 'coin_collector',
    name: 'Coin Collector',
    description: 'Collect 1000 coins total',
    icon: 'part1',
    condition: (stats) => stats.totalCoins >= 1000
  },
  {
    id: 'high_scorer',
    name: 'High Scorer',
    description: 'Score 10,000 points in one game',
    icon: 'effect10',
    condition: (stats) => stats.highScore >= 10000
  },
  {
    id: 'mega_scorer',
    name: 'Mega Scorer',
    description: 'Score 50,000 points in one game',
    icon: 'effect11',
    condition: (stats) => stats.highScore >= 50000
  },
  {
    id: 'bomb_master',
    name: 'Bomb Master',
    description: 'Use 10 bombs',
    icon: 'effect12',
    condition: (stats) => stats.bombsUsed >= 10
  },
  {
    id: 'sharpshooter',
    name: 'Sharpshooter',
    description: 'Destroy 100 enemies',
    icon: 'effect13',
    condition: (stats) => stats.totalKills >= 100
  },
  {
    id: 'destroyer',
    name: 'Destroyer',
    description: 'Destroy 500 enemies',
    icon: 'effect14',
    condition: (stats) => stats.totalKills >= 500
  }
];

class AchievementManager {
  constructor() {
    this.storageKey = 'spaceShooterAchievements';
    this.statsKey = 'spaceShooterStats';
    this.unlocked = this.loadUnlocked();
    this.stats = this.loadStats();
    this.pendingNotifications = [];
  }

  loadUnlocked() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  saveUnlocked() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.unlocked));
  }

  loadStats() {
    try {
      const data = localStorage.getItem(this.statsKey);
      return data ? JSON.parse(data) : this.getDefaultStats();
    } catch {
      return this.getDefaultStats();
    }
  }

  saveStats() {
    localStorage.setItem(this.statsKey, JSON.stringify(this.stats));
  }

  getDefaultStats() {
    return {
      totalKills: 0,
      highestWave: 0,
      bossesDefeated: 0,
      astronautsRescued: 0,
      totalCoins: 0,
      highScore: 0,
      bombsUsed: 0,
      gamesPlayed: 0
    };
  }

  updateStats(updates) {
    Object.keys(updates).forEach(key => {
      if (key === 'highScore' || key === 'highestWave') {
        // Only update if new value is higher
        this.stats[key] = Math.max(this.stats[key] || 0, updates[key]);
      } else {
        // Add to cumulative stats
        this.stats[key] = (this.stats[key] || 0) + updates[key];
      }
    });
    this.saveStats();
    return this.checkAchievements();
  }

  checkAchievements() {
    const newlyUnlocked = [];

    ACHIEVEMENTS.forEach(achievement => {
      if (!this.unlocked.includes(achievement.id)) {
        if (achievement.condition(this.stats)) {
          this.unlocked.push(achievement.id);
          newlyUnlocked.push(achievement);
        }
      }
    });

    if (newlyUnlocked.length > 0) {
      this.saveUnlocked();
      this.pendingNotifications.push(...newlyUnlocked);
    }

    return newlyUnlocked;
  }

  getNextNotification() {
    return this.pendingNotifications.shift();
  }

  hasNotifications() {
    return this.pendingNotifications.length > 0;
  }

  isUnlocked(achievementId) {
    return this.unlocked.includes(achievementId);
  }

  getUnlockedCount() {
    return this.unlocked.length;
  }

  getTotalCount() {
    return ACHIEVEMENTS.length;
  }

  getAllAchievements() {
    return ACHIEVEMENTS.map(a => ({
      ...a,
      unlocked: this.unlocked.includes(a.id)
    }));
  }

  getStats() {
    return { ...this.stats };
  }

  getProgress(achievementId) {
    const achievement = ACHIEVEMENTS.find(a => a.id === achievementId);
    if (!achievement) return 0;

    // Calculate progress based on achievement type
    switch (achievementId) {
      case 'first_blood':
        return Math.min(100, (this.stats.totalKills / 1) * 100);
      case 'sharpshooter':
        return Math.min(100, (this.stats.totalKills / 100) * 100);
      case 'destroyer':
        return Math.min(100, (this.stats.totalKills / 500) * 100);
      case 'wave_5':
        return Math.min(100, (this.stats.highestWave / 5) * 100);
      case 'wave_10':
        return Math.min(100, (this.stats.highestWave / 10) * 100);
      case 'boss_slayer':
        return Math.min(100, (this.stats.bossesDefeated / 1) * 100);
      case 'boss_master':
        return Math.min(100, (this.stats.bossesDefeated / 5) * 100);
      case 'rescue_hero':
        return Math.min(100, (this.stats.astronautsRescued / 10) * 100);
      case 'coin_collector':
        return Math.min(100, (this.stats.totalCoins / 1000) * 100);
      case 'high_scorer':
        return Math.min(100, (this.stats.highScore / 10000) * 100);
      case 'mega_scorer':
        return Math.min(100, (this.stats.highScore / 50000) * 100);
      case 'bomb_master':
        return Math.min(100, (this.stats.bombsUsed / 10) * 100);
      default:
        return 0;
    }
  }
}

// Singleton instance
const achievementManager = new AchievementManager();

export { ACHIEVEMENTS };
export default achievementManager;
