import { loadPrefs, savePrefs } from './storage.js';

export const COLORS = [
    { name: 'Cyan',   value: '#00ffe1' },
    { name: 'Purple', value: '#9b59ff' },
    { name: 'Orange', value: '#ff6b35' },
    { name: 'Green',  value: '#39ff14' },
];

export const SPEEDS = [
    { label: 'Slow',   duration: '20s' },
    { label: 'Normal', duration: '10s' },
    { label: 'Fast',   duration: '4s'  },
];

const root = document.documentElement;

const prefs       = loadPrefs();
let currentColor  = COLORS.find(c => c.value === prefs.color) ?? COLORS[0];
let currentSpeed  = SPEEDS.find(s => s.duration === prefs.speed) ?? SPEEDS[1];
let isPaused      = false;

export function applyColor(color) {
    currentColor = color;
    root.style.setProperty('--color-circle', color.value);
    savePrefs({ color: color.value });
    document.querySelectorAll('.swatch').forEach(btn => {
        btn.classList.toggle('swatch--active', btn.dataset.color === color.value);
    });
}

export function applySpeed(speed) {
    currentSpeed = speed;
    root.style.setProperty('--anim-duration', speed.duration);
    savePrefs({ speed: speed.duration });
    document.querySelectorAll('.speed-btn').forEach(btn => {
        btn.classList.toggle('speed-btn--active', btn.dataset.duration === speed.duration);
    });
}

export function setPaused(paused) {
    isPaused = paused;
    root.style.setProperty('--play-state', paused ? 'paused' : 'running');
    const btn = document.getElementById('pauseBtn');
    if (btn) {
        btn.textContent  = paused ? 'Play' : 'Pause';
        btn.setAttribute('aria-pressed', String(paused));
        btn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    }
}

function buildControls() {
    const el = document.getElementById('controls');
    if (!el) return;

    // Brand
    const brand = document.createElement('div');
    brand.className = 'controls__brand';
    brand.innerHTML = `
        <a href="https://github.com/menarzullayev" target="_blank" rel="noopener noreferrer">menarzullayev</a>
        <strong>Rabies Cube</strong>
    `;

    // Center — pause + speed
    const center = document.createElement('div');
    center.className = 'controls__center';

    const pauseBtn = document.createElement('button');
    pauseBtn.id = 'pauseBtn';
    pauseBtn.type = 'button';
    pauseBtn.className = 'btn btn--primary';
    pauseBtn.textContent = 'Pause';
    pauseBtn.setAttribute('aria-pressed', 'false');
    pauseBtn.setAttribute('aria-label', 'Pause animation');
    pauseBtn.addEventListener('click', () => setPaused(!isPaused));

    const speedGroup = document.createElement('div');
    speedGroup.className = 'speed-group';
    speedGroup.setAttribute('role', 'group');
    speedGroup.setAttribute('aria-label', 'Animation speed');
    SPEEDS.forEach(speed => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn speed-btn';
        btn.dataset.duration = speed.duration;
        btn.textContent = speed.label;
        btn.addEventListener('click', () => applySpeed(speed));
        speedGroup.appendChild(btn);
    });

    center.appendChild(pauseBtn);
    center.appendChild(speedGroup);

    // Colors
    const colorGroup = document.createElement('div');
    colorGroup.className = 'controls__colors';
    colorGroup.setAttribute('role', 'group');
    colorGroup.setAttribute('aria-label', 'Color theme');
    COLORS.forEach(color => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch';
        btn.dataset.color = color.value;
        btn.setAttribute('aria-label', `${color.name} theme`);
        btn.style.setProperty('--swatch-color', color.value);
        btn.addEventListener('click', () => applyColor(color));
        colorGroup.appendChild(btn);
    });

    el.appendChild(brand);
    el.appendChild(center);
    el.appendChild(colorGroup);
}

function init() {
    buildControls();
    applyColor(currentColor);
    applySpeed(currentSpeed);
}

init();
