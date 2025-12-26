import { CONFIG } from '../config/gameConfig.js';

const STORAGE_KEY = 'hexmerge_theme';
const UNLOCKED_THEMES_KEY = 'hexmerge_unlocked_themes';

/**
 * Manages game themes/skins with persistence
 */
class ThemeManager {
  constructor() {
    this.currentThemeId = this.loadTheme();
    this.unlockedThemes = this.loadUnlockedThemes();
    this.listeners = [];
  }

  /**
   * Load saved theme from localStorage
   */
  loadTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && CONFIG.THEMES[saved]) {
        return saved;
      }
    } catch (e) {
      console.warn('Failed to load theme:', e);
    }
    return 'default';
  }

  /**
   * Load unlocked themes from localStorage
   */
  loadUnlockedThemes() {
    try {
      const saved = localStorage.getItem(UNLOCKED_THEMES_KEY);
      if (saved) {
        return new Set(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Failed to load unlocked themes:', e);
    }
    return new Set(['default', 'ocean', 'sunset', 'forest']);
  }

  /**
   * Save current theme to localStorage
   */
  saveTheme() {
    try {
      localStorage.setItem(STORAGE_KEY, this.currentThemeId);
    } catch (e) {
      console.warn('Failed to save theme:', e);
    }
  }

  /**
   * Save unlocked themes to localStorage
   */
  saveUnlockedThemes() {
    try {
      localStorage.setItem(UNLOCKED_THEMES_KEY, JSON.stringify([...this.unlockedThemes]));
    } catch (e) {
      console.warn('Failed to save unlocked themes:', e);
    }
  }

  /**
   * Get current theme config
   */
  getCurrentTheme() {
    return CONFIG.THEMES[this.currentThemeId] || CONFIG.THEMES.default;
  }

  /**
   * Get current theme ID
   */
  getCurrentThemeId() {
    return this.currentThemeId;
  }

  /**
   * Set current theme
   */
  setTheme(themeId) {
    if (!CONFIG.THEMES[themeId]) {
      console.warn('Invalid theme:', themeId);
      return false;
    }

    if (!this.isThemeUnlocked(themeId)) {
      console.warn('Theme not unlocked:', themeId);
      return false;
    }

    this.currentThemeId = themeId;
    this.saveTheme();
    this.notifyListeners();
    return true;
  }

  /**
   * Check if a theme is unlocked
   */
  isThemeUnlocked(themeId) {
    const theme = CONFIG.THEMES[themeId];
    if (!theme) return false;
    if (theme.unlocked) return true;
    return this.unlockedThemes.has(themeId);
  }

  /**
   * Unlock a theme based on achievement
   */
  unlockTheme(themeId) {
    if (this.unlockedThemes.has(themeId)) return false;

    this.unlockedThemes.add(themeId);
    this.saveUnlockedThemes();
    return true;
  }

  /**
   * Check and unlock themes based on highest level reached
   */
  checkLevelUnlocks(highestLevel) {
    const newUnlocks = [];

    if (highestLevel >= 5 && !this.unlockedThemes.has('neon')) {
      this.unlockTheme('neon');
      newUnlocks.push('neon');
    }
    if (highestLevel >= 8 && !this.unlockedThemes.has('golden')) {
      this.unlockTheme('golden');
      newUnlocks.push('golden');
    }
    if (highestLevel >= 10 && !this.unlockedThemes.has('void')) {
      this.unlockTheme('void');
      newUnlocks.push('void');
    }

    return newUnlocks;
  }

  /**
   * Get all available themes with unlock status
   */
  getAllThemes() {
    return Object.entries(CONFIG.THEMES).map(([id, theme]) => ({
      id,
      ...theme,
      isUnlocked: this.isThemeUnlocked(id)
    }));
  }

  /**
   * Add a listener for theme changes
   */
  addListener(callback) {
    this.listeners.push(callback);
  }

  /**
   * Remove a listener
   */
  removeListener(callback) {
    this.listeners = this.listeners.filter(l => l !== callback);
  }

  /**
   * Notify all listeners of theme change
   */
  notifyListeners() {
    const theme = this.getCurrentTheme();
    this.listeners.forEach(callback => callback(theme, this.currentThemeId));
  }
}

// Singleton instance
const themeManager = new ThemeManager();
export default themeManager;
