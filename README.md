# Playforge Games

A collection of games for the Playforge platform.

## Games

### Space Shooter
A classic 2D arcade space shooter built with Phaser 3.

**Features:**
- Wave-based enemy spawning
- Multiple enemy types (6 different ships)
- Meteors as obstacles
- Power-ups (Health, Rapid Fire, Shield)
- High score tracking
- Parallax starfield background
- Beautiful Kenney assets

**Controls:**
- Arrow Keys / WASD - Move
- Space - Shoot

**Play:** https://space-shooter-playforge.vercel.app (after deployment)

## Development

### Space Shooter

```bash
cd space-shooter
npm install
npm run dev
```

Open http://localhost:3001 to play.

### Build for Production

```bash
npm run build
```

## Deployment

Each game can be deployed independently to Vercel:

```bash
cd space-shooter
vercel
```

## Adding Games to Playforge

After deploying, add the game via the Playforge admin panel:
1. Go to `/admin/games`
2. Click "Add Game"
3. Fill in the details:
   - Title: Space Shooter
   - Slug: space-shooter
   - Type: web-embed
   - URL: https://your-game.vercel.app
   - Tags: shooter, arcade, action
   - Size: medium

## Assets

Games use free assets from:
- [Kenney.nl](https://kenney.nl) - Space Shooter Extension pack

## License

Games: MIT
Kenney Assets: CC0 1.0 Universal
