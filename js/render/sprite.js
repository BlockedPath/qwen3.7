const spriteCache = new Map();

export function generateSprite(id, size, drawFn) {
  if (spriteCache.has(id)) return spriteCache.get(id);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  spriteCache.set(id, canvas);
  return canvas;
}

export function playerSprite() {
  return generateSprite('player', 16, (ctx, s) => {
    ctx.fillStyle = '#4a7';
    ctx.fillRect(2, 2, s - 4, s - 4);
    ctx.fillStyle = '#5c8';
    ctx.fillRect(4, 4, 4, 4);
    ctx.fillStyle = '#396';
    ctx.fillRect(s - 8, s / 2 - 2, 8, 4);
  });
}

export function zombieSprite(type = 'shambler') {
  const colors = {
    shambler: '#6a6',
    runner: '#8a4',
    brute: '#463',
    spitter: '#a8c',
    exploder: '#c44',
  };
  return generateSprite(`zombie-${type}`, 16, (ctx, s) => {
    ctx.fillStyle = colors[type] || '#6a6';
    ctx.fillRect(3, 2, s - 6, s - 4);
    ctx.fillStyle = '#222';
    ctx.fillRect(5, 5, 2, 2);
    ctx.fillRect(s - 7, 5, 2, 2);
  });
}

export function bossSprite(bossId) {
  const colors = {
    abomination: '#5a3',
    hiveQueen: '#93c',
    plagueBearer: '#a63',
  };
  return generateSprite(`boss-${bossId}`, 32, (ctx, s) => {
    ctx.fillStyle = colors[bossId] || '#600';
    ctx.fillRect(2, 2, s - 4, s - 4);
    ctx.fillStyle = '#f00';
    ctx.fillRect(8, 8, 4, 4);
    ctx.fillRect(s - 12, 8, 4, 4);
    ctx.fillStyle = '#ff0';
    ctx.fillRect(10, s - 12, s - 20, 4);
  });
}

export function bulletSprite() {
  return generateSprite('bullet', 4, (ctx) => {
    ctx.fillStyle = '#ff0';
    ctx.fillRect(0, 0, 4, 4);
  });
}

export function rocketSprite() {
  return generateSprite('rocket', 8, (ctx, s) => {
    ctx.fillStyle = '#888';
    ctx.fillRect(1, 2, s - 2, s - 4);
    ctx.fillStyle = '#f80';
    ctx.fillRect(0, s - 3, 3, 2);
  });
}

export function pickupSprite(type) {
  const colors = { xp: '#0ff', health: '#f44', ammo: '#ff0', weapon: '#fff' };
  return generateSprite(`pickup-${type}`, 10, (ctx, s) => {
    ctx.fillStyle = colors[type] || '#fff';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s / 2 - 1, 0, Math.PI * 2);
    ctx.fill();
  });
}
