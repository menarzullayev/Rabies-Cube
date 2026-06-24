import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// Mock localStorage for Node.js
const store = {};
const localStorage = {
    getItem:  k => store[k] ?? null,
    setItem:  (k, v) => { store[k] = v; },
    removeItem: k => { delete store[k]; },
};
globalThis.localStorage = localStorage;

const { loadPrefs, savePrefs } = await import('./storage.js');

describe('loadPrefs', () => {
    beforeEach(() => { Object.keys(store).forEach(k => delete store[k]); });

    it('returns {} when nothing stored', () => {
        assert.deepEqual(loadPrefs(), {});
    });

    it('returns stored value', () => {
        store['rabies-cube-prefs'] = JSON.stringify({ color: '#00ffe1' });
        assert.equal(loadPrefs().color, '#00ffe1');
    });

    it('returns {} on corrupted JSON', () => {
        store['rabies-cube-prefs'] = 'not-json';
        assert.deepEqual(loadPrefs(), {});
    });
});

describe('savePrefs', () => {
    beforeEach(() => { Object.keys(store).forEach(k => delete store[k]); });

    it('saves a single key', () => {
        savePrefs({ color: '#9b59ff' });
        assert.equal(loadPrefs().color, '#9b59ff');
    });

    it('merges with existing prefs', () => {
        savePrefs({ color: '#00ffe1' });
        savePrefs({ speed: '20s' });
        const p = loadPrefs();
        assert.equal(p.color, '#00ffe1');
        assert.equal(p.speed, '20s');
    });

    it('overwrites existing key', () => {
        savePrefs({ color: '#00ffe1' });
        savePrefs({ color: '#ff6b35' });
        assert.equal(loadPrefs().color, '#ff6b35');
    });
});
