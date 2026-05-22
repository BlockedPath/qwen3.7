export function drawHUD(ctx, game) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const health = game.playerId >= 0 ? game.world.getComponent(game.playerId, 'Health') : null;
  const weapon = game.playerId >= 0 ? game.world.getComponent(game.playerId, 'Weapon') : null;

  ctx.save();
  ctx.font = '14px monospace';

  if (health) {
    ctx.fillStyle = '#333';
    ctx.fillRect(12, 12, 200, 20);
    const ratio = Math.max(0, health.hp / health.maxHp);
    ctx.fillStyle = ratio > 0.5 ? '#4a7' : ratio > 0.25 ? '#fa0' : '#f44';
    ctx.fillRect(12, 12, 200 * ratio, 20);
    ctx.strokeStyle = '#888';
    ctx.strokeRect(12, 12, 200, 20);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(health.hp)} / ${health.maxHp}`, 112, 27);
  }

  const perks = game.playerId >= 0 ? game.world.getComponent(game.playerId, 'PerkModifier') : null;
  if (perks && perks.armor > 0) {
    ctx.fillStyle = '#88f';
    ctx.textAlign = 'left';
    ctx.fillText(`Armor: ${perks.armor}`, 12, 50);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  if (weapon) {
    const ammoText = weapon.magazine === Infinity
      ? `${weapon.weaponId.toUpperCase()} ∞`
      : `${weapon.weaponId.toUpperCase()} ${weapon.magazine}/${weapon.maxMagazine}${weapon.reloading ? ' RELOAD' : ''}`;
    ctx.fillText(ammoText, 12, h - 16);
  }

  if (game.weaponSlots) {
    for (let i = 0; i < game.weaponSlots.length; i++) {
      ctx.fillStyle = i === game.activeSlot ? '#ff0' : '#888';
      ctx.fillText(`${i + 1}:${game.weaponSlots[i]}`, 12 + i * 110, h - 36);
    }
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = '16px monospace';
  ctx.fillText(`Wave ${game.wave}`, w - 12, 28);
  ctx.fillText(`Score: ${game.score}`, w - 12, 48);
  ctx.fillText(`Kills: ${game.kills}`, w - 12, 68);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0ff';
  ctx.font = '13px monospace';
  ctx.fillText(`Level ${game.level || 1} XP: ${game.xp || 0}/${(game.level + 1) * 10}`, 12, 70);

  ctx.textAlign = 'center';
  if (game.waveSubState === 'transition' && game.wave > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = '28px monospace';
    ctx.fillText(`Wave ${game.wave} Complete!`, w / 2, h / 2 - 30);
    ctx.font = '16px monospace';
    ctx.fillText(`Next wave in ${Math.ceil(game.waveTransitionTimer)}...`, w / 2, h / 2 + 10);
  }

  ctx.restore();
}

export function drawPerkSelection(ctx, game) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#fff';
  ctx.font = '32px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LEVEL UP!', w / 2, h / 2 - 120);
  ctx.font = '16px monospace';
  ctx.fillText('Choose a perk (press 1, 2, or 3):', w / 2, h / 2 - 80);

  const cardW = 200;
  const cardH = 140;
  const gap = 24;
  const startX = w / 2 - ((game.perkChoices.length * cardW + (game.perkChoices.length - 1) * gap) / 2);

  for (let i = 0; i < game.perkChoices.length; i++) {
    const perk = game.perkChoices[i];
    const x = startX + i * (cardW + gap);
    const y = h / 2 - cardH / 2;

    ctx.fillStyle = '#222';
    ctx.strokeStyle = '#4a7';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeRect(x, y, cardW, cardH);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`[${i + 1}] ${perk.name}`, x + cardW / 2, y + 30);

    ctx.font = '12px monospace';
    ctx.fillStyle = '#aaa';
    const nextTier = (game.perkTiers[perk.id] || 0) + 1;
    ctx.fillText(perk.desc(nextTier), x + cardW / 2, y + 60);

    ctx.fillStyle = '#666';
    ctx.fillText(`Tier ${nextTier}/${perk.maxTier}`, x + cardW / 2, y + 90);
  }

  ctx.restore();
}
