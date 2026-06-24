import { loadPrefs, savePrefs } from './storage.js';

// ── Constants ─────────────────────────────────────────────────────────────────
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

export const SIZES = [2, 3, 4];
const CIRCLE_MIN  = 1;
const CIRCLE_MAX  = 3.5;
const ROT_X_DEF   = -5;
const ROT_Y_DEF   = -50;

// ── DOM ───────────────────────────────────────────────────────────────────────
const root   = document.documentElement;
const cubeEl = document.querySelector('.cube');

// ── State ─────────────────────────────────────────────────────────────────────
const prefs = loadPrefs();
const state = {
    color:      COLORS.find(c => c.value === prefs.color) ?? COLORS[0],
    speed:      SPEEDS.find(s => s.duration === prefs.speed) ?? SPEEDS[1],
    cubeSize:   Number(prefs.cubeSize)   || 3,
    circleSize: Number(prefs.circleSize) || 2,
    isPaused:   false,
    rotX:       ROT_X_DEF,
    rotY:       ROT_Y_DEF,
};

// ── Drag state ────────────────────────────────────────────────────────────────
const drag = { active: false, lastX: 0, lastY: 0, velX: 0, velY: 0, rafId: null };

// ── Cube builder ──────────────────────────────────────────────────────────────
function buildCube(n) {
    root.style.setProperty('--cols', n);
    let html = '';
    for (let layer = 0; layer < n; layer++) {
        html += `<div class="cube__wrapper" style="--i:${layer};">`;
        for (let row = 0; row < n; row++) {
            html += `<div class="cube__row" style="opacity:${row === layer ? 1 : 0};">`;
            for (let col = 0; col < n; col++) {
                html += `<div class="cube__block">
                    <span class="cube__block__circle cube__block__circle--front"></span>
                    <span class="cube__block__circle cube__block__circle--middle"></span>
                    <span class="cube__block__circle cube__block__circle--back"></span>
                </div>`;
            }
            html += '</div>';
        }
        html += '</div>';
    }
    cubeEl.innerHTML = html;
}

// ── Camera ────────────────────────────────────────────────────────────────────
function updateCubeTransform() {
    cubeEl.style.transform =
        `rotateY(${state.rotY}deg) rotateX(${state.rotX}deg) rotateZ(15deg)`;
}

export function resetCamera() {
    state.rotX = ROT_X_DEF;
    state.rotY = ROT_Y_DEF;
    drag.velX  = 0;
    drag.velY  = 0;
    if (drag.rafId) { cancelAnimationFrame(drag.rafId); drag.rafId = null; }
    updateCubeTransform();
}

function startInertia() {
    function tick() {
        drag.velX *= 0.92;
        drag.velY *= 0.92;
        state.rotY += drag.velX * 0.4;
        state.rotX -= drag.velY * 0.4;
        updateCubeTransform();
        if (Math.abs(drag.velX) > 0.08 || Math.abs(drag.velY) > 0.08) {
            drag.rafId = requestAnimationFrame(tick);
        } else {
            drag.rafId = null;
        }
    }
    if (Math.abs(drag.velX) > 0.4 || Math.abs(drag.velY) > 0.4) {
        drag.rafId = requestAnimationFrame(tick);
    }
}

// ── Drag (mouse + touch) ──────────────────────────────────────────────────────
function bindDrag() {
    function onStart(x, y) {
        drag.active = true;
        drag.lastX  = x;
        drag.lastY  = y;
        drag.velX   = 0;
        drag.velY   = 0;
        if (drag.rafId) { cancelAnimationFrame(drag.rafId); drag.rafId = null; }
    }

    function onMove(x, y) {
        if (!drag.active) return;
        const dx = x - drag.lastX;
        const dy = y - drag.lastY;
        drag.velX  = dx;
        drag.velY  = dy;
        drag.lastX = x;
        drag.lastY = y;
        state.rotY += dx * 0.5;
        state.rotX -= dy * 0.5;
        updateCubeTransform();
    }

    function onEnd() {
        if (!drag.active) return;
        drag.active = false;
        document.body.style.cursor = '';
        startInertia();
    }

    document.addEventListener('mousedown', e => {
        if (e.target.closest('.controls, input, button')) return;
        document.body.style.cursor = 'grabbing';
        onStart(e.clientX, e.clientY);
    });
    document.addEventListener('mousemove', e => onMove(e.clientX, e.clientY));
    document.addEventListener('mouseup', onEnd);
    document.addEventListener('mouseleave', onEnd);

    document.addEventListener('touchstart', e => {
        if (e.target.closest('.controls, input, button')) return;
        onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    document.addEventListener('touchmove', e => {
        onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    document.addEventListener('touchend', onEnd);
}

// ── Apply functions ───────────────────────────────────────────────────────────
export function applyColor(color) {
    state.color = color;
    root.style.setProperty('--color-circle', color.value);
    savePrefs({ color: color.value });
    document.querySelectorAll('.swatch').forEach(btn =>
        btn.classList.toggle('swatch--active', btn.dataset.color === color.value));
}

export function applySpeed(speed) {
    state.speed = speed;
    root.style.setProperty('--anim-duration', speed.duration);
    savePrefs({ speed: speed.duration });
    document.querySelectorAll('.speed-btn').forEach(btn =>
        btn.classList.toggle('speed-btn--active', btn.dataset.duration === speed.duration));
}

export function applyCircleSize(rem) {
    state.circleSize = rem;
    root.style.setProperty('--circle-size', rem + 'rem');
    savePrefs({ circleSize: rem });
}

export function applyCubeSize(n) {
    state.cubeSize = n;
    buildCube(n);
    savePrefs({ cubeSize: n });
    document.querySelectorAll('.size-btn').forEach(btn =>
        btn.classList.toggle('size-btn--active', Number(btn.dataset.size) === n));
}

export function setPaused(paused) {
    state.isPaused = paused;
    root.style.setProperty('--play-state', paused ? 'paused' : 'running');
    const btn = document.getElementById('pauseBtn');
    if (btn) {
        btn.textContent = paused ? 'Play' : 'Pause';
        btn.setAttribute('aria-pressed', String(paused));
    }
}

// ── Keyboard ──────────────────────────────────────────────────────────────────
function bindKeyboard() {
    document.addEventListener('keydown', e => {
        if (e.target.matches('input[type=range]')) return;
        if (e.target.matches('input, textarea')) return;
        const si = SPEEDS.indexOf(state.speed);
        switch (e.key) {
            case ' ':
                e.preventDefault();
                setPaused(!state.isPaused);
                break;
            case 'ArrowRight':
                e.preventDefault();
                if (si < SPEEDS.length - 1) applySpeed(SPEEDS[si + 1]);
                break;
            case 'ArrowLeft':
                e.preventDefault();
                if (si > 0) applySpeed(SPEEDS[si - 1]);
                break;
            case '1': case '2': case '3': case '4':
                applyColor(COLORS[Number(e.key) - 1]);
                break;
            case 'r': case 'R':
                resetCamera();
                break;
            case '?':
                toggleHelp();
                break;
            case 'Escape':
                closeHelp();
                break;
        }
    });
}

// ── Help modal ────────────────────────────────────────────────────────────────
function buildHelpModal() {
    const modal = document.createElement('div');
    modal.id = 'helpModal';
    modal.className = 'help-modal hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', 'Keyboard shortcuts');
    modal.innerHTML = `
        <div class="help-modal__box">
            <button class="help-modal__close" id="helpClose" aria-label="Close">✕</button>
            <h2>Keyboard Shortcuts</h2>
            <table>
                <tr><td><kbd>Space</kbd></td><td>Pause / Play</td></tr>
                <tr><td><kbd>←</kbd> <kbd>→</kbd></td><td>Speed</td></tr>
                <tr><td><kbd>1</kbd>–<kbd>4</kbd></td><td>Color theme</td></tr>
                <tr><td><kbd>R</kbd></td><td>Reset camera</td></tr>
                <tr><td><kbd>?</kbd></td><td>Toggle this help</td></tr>
                <tr><td><kbd>Esc</kbd></td><td>Close help</td></tr>
                <tr><td>Drag</td><td>Rotate cube</td></tr>
            </table>
        </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', e => { if (e.target === modal) closeHelp(); });
    document.getElementById('helpClose').addEventListener('click', closeHelp);
}

function toggleHelp() {
    document.getElementById('helpModal')?.classList.toggle('hidden');
}
function closeHelp() {
    document.getElementById('helpModal')?.classList.add('hidden');
}

// ── Controls builder ──────────────────────────────────────────────────────────
function buildControls() {
    const el = document.getElementById('controls');
    if (!el) return;

    // Row 1
    const row1 = document.createElement('div');
    row1.className = 'controls__row';

    // Brand
    const brand = document.createElement('div');
    brand.className = 'controls__brand';
    brand.innerHTML = `
        <a href="https://github.com/menarzullayev" target="_blank" rel="noopener noreferrer">menarzullayev</a>
        <strong>Rabies Cube</strong>
    `;

    // Pause
    const pauseBtn = document.createElement('button');
    pauseBtn.id = 'pauseBtn';
    pauseBtn.type = 'button';
    pauseBtn.className = 'btn btn--primary';
    pauseBtn.textContent = 'Pause';
    pauseBtn.setAttribute('aria-pressed', 'false');
    pauseBtn.addEventListener('click', () => setPaused(!state.isPaused));

    // Speed
    const speedGroup = document.createElement('div');
    speedGroup.className = 'ctrl-group';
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

    // Colors
    const colorGroup = document.createElement('div');
    colorGroup.className = 'ctrl-group';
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

    // Cube size
    const sizeGroup = document.createElement('div');
    sizeGroup.className = 'ctrl-group';
    sizeGroup.setAttribute('aria-label', 'Cube size');
    SIZES.forEach(n => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn size-btn';
        btn.dataset.size = n;
        btn.textContent = `${n}×${n}`;
        btn.addEventListener('click', () => applyCubeSize(n));
        sizeGroup.appendChild(btn);
    });

    // Right: circle size slider + reset + help
    const rightGroup = document.createElement('div');
    rightGroup.className = 'ctrl-group ctrl-group--right';

    const sliderWrap = document.createElement('label');
    sliderWrap.className = 'slider-wrap';
    sliderWrap.innerHTML = `<span>Size</span>`;
    const slider = document.createElement('input');
    slider.type  = 'range';
    slider.min   = CIRCLE_MIN;
    slider.max   = CIRCLE_MAX;
    slider.step  = '0.25';
    slider.value = state.circleSize;
    slider.className = 'size-slider';
    slider.setAttribute('aria-label', 'Circle size');
    slider.addEventListener('input', () => applyCircleSize(Number(slider.value)));
    sliderWrap.appendChild(slider);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn--icon';
    resetBtn.title = 'Reset camera (R)';
    resetBtn.setAttribute('aria-label', 'Reset camera');
    resetBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 12a9 9 0 1 0 9-9"/><polyline points="3 3 3 9 9 9"/></svg>`;
    resetBtn.addEventListener('click', resetCamera);

    const helpBtn = document.createElement('button');
    helpBtn.type = 'button';
    helpBtn.className = 'btn btn--icon';
    helpBtn.title = 'Keyboard shortcuts (?)';
    helpBtn.setAttribute('aria-label', 'Keyboard shortcuts');
    helpBtn.textContent = '?';
    helpBtn.addEventListener('click', toggleHelp);

    rightGroup.appendChild(sliderWrap);
    rightGroup.appendChild(resetBtn);
    rightGroup.appendChild(helpBtn);

    row1.appendChild(brand);
    row1.appendChild(pauseBtn);
    row1.appendChild(speedGroup);
    row1.appendChild(colorGroup);
    row1.appendChild(sizeGroup);
    row1.appendChild(rightGroup);

    el.appendChild(row1);
}

// ── Init ──────────────────────────────────────────────────────────────────────
function init() {
    buildCube(state.cubeSize);
    buildControls();
    buildHelpModal();
    bindDrag();
    bindKeyboard();
    applyColor(state.color);
    applySpeed(state.speed);
    applyCircleSize(state.circleSize);
    updateCubeTransform();
}

init();
