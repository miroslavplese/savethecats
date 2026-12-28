import Phaser from 'phaser';
import './style.css';
import { characterSvg } from './portraits';
import { GameAudio } from './audio';
import { CAT_NAMES, HEIGHT, LEVELS, MEMBERS, WIDTH, type Branch, type Member } from './model';
import { RescueScene, type SceneState } from './scene';
import { URGENT_SECONDS, readBest, writeBest, type BestScore } from './score';
import { swayAtHeight } from './tree-motion';

const app = document.querySelector<HTMLDivElement>('#app')!;
const audio = new GameAudio();
let selected = MEMBERS[0];
let scene: RescueScene | undefined;
const targets = new Map<number, { button: HTMLButtonElement; branch: Branch }>();
let overlayOpen = true;
let selectionOpen = true;
const runSeed = 'seaside-encore';
let best: BestScore | undefined;
let storageUnavailable = false;
try { best = readBest(window.localStorage) } catch (error) {
  storageUnavailable = true;
  console.warn('Unable to read the saved high score:', error);
}

const catIcon = `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="m5 14-1-10 9 6h6l9-6-1 10v7q-1 8-11 8T5 21Z" fill="currentColor"/><circle cx="11" cy="17" r="1.5" fill="#f5fafc"/><circle cx="21" cy="17" r="1.5" fill="#f5fafc"/><path d="m14 21 2 2 2-2" stroke="#f5fafc" stroke-width="2"/></svg>`;
const treeIcon = `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 29V8m0 12-9-6m9 1 9-7m-9 1-5-5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M9 3q-6 0-5 7t10 2Q23 19 29 10T20 1q-7-2-11 2" fill="currentColor" opacity=".5"/></svg>`;
app.innerHTML = `
  <main class="shell">
    <aside class="side-story">
      <a class="wordmark" href="./">Save The Cats</a>
      <h1>Big tree.<br>Little paws.<br>Four members.</h1>
      <div class="side-cats">${catIcon}${catIcon}${catIcon}</div>
      <p class="fan-note">An unofficial, fan-made tribute.<br>Original artwork and licensed audio.</p>
    </aside>
    <section class="game-frame" aria-label="Save the cats game">
      <header class="game-header">
        <div class="brand">Save The Cats</div>
        <button id="pause" class="icon-button" aria-label="Pause game" disabled>Ⅱ</button>
      </header>
      <div class="level-bar">
        <span id="level-label">A little help <small>Level 1 / 5</small></span>
        <span class="rescue-count">${catIcon}<b id="rescue-count">0 / 1</b><span class="sr-only">cats rescued</span></span>
        <div class="level-time" id="timer" role="timer" aria-label="Time left"><small>Time left</small><strong id="time-left">–:––</strong></div>
        <div class="score-board"><span>Score <b id="score">0</b></span><span id="best-line" title="High score on this device">Best <b id="best-score">${best?.score.toLocaleString() ?? '—'}</b></span></div>
      </div>
      <div class="playfield">
        <div id="phaser" role="img" aria-label="A tall seaside tree. Climb the labeled branches to reach the cats."></div>
        <div id="targets" aria-label="Reachable branches"></div>
        <div id="hazard" class="hazard" hidden><b id="hazard-label"></b><div class="hazard-track"><i id="hazard-progress"></i></div></div>
        <div id="saved-toast" class="saved-toast" aria-hidden="true" hidden></div>
        <div id="overlay" class="overlay"></div>
      </div>
      <div class="game-footer">
        <p id="message" role="status" aria-live="polite"></p>
        <div class="controls">
          <button id="power" class="power-button" disabled>Light &amp; speedy</button>
          <button id="grip" class="grip-button" disabled>Hold Grip<i id="stamina"></i></button>
        </div>
        <div class="footer-meta"><span id="member-label">Ethan · Bass</span><button id="sound" aria-pressed="true">Sound on</button><button id="music" aria-pressed="false">Music off</button><a href="${import.meta.env.BASE_URL}audio/credits.txt" target="_blank" rel="noopener">Credits</a></div>
      </div>
    </section>
    <aside class="side-guide"><div class="guide-branch">${treeIcon}</div><h2>A branch at a time.</h2><p>Tap a glowing branch to reach for it. Thick wood is your friend.</p><p>Follow the meows and watch the leaves. Land on the cat’s branch to rescue it.</p><p>When the tree gets wild, hold <strong>Grip</strong> until it settles.</p><div class="level-path">${LEVELS.map((l, i) => `<span><b>${i + 1}</b>${l.name}</span>`).join('')}</div></aside>
  </main>`;

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}
function button(id: string): HTMLButtonElement { return element<HTMLButtonElement>(id) }
function portrait(member: Member): string { return `data:image/svg+xml,${encodeURIComponent(characterSvg(member.id))}` }
function setMessage(message: string): void {
  if (element('message').textContent !== message) element('message').textContent = message;
}
function openOverlay(html: string, className = ''): void {
  overlayOpen = true;
  element('saved-toast').hidden = true;
  scene?.setPaused(true);
  element('overlay').hidden = false;
  element('overlay').className = `overlay ${className}`;
  element('overlay').innerHTML = html;
  element('targets').replaceChildren();
  targets.clear();
  button('pause').disabled = true;
  button('grip').disabled = true;
  button('power').disabled = true;
}
function closeOverlay(resume = true): void {
  overlayOpen = false;
  selectionOpen = false;
  element('overlay').hidden = true;
  element('overlay').replaceChildren();
  if (resume) scene?.setPaused(false);
  button('pause').disabled = false;
}
function showSelection(): void {
  selectionOpen = true;
  openOverlay(`
    <div class="selection">
      <div class="intro-cat">${catIcon}</div><h2>Choose a member</h2>
      <div class="member-grid">${MEMBERS.map(m => `<button class="member-card ${m.id === selected.id ? 'selected' : ''}" data-member="${m.id}" aria-pressed="${m.id === selected.id}">
        <img src="${portrait(m)}" alt="${m.description}" /><strong>${m.name}</strong><span>${m.role.split(' · ')[0]}</span></button>`).join('')}</div>
      <div id="member-detail" class="member-detail" aria-live="polite"></div>
      <button id="start" class="primary-button">Let’s save some cats</button>
    </div>`, 'selection-overlay');
  element('score').textContent = '0';
  element('time-left').textContent = '–:––';
  element('timer').classList.remove('urgent');
  element('overlay').querySelectorAll<HTMLButtonElement>('[data-member]').forEach(b => b.addEventListener('click', () => {
    selected = MEMBERS.find(m => m.id === b.dataset.member)!;
    element('overlay').querySelectorAll<HTMLButtonElement>('[data-member]').forEach(card => {
      const active = card.dataset.member === selected.id;
      card.classList.toggle('selected', active); card.setAttribute('aria-pressed', String(active));
    });
    updateMemberDetail();
  }));
  updateMemberDetail();
  button('start').addEventListener('click', () => startGame());
}
function updateMemberDetail(): void {
  element('member-detail').innerHTML = `<p><span class="trait-marker plus" aria-hidden="true">+</span><span class="sr-only">Strength: </span>${selected.strength}</p><p><span class="trait-marker minus" aria-hidden="true">−</span><span class="sr-only">Weakness: </span>${selected.weakness}</p>`;
}
async function unlockAudio(): Promise<void> {
  try { await audio.unlock() } catch (error) {
    audio.enabled = false; audio.syncWeather();
    button('sound').textContent = 'Sound unavailable';
    button('sound').setAttribute('aria-pressed', 'false');
    setMessage('Audio could not start. Visual meow cues are still available.');
    console.error('Unable to start game audio:', error);
  }
}
async function syncMusic(resume = false): Promise<void> {
  try { await (resume ? audio.resumeMusic() : audio.syncMusic()) } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    audio.music = false;
    button('music').textContent = 'Music unavailable';
    button('music').setAttribute('aria-pressed', 'false');
    console.warn('Unable to play the instrumental track:', error);
  }
}
let savedTimer = 0;
const SAVED_FLASH_MS = 1500;
function showSaved(names: string[]): void {
  const toast = element('saved-toast');
  toast.textContent = `${names.join(' & ')} saved!`;
  toast.hidden = false;
  toast.classList.remove('flash');
  void toast.offsetWidth;
  toast.classList.add('flash');
  clearTimeout(savedTimer);
  savedTimer = window.setTimeout(() => { toast.hidden = true }, 1900);
}
function startGame(): void {
  void unlockAudio();
  closeOverlay(false);
  element('member-label').textContent = `${selected.name} · ${selected.role.split(' · ')[0]}`;
  if (scene) {
    scene.startRun(selected, runSeed);
    return;
  }
  button('pause').disabled = true;
  scene = new RescueScene(selected, runSeed, audio, {
    state: updateUI,
    frame: positionTargets,
    message: setMessage,
    saved: showSaved,
    complete: showComplete,
    expired: showExpired,
  });
  new Phaser.Game({
    type: Phaser.CANVAS, width: WIDTH, height: HEIGHT, parent: 'phaser',
    backgroundColor: '#bbddea',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, pixelArt: false },
    scene: [scene],
    audio: { noAudio: true },
  });
}
function updateUI(next: SceneState): void {
  if (selectionOpen) return;
  if (!overlayOpen && !completeTimer) button('pause').disabled = false;
  const level = LEVELS[next.level - 1];
  const levelHtml = `${level.name} <small>Level ${next.level} / 5</small>`;
  if (element('level-label').innerHTML !== levelHtml) element('level-label').innerHTML = levelHtml;
  element('rescue-count').textContent = `${next.rescued} / ${next.level}`;
  const formatted = `${Math.floor(next.seconds / 60)}:${String(next.seconds % 60).padStart(2, '0')}`;
  if (element('time-left').textContent !== formatted) element('time-left').textContent = formatted;
  element('timer').classList.toggle('urgent', next.seconds > 0 && next.seconds <= URGENT_SECONDS);
  element('timer').classList.toggle('timer-paused', next.paused);
  element('score').textContent = next.score.toLocaleString();
  element('phaser').classList.toggle('blurred', next.blur);
  element('hazard').hidden = !next.hazard || overlayOpen;
  element('hazard-label').textContent = next.stunned > 0 ? `Stunned ${Math.ceil(next.stunned)}s` : `${next.hazard} · ${next.warningProgress < 1 ? 'Get ready to grip' : next.grip ? 'Keep holding!' : 'Hold Grip!'}`;
  element('hazard-progress').style.width = `${next.warningProgress * 100}%`;
  button('power').textContent = next.powerLabel;
  button('power').disabled = overlayOpen || next.busy || next.powerDisabled;
  button('grip').disabled = overlayOpen || next.busy || next.stamina <= 0;
  button('grip').classList.toggle('holding', next.grip);
  button('grip').setAttribute('aria-pressed', String(next.grip));
  element('stamina').style.width = `${next.stamina}%`;
  if (overlayOpen) return;
  renderTargets(next);
}
function renderTargets(next: SceneState): void {
  const root = element('targets');
  const visible = next.branches.filter(b => b.y - next.cameraTop >= 15 && b.y - next.cameraTop <= next.viewportHeight - 15);
  const ids = new Set(visible.map(b => b.id));
  for (const [id, target] of targets) if (!ids.has(id)) {
    target.button.remove();
    targets.delete(id);
  }
  for (const branch of visible) {
    let b = targets.get(branch.id)?.button;
    if (!b) {
      b = document.createElement('button'); b.dataset.target = String(branch.id);
      b.className = 'branch-target';
      b.addEventListener('click', () => scene?.climb(branch.id));
      root.append(b);
    }
    targets.set(branch.id, { button: b, branch });
    const higher = branch.y < next.player.y;
    b.setAttribute('aria-label', `Climb ${branch.side < 0 ? 'left' : 'right'} ${branch.safe ? 'thick' : 'thin'} branch, ${Math.round(Math.abs(next.player.y - branch.y) / 22)} metres ${higher ? 'higher' : 'lower'}`);
    b.textContent = higher ? '↑' : '↓';
    b.disabled = next.busy || next.grip;
  }
}
function positionTargets(cameraTop: number, sway: number, treeTop: number, viewportHeight: number): void {
  for (const { button: b, branch } of targets.values()) {
    b.style.left = `${(branch.x + sway * swayAtHeight(branch.y, treeTop)) / WIDTH * 100}%`;
    b.style.top = `${(branch.y - cameraTop) / viewportHeight * 100}%`;
  }
}
function showComplete(level: number, score: number, bonus: number): void {
  const newBest = score > (best?.score ?? 0);
  if (newBest) {
    best = { score, member: selected.name, level };
    try {
      writeBest(window.localStorage, best);
      storageUnavailable = false;
    } catch (error) {
      storageUnavailable = true;
      console.warn('Unable to save the high score:', error);
    }
    element('best-score').textContent = score.toLocaleString();
    element('best-line').title = storageUnavailable ? 'High score for this session' : 'High score on this device';
  }
  const final = level === 5;
  button('pause').disabled = true;
  // Let the "<name> saved!" flash play over the tree before the dialog covers it.
  completeTimer = window.setTimeout(() => openComplete(level, score, bonus, newBest, final), SAVED_FLASH_MS);
}
let completeTimer = 0;
function openComplete(level: number, score: number, bonus: number, newBest: boolean, final: boolean): void {
  completeTimer = 0;
  openOverlay(`<div class="dialog completion"><div class="celebration-cats" role="img" aria-label="${level} ${level === 1 ? 'cat' : 'cats'} saved">${catIcon.repeat(level)}</div>
    <h2>${final ? 'A purrfect encore.' : 'Safe & sound.'}</h2>
    <p>${final ? `${selected.name} saved Hobbs, Calvin, Cassie, Andie and Ed Sheeran. Take a bow!` : `${CAT_NAMES.slice(0, level).join(', ')} ${level === 1 ? 'is' : 'are'} safe. ${LEVELS[level].subtitle}`}</p>
    <div class="result-score"><strong>${score.toLocaleString()} pts</strong><span>+${bonus.toLocaleString()} time bonus${newBest ? ' · New best' : ''}</span></div>
    <button id="continue" class="primary-button">${final ? 'Play another encore' : `Next: ${LEVELS[level].name}`}</button>
    ${storageUnavailable ? '<p class="storage-note">Browser storage is unavailable. This high score may reset on reload.</p>' : ''}</div>`);
  button('continue').addEventListener('click', () => {
    if (final) showSelection();
    else { closeOverlay(); scene?.startLevel(level + 1) }
  });
  button('continue').focus();
}
function showExpired(): void {
  if (!scene) return;
  const level = scene.level;
  setMessage('Time ran out. Your score from cleared levels is safe.');
  openOverlay(`<div class="dialog completion"><h2>Time’s up.</h2>
    <button id="retry" class="primary-button">Retry level ${level}</button></div>`);
  button('retry').addEventListener('click', () => { closeOverlay(); scene?.startLevel(level) });
  button('retry').focus();
}
function showPause(): void {
  if (!scene?.tree || overlayOpen || completeTimer) return;
  openOverlay(`<div class="dialog"><h2>Paused</h2>
    <button id="resume" class="primary-button">Keep climbing</button><button id="restart" class="secondary-button">Restart this level</button>
    <button id="change" class="text-button">Choose another member</button></div>`);
  button('resume').addEventListener('click', () => { closeOverlay(); button('pause').focus() });
  button('restart').addEventListener('click', () => { closeOverlay(); scene?.startLevel(scene.level) });
  button('change').addEventListener('click', showSelection);
  button('resume').focus();
}
button('pause').addEventListener('click', showPause);
button('power').addEventListener('click', () => scene?.power());
const grip = button('grip');
grip.addEventListener('pointerdown', e => {
  if (grip.disabled) return;
  e.preventDefault(); grip.setPointerCapture(e.pointerId); scene?.setGrip(true);
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) grip.addEventListener(event, () => scene?.setGrip(false));
grip.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); scene?.setGrip(true) } });
grip.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') scene?.setGrip(false) });
grip.addEventListener('blur', () => scene?.setGrip(false));
button('sound').addEventListener('click', () => {
  audio.enabled = !audio.enabled;
  button('sound').textContent = audio.enabled ? 'Sound on' : 'Sound off';
  button('sound').setAttribute('aria-pressed', String(audio.enabled));
  if (audio.enabled) void unlockAudio(); else audio.syncWeather();
});
button('music').addEventListener('click', () => {
  audio.music = !audio.music;
  button('music').textContent = audio.music ? 'Music on' : 'Music off';
  button('music').setAttribute('aria-pressed', String(audio.music));
  void syncMusic();
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && scene && !overlayOpen) showPause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { audio.suspendMusic(); if (scene && !overlayOpen) showPause() }
  else void syncMusic(true);
});
window.addEventListener('blur', () => scene?.setGrip(false));
showSelection();
