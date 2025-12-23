/**
 * Playforge SDK - Connects games to the Playforge Hub
 * Handles score submission, leaderboards, and authentication
 */

class PlayforgeSDK {
  constructor(options = {}) {
    // Get game ID from URL parameters or options
    this.gameId = options.gameId || this.getGameIdFromUrl();
    this.hubUrl = options.hubUrl || this.getHubUrl();
    this.debug = options.debug || false;

    // Check if we're embedded in an iframe
    this.isEmbedded = window.parent !== window;

    this.log('PlayforgeSDK initialized', {
      gameId: this.gameId,
      hubUrl: this.hubUrl,
      isEmbedded: this.isEmbedded
    });
  }

  log(...args) {
    if (this.debug) {
      console.log('[Playforge]', ...args);
    }
  }

  getGameIdFromUrl() {
    // Check URL parameters first
    const params = new URLSearchParams(window.location.search);
    const gameId = params.get('gameId');
    if (gameId) return gameId;

    // Check parent URL if embedded
    if (this.isEmbedded) {
      try {
        const parentUrl = document.referrer;
        const match = parentUrl.match(/\/games\/([^\/\?]+)/);
        if (match) return match[1];
      } catch (e) {
        // Cross-origin restriction, ignore
      }
    }

    return null;
  }

  getHubUrl() {
    // Production hub URL
    const prodUrl = 'https://playforge-hub.vercel.app';

    // Check if we're in development
    if (window.location.hostname === 'localhost') {
      return 'http://localhost:3000';
    }

    // Check referrer for hub URL
    if (document.referrer) {
      try {
        const referrerUrl = new URL(document.referrer);
        if (referrerUrl.hostname.includes('playforge')) {
          return referrerUrl.origin;
        }
      } catch (e) {
        // Invalid referrer, use default
      }
    }

    return prodUrl;
  }

  /**
   * Submit a score to the leaderboard
   * @param {Object} data - Score data
   * @param {number} data.score - The score value
   * @param {number} [data.wave] - Wave reached (optional)
   * @param {string} [data.playerName] - Player name for anonymous users
   * @param {Object} [data.metadata] - Additional game-specific data
   * @returns {Promise<Object>} - Submission result
   */
  async submitScore(data) {
    if (!this.gameId) {
      this.log('No game ID available, skipping score submission');
      return { success: false, error: 'No game ID' };
    }

    try {
      const response = await fetch(`${this.hubUrl}/api/games/${this.gameId}/scores`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include cookies for auth
        body: JSON.stringify({
          score: data.score,
          wave: data.wave,
          playerName: data.playerName,
          metadata: data.metadata,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        this.log('Score submission failed:', result);
        return { success: false, error: result.error };
      }

      this.log('Score submitted successfully:', result);
      return result;
    } catch (error) {
      this.log('Score submission error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get the leaderboard for this game
   * @param {Object} options - Query options
   * @param {number} [options.limit=10] - Number of entries to fetch
   * @param {number} [options.offset=0] - Offset for pagination
   * @returns {Promise<Object>} - Leaderboard data
   */
  async getLeaderboard(options = {}) {
    if (!this.gameId) {
      this.log('No game ID available');
      return { success: false, error: 'No game ID' };
    }

    try {
      const params = new URLSearchParams();
      if (options.limit) params.set('limit', options.limit.toString());
      if (options.offset) params.set('offset', options.offset.toString());

      const response = await fetch(
        `${this.hubUrl}/api/games/${this.gameId}/scores?${params}`,
        {
          credentials: 'include',
        }
      );

      const result = await response.json();

      if (!response.ok) {
        this.log('Leaderboard fetch failed:', result);
        return { success: false, error: result.error };
      }

      this.log('Leaderboard fetched:', result);
      return { success: true, ...result };
    } catch (error) {
      this.log('Leaderboard fetch error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send a message to the parent Playforge Hub window
   * @param {string} type - Message type
   * @param {Object} data - Message data
   */
  postMessageToHub(type, data = {}) {
    if (!this.isEmbedded) return;

    try {
      window.parent.postMessage({
        source: 'playforge-game',
        type,
        gameId: this.gameId,
        ...data,
      }, '*');
      this.log('Posted message to hub:', type, data);
    } catch (e) {
      this.log('Failed to post message:', e);
    }
  }

  /**
   * Notify the hub that the game has loaded
   */
  notifyGameLoaded() {
    this.postMessageToHub('game-loaded');
  }

  /**
   * Notify the hub of game start
   */
  notifyGameStart() {
    this.postMessageToHub('game-start');
  }

  /**
   * Notify the hub of game over
   * @param {Object} data - Game over data
   */
  notifyGameOver(data) {
    this.postMessageToHub('game-over', data);
  }
}

// Create singleton instance
const playforge = new PlayforgeSDK({ debug: true });

export { PlayforgeSDK };
export default playforge;
