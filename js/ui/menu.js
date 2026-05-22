import { getScores } from '../utils/storage.js';

export function showMainMenu(game) {
  const uiLayer = document.getElementById('ui-layer');
  uiLayer.innerHTML = '';

  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(15,15,15,0.95);color:#fff;font-family:monospace;';

  const title = document.createElement('h1');
  title.textContent = 'ZOMBIE SURVIVAL';
  title.style.cssText = 'font-size:48px;color:#f44;margin-bottom:8px;text-shadow: 2px 2px 0 #600;';
  container.appendChild(title);

  const sub = document.createElement('p');
  sub.textContent = 'Survive the horde. Collect weapons. Level up.';
  sub.style.cssText = 'font-size:14px;color:#888;margin-bottom:40px;';
  container.appendChild(sub);

  const startBtn = document.createElement('button');
  startBtn.textContent = 'START GAME';
  startBtn.style.cssText = 'font-size:24px;padding:16px 48px;cursor:pointer;font-family:monospace;background:#4a7;color:#fff;border:none;margin-bottom:32px;';
  startBtn.onmouseenter = () => startBtn.style.background = '#5c8';
  startBtn.onmouseleave = () => startBtn.style.background = '#4a7';
  startBtn.onclick = () => {
    uiLayer.innerHTML = '';
    game.start();
  };
  container.appendChild(startBtn);

  const controls = document.createElement('div');
  controls.style.cssText = 'font-size:13px;color:#666;line-height:2;text-align:center;margin-bottom:32px;';
  controls.innerHTML = `
    <strong style="color:#aaa">Controls</strong><br>
    WASD — Move &nbsp;|&nbsp; Mouse — Aim &nbsp;|&nbsp; Click — Shoot<br>
    1/2/3 — Switch weapons &nbsp;|&nbsp; R — Reload<br>
    Shift — Dash (when unlocked) &nbsp;|&nbsp; P/Esc — Pause
  `;
  container.appendChild(controls);

  const scores = getScores();
  if (scores.length > 0) {
    const boardTitle = document.createElement('h3');
    boardTitle.textContent = 'High Scores';
    boardTitle.style.cssText = 'color:#ff0;margin-bottom:8px;';
    container.appendChild(boardTitle);

    const board = document.createElement('div');
    board.style.cssText = 'font-size:13px;color:#aaa;line-height:1.8;text-align:left;';
    board.innerHTML = scores.map((s, i) =>
      `${i + 1}. ${s.name} — ${s.score} (Wave ${s.wave}, ${s.kills} kills)`
    ).join('<br>');
    container.appendChild(board);
  }

  uiLayer.appendChild(container);
}
