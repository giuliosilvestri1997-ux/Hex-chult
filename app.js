'use strict';

const STORAGE_KEY = 'hexbound-expedition-v1';
const COLS = 10;
const ROWS = 8;
const HEX_W = 60;
const HEX_H = 60;
const ROW_STEP = 52;
const SVG_NS = 'http://www.w3.org/2000/svg';
const map = document.querySelector('#hex-map');
const terrainSelect = document.querySelector('#terrain-select');
const exploredToggle = document.querySelector('#explored-toggle');
const notesInput = document.querySelector('#hex-notes');
const saveStatus = document.querySelector('#save-status');
let selected = null;
let zoom = 1;
let saveTimer;

function freshState() {
  return { hexes: {}, selected: null };
}

function readState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (parsed && typeof parsed === 'object' && parsed.hexes && typeof parsed.hexes === 'object') return parsed;
  } catch (error) {
    console.warn('Could not read the saved map.', error);
  }
  return freshState();
}

let state = readState();

function coordinate(row, col) {
  return `${String.fromCharCode(65 + row)}${col + 1}`;
}

function hexData(id) {
  if (!state.hexes[id]) state.hexes[id] = { terrain: 'unknown', explored: false, notes: '' };
  return state.hexes[id];
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    saveStatus.textContent = 'Saved in this browser';
  } catch (error) {
    saveStatus.textContent = 'Could not save map';
    console.error('Could not save the map.', error);
  }
}

function scheduleSave() {
  saveStatus.textContent = 'Saving…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 180);
}

function makeSvg(name, attrs = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function renderMap() {
  const width = COLS * HEX_W + 30;
  const height = ROWS * ROW_STEP + 8;
  map.setAttribute('viewBox', `0 0 ${width} ${height}`);
  map.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  map.replaceChildren();

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const id = coordinate(row, col);
      const data = hexData(id);
      const x = col * HEX_W + (row % 2 ? HEX_W / 2 : 0) + 1;
      const y = row * ROW_STEP + 1;
      const cell = makeSvg('g', {
        class: `hex-cell${data.explored ? ' is-explored' : ''}${data.terrain !== 'unknown' ? ` terrain-${data.terrain}` : ''}${selected === id ? ' is-selected' : ''}`,
        tabindex: '0', role: 'button', 'aria-label': `${id}, ${data.explored ? 'explored' : 'unexplored'}, ${data.terrain === 'unknown' ? 'uncharted' : data.terrain}`,
        'aria-pressed': String(selected === id), 'data-id': id
      });
      cell.append(makeSvg('polygon', { points: `15,0 45,0 60,15 60,45 45,60 15,60 0,45 0,15`, transform: `translate(${x} ${y})` }));
      const label = makeSvg('text', { x: x + 30, y: y + 34 });
      label.textContent = id;
      cell.append(label);
      if (data.explored && data.terrain !== 'unknown') {
        const mark = makeSvg('text', { x: x + 30, y: y + 19, class: 'terrain-mark' });
        mark.textContent = terrainSymbol(data.terrain);
        cell.append(mark);
      }
      cell.addEventListener('click', () => selectHex(id));
      cell.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectHex(id);
        }
      });
      map.append(cell);
    }
  }
  updateProgress();
}

function terrainSymbol(terrain) {
  return ({ jungle: '♣', river: '≈', mountains: '⌃', ruins: '▦', coast: '∿', swamp: '◉', camp: '⌂' })[terrain] || '';
}

function selectHex(id) {
  selected = id;
  state.selected = id;
  renderMap();
  updateDetails();
  map.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
  scheduleSave();
}

function updateDetails() {
  const enabled = Boolean(selected);
  terrainSelect.disabled = !enabled;
  exploredToggle.disabled = !enabled;
  notesInput.disabled = !enabled;
  if (!enabled) {
    document.querySelector('#selected-title').textContent = 'Choose a hex';
    document.querySelector('#coordinate-badge').textContent = '—';
    document.querySelector('#selection-hint').textContent = 'Select any hex on the map to add details to your journal.';
    terrainSelect.value = 'unknown';
    exploredToggle.setAttribute('aria-pressed', 'false');
    notesInput.value = '';
    updateNoteCount();
    return;
  }
  const data = hexData(selected);
  document.querySelector('#selected-title').textContent = `Hex ${selected}`;
  document.querySelector('#coordinate-badge').textContent = selected;
  document.querySelector('#selection-hint').textContent = data.explored ? 'You have visited this part of the wilderness.' : 'This part of the map is still waiting to be explored.';
  terrainSelect.value = data.terrain;
  exploredToggle.setAttribute('aria-pressed', String(data.explored));
  notesInput.value = data.notes;
  updateNoteCount();
}

function updateNoteCount() {
  document.querySelector('#note-count').textContent = `${notesInput.value.length} / 500`;
}

function updateProgress() {
  const total = COLS * ROWS;
  const explored = Object.values(state.hexes).filter((hex) => hex.explored).length;
  const percentage = Math.round((explored / total) * 100);
  document.querySelector('#explored-count').textContent = explored;
  document.querySelector('#total-count').textContent = total;
  document.querySelector('#progress-label').textContent = `${percentage}% explored`;
  document.querySelector('#progress-bar').style.width = `${percentage}%`;
}

terrainSelect.addEventListener('change', () => {
  if (!selected) return;
  hexData(selected).terrain = terrainSelect.value;
  renderMap();
  updateDetails();
  scheduleSave();
});

exploredToggle.addEventListener('click', () => {
  if (!selected) return;
  hexData(selected).explored = !hexData(selected).explored;
  renderMap();
  updateDetails();
  scheduleSave();
});

notesInput.addEventListener('input', () => {
  if (!selected) return;
  if (notesInput.value.length > 500) notesInput.value = notesInput.value.slice(0, 500);
  hexData(selected).notes = notesInput.value;
  updateNoteCount();
  scheduleSave();
});

document.querySelector('#reset-button').addEventListener('click', () => {
  if (!window.confirm('Start a fresh expedition? This will erase all hexes and notes saved in this browser.')) return;
  state = freshState();
  selected = null;
  save();
  renderMap();
  updateDetails();
});

document.querySelector('#zoom-in').addEventListener('click', () => changeZoom(0.1));
document.querySelector('#zoom-out').addEventListener('click', () => changeZoom(-0.1));

function changeZoom(delta) {
  zoom = Math.min(1.5, Math.max(0.8, zoom + delta));
  document.querySelector('#map-paper').style.transform = `scale(${zoom})`;
}

selected = state.selected && /^[A-H](?:10|[1-9])$/.test(state.selected) ? state.selected : null;
renderMap();
updateDetails();
