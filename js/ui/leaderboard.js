import { saveScore, getScores } from '../utils/storage.js';

export function showGameOver(game) {
  const uiLayer = document.getElementById('ui-layer');
  uiLayer.innerHTML = '';

  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(0,0,0,0.85);color:#fff;font-family:monospace;';

  const title = document.createElement('h1');
  title.textContent = 'GAME OVER';
  title.style.cssText = 'font-size:48px;color:#f44;margin-bottom:16px;';
  container.appendChild(title);

  const stats = document.createElement('div');
  stats.style.cssText = 'font-size:18px;margin-bottom:24px;text-align:center;line-height:2;';
  stats.innerHTML = `Score: ${game.score}<br>Wave: ${game.wave}<br>Kills: ${game.kills}`;
  container.appendChild(stats);

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.placeholder = 'Enter your name';
  nameInput.maxLength = 16;
  nameInput.style.cssText = 'font-size:18px;padding:8px 12px;margin-bottom:16px;text-align:center;font-family:monospace;background:#222;color:#fff;border:1px solid #555;';
  container.appendChild(nameInput);

  const board = document.createElement('div');
  board.style.cssText = 'font-size:14px;margin-bottom:24px;text-align:left;';
  updateBoard(board);
  container.appendChild(board);

  const saveBtn = document.createElement('button');
  saveBtn.textContent = 'Save Score';
  saveBtn.style.cssText = 'font-size:16px;padding:10px 24px;margin-bottom:16px;cursor:pointer;font-family:monospace;background:#4a7;color:#fff;border:none;';
  saveBtn.onclick = () => {
    const name = nameInput.value.trim() || 'Anonymous';
    saveScore({
      name,
      score: game.score,
      wave: game.wave,
      kills: game.kills,
      date: new Date().toISOString().slice(0, 10),
    });
    nameInput.disabled = true;
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saved!';
    updateBoard(board);
  };
  container.appendChild(saveBtn);

  const replayBtn = document.createElement('button');
  replayBtn.textContent = 'Play Again';
  replayBtn.style.cssText = 'font-size:18px;padding:12px 32px;cursor:pointer;font-family:monospace;background:#08f;color:#fff;border:none;';
  replayBtn.onclick = () => {
    uiLayer.innerHTML = '';
    game.start();
  };
  container.appendChild(replayBtn);

  uiLayer.appendChild(container);
}

function updateBoard(board) {
  const scores = getScores();
  board.innerHTML = '<h3 style="margin-bottom:8px">High Scores</h3>' +
    (scores.length === 0 ? '<p>No scores yet</p>' :
      scores.map((s, i) =>
        `${i + 1}. ${s.name} — ${s.score} (Wave ${s.wave}, ${s.kills} kills)`
      ).join('<br>')
    );
}
