/**
 * VITALYTICS – Storage Service
 * Safe LocalStorage persistence with in-memory fallback for restricted contexts.
 */
(function (global) {
  "use strict";

  const KEYS = {
    BMI_HISTORY: "vitalytics_bmi_history_v1",
    CONV_HISTORY: "vitalytics_conv_history_v1",
    PREFS: "vitalytics_prefs_v1"
  };

  const memoryFallback = new Map();

  function readRaw(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (_) {
      return memoryFallback.has(key) ? memoryFallback.get(key) : null;
    }
  }

  function writeRaw(key, value) {
    try {
      global.localStorage.setItem(key, value);
    } catch (_) {
      memoryFallback.set(key, value);
    }
  }

  function loadJson(key, fallback) {
    const raw = readRaw(key);
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, data) {
    try {
      writeRaw(key, JSON.stringify(data));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getBmiHistory() {
    const items = loadJson(KEYS.BMI_HISTORY, []);
    return Array.isArray(items) ? items : [];
  }

  function saveBmiHistory(items) {
    return saveJson(KEYS.BMI_HISTORY, items);
  }

  function getConvHistory() {
    const items = loadJson(KEYS.CONV_HISTORY, []);
    return Array.isArray(items) ? items : [];
  }

  function saveConvHistory(items) {
    return saveJson(KEYS.CONV_HISTORY, items);
  }

  function getPrefs() {
    const prefs = loadJson(KEYS.PREFS, {});
    return prefs && typeof prefs === "object" && !Array.isArray(prefs) ? prefs : {};
  }

  function updatePrefs(patch) {
    const current = getPrefs();
    const next = Object.assign({}, current, patch);
    saveJson(KEYS.PREFS, next);
    return next;
  }

  global.VitalyticsStorage = {
    getBmiHistory,
    saveBmiHistory,
    getConvHistory,
    saveConvHistory,
    getPrefs,
    updatePrefs
  };
})(window);
