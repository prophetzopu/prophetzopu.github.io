import { GameEngine } from './engine.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  window.__lumbridgeGame = new GameEngine(canvas);
});
