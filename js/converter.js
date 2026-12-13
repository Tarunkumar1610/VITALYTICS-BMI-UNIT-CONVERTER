/**
 * VITALYTICS – Unit Studio Module
 * Supports Length, Weight, Temperature, Speed, Volume, and Time conversions
 * with instant live calculation, unit swapping, all-unit matrix, clipboard copy,
 * validation, and LocalStorage history.
 */
(function (global) {
  "use strict";

  const MAX_HISTORY = 40;

  const CATEGORIES = {
    length: {
      title: "Length Converter",
      allowNegative: false,
      defaultFrom: "km",
      defaultTo: "mi",
      defaultValue: 10,
      presets: [
        { label: "100 cm → in", val: 100, from: "cm", to: "in" },
        { label: "5 km → mi", val: 5, from: "km", to: "mi" },
        { label: "6 ft → m", val: 6, from: "ft", to: "m" }
      ],
      units: {
        mm: { name: "Millimeter", symbol: "mm", factor: 0.001 },
        cm: { name: "Centimeter", symbol: "cm", factor: 0.01 },
        m: { name: "Meter", symbol: "m", factor: 1 },
        km: { name: "Kilometer", symbol: "km", factor: 1000 },
        in: { name: "Inch", symbol: "in", factor: 0.0254 },
        ft: { name: "Foot", symbol: "ft", factor: 0.3048 },
        yd: { name: "Yard", symbol: "yd", factor: 0.9144 },
        mi: { name: "Mile", symbol: "mi", factor: 1609.344 },
        nmi: { name: "Nautical Mile", symbol: "nmi", factor: 1852 }
      }
    },
    weight: {
      title: "Weight & Mass Converter",
      allowNegative: false,
      defaultFrom: "kg",
      defaultTo: "lb",
      defaultValue: 70,
      presets: [
        { label: "70 kg → lb", val: 70, from: "kg", to: "lb" },
        { label: "16 oz → g", val: 16, from: "oz", to: "g" },
        { label: "12 st → kg", val: 12, from: "st", to: "kg" }
      ],
      units: {
        mg: { name: "Milligram", symbol: "mg", factor: 1e-6 },
        g: { name: "Gram", symbol: "g", factor: 0.001 },
        kg: { name: "Kilogram", symbol: "kg", factor: 1 },
        t: { name: "Metric Tonne", symbol: "t", factor: 1000 },
        oz: { name: "Ounce", symbol: "oz", factor: 0.028349523125 },
        lb: { name: "Pound", symbol: "lb", factor: 0.45359237 },
        st: { name: "Stone", symbol: "st", factor: 6.35029318 }
      }
    },
    temperature: {
      title: "Temperature Converter",
      allowNegative: true,
      defaultFrom: "C",
      defaultTo: "F",
      defaultValue: 37,
      presets: [
        { label: "37 °C → °F", val: 37, from: "C", to: "F" },
        { label: "0 °C → K", val: 0, from: "C", to: "K" },
        { label: "-40 °F → °C", val: -40, from: "F", to: "C" }
      ],
      units: {
        C: { name: "Celsius", symbol: "°C", min: -273.15 },
        F: { name: "Fahrenheit", symbol: "°F", min: -459.67 },
        K: { name: "Kelvin", symbol: "K", min: 0 }
      }
    },
    speed: {
      title: "Speed & Velocity Converter",
      allowNegative: false,
      defaultFrom: "kph",
      defaultTo: "mph",
      defaultValue: 100,
      presets: [
        { label: "100 km/h → mph", val: 100, from: "kph", to: "mph" },
        { label: "10 m/s → km/h", val: 10, from: "mps", to: "kph" },
        { label: "30 kn → mph", val: 30, from: "kn", to: "mph" }
      ],
      units: {
        mps: { name: "Meters / sec", symbol: "m/s", factor: 1 },
        kph: { name: "Kilometers / hr", symbol: "km/h", factor: 1 / 3.6 },
        mph: { name: "Miles / hr", symbol: "mph", factor: 0.44704 },
        kn: { name: "Knot", symbol: "kn", factor: 1852 / 3600 },
        fps: { name: "Feet / sec", symbol: "ft/s", factor: 0.3048 }
      }
    },
    volume: {
      title: "Volume & Capacity Converter",
      allowNegative: false,
      defaultFrom: "L",
      defaultTo: "gal",
      defaultValue: 5,
      presets: [
        { label: "5 L → gal", val: 5, from: "L", to: "gal" },
        { label: "500 mL → fl oz", val: 500, from: "mL", to: "floz" },
        { label: "2 cup → mL", val: 2, from: "cup", to: "mL" }
      ],
      units: {
        mL: { name: "Milliliter", symbol: "mL", factor: 0.001 },
        L: { name: "Liter", symbol: "L", factor: 1 },
        m3: { name: "Cubic Meter", symbol: "m³", factor: 1000 },
        tsp: { name: "US Teaspoon", symbol: "tsp", factor: 0.00492892159375 },
        tbsp: { name: "US Tablespoon", symbol: "tbsp", factor: 0.01478676478125 },
        floz: { name: "US Fluid Ounce", symbol: "fl oz", factor: 0.0295735295625 },
        cup: { name: "US Cup", symbol: "cup", factor: 0.2365882365 },
        pt: { name: "US Pint", symbol: "pt", factor: 0.473176473 },
        qt: { name: "US Quart", symbol: "qt", factor: 0.946352946 },
        gal: { name: "US Gallon", symbol: "gal", factor: 3.785411784 }
      }
    },
    time: {
      title: "Time Duration Converter",
      allowNegative: false,
      defaultFrom: "h",
      defaultTo: "min",
      defaultValue: 2.5,
      presets: [
        { label: "2.5 h → min", val: 2.5, from: "h", to: "min" },
        { label: "1 wk → h", val: 1, from: "wk", to: "h" },
        { label: "1 yr → d", val: 1, from: "yr", to: "d" }
      ],
      units: {
        ms: { name: "Millisecond", symbol: "ms", factor: 0.001 },
        s: { name: "Second", symbol: "s", factor: 1 },
        min: { name: "Minute", symbol: "min", factor: 60 },
        h: { name: "Hour", symbol: "h", factor: 3600 },
        d: { name: "Day", symbol: "d", factor: 86400 },
        wk: { name: "Week", symbol: "wk", factor: 604800 },
        mo: { name: "Month (avg)", symbol: "mo", factor: 2629746 },
        yr: { name: "Year (avg)", symbol: "yr", factor: 31556952 }
      }
    }
  };

  function convertTemperature(value, fromKey, toKey) {
    if (fromKey === toKey) return value;

    let celsius;
    if (fromKey === "C") celsius = value;
    else if (fromKey === "F") celsius = (value - 32) * (5 / 9);
    else celsius = value - 273.15;

    if (toKey === "C") return celsius;
    if (toKey === "F") return celsius * (9 / 5) + 32;
    return celsius + 273.15;
  }

  function convertValue(categoryKey, value, fromKey, toKey) {
    if (categoryKey === "temperature") {
      return convertTemperature(value, fromKey, toKey);
    }
    const units = CATEGORIES[categoryKey].units;
    const baseVal = value * units[fromKey].factor;
    return baseVal / units[toKey].factor;
  }

  function formatNumber(num) {
    if (!Number.isFinite(num)) return "--";
    if (Object.is(num, -0) || Math.abs(num) < 1e-13) return "0";

    const abs = Math.abs(num);
    if (abs >= 1e11 || (abs > 0 && abs < 1e-6)) {
      return num.toExponential(6).replace(/\.?0+e/, "e");
    }

    const clean = Number(num.toPrecision(10));
    return clean.toLocaleString("en-US", { maximumSignificantDigits: 10 }).replace(/,/g, "");
  }

  function getTemperatureFormulaText(fromKey, toKey) {
    if (fromKey === toKey) return `1 ${CATEGORIES.temperature.units[fromKey].symbol} = 1 ${CATEGORIES.temperature.units[toKey].symbol}`;
    const pair = `${fromKey}->${toKey}`;
    const formulas = {
      "C->F": "(°C × 9/5) + 32 = °F",
      "F->C": "(°F − 32) × 5/9 = °C",
      "C->K": "°C + 273.15 = K",
      "K->C": "K − 273.15 = °C",
      "F->K": "(°F − 32) × 5/9 + 273.15 = K",
      "K->F": "(K − 273.15) × 9/5 + 32 = °F"
    };
    return formulas[pair] || "";
  }

  function formatDateShort(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "Unknown";
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function initConverterModule(app) {
    const storage = global.VitalyticsStorage;
    const prefs = storage.getPrefs();
    const initialCat = CATEGORIES[prefs.convCategory] ? prefs.convCategory : "length";

    const state = {
      category: initialCat,
      fromUnit: CATEGORIES[initialCat].defaultFrom,
      toUnit: CATEGORIES[initialCat].defaultTo,
      history: storage.getConvHistory(),
      lastFormattedResult: "",
      isSwapRotated: false
    };

    const el = {
      categoryTabs: document.getElementById("converterCategoryTabs"),
      categoryTitle: document.getElementById("convCategoryTitle"),
      quickPresets: document.getElementById("convQuickPresets"),

      fromValue: document.getElementById("convFromValue"),
      fromUnit: document.getElementById("convFromUnit"),
      fromSymbol: document.getElementById("convFromSymbol"),

      toValue: document.getElementById("convToValue"),
      toUnit: document.getElementById("convToUnit"),
      toSymbol: document.getElementById("convToSymbol"),

      swapBtn: document.getElementById("swapUnitsBtn"),
      copyResultBtn: document.getElementById("copyResultBtn"),
      copyBtnLabel: document.getElementById("copyBtnLabel"),
      copyEquationBtn: document.getElementById("copyEquationBtn"),
      saveConvBtn: document.getElementById("saveConvBtn"),

      convError: document.getElementById("convError"),
      formulaText: document.getElementById("convFormulaText"),
      matrixGrid: document.getElementById("convMatrixGrid"),

      convHistoryList: document.getElementById("convHistoryList"),
      convHistoryEmpty: document.getElementById("convHistoryEmpty"),
      clearConvHistoryBtn: document.getElementById("clearConvHistoryBtn"),
      convHistoryBadge: document.getElementById("convHistoryBadge")
    };

    function populateUnitSelects() {
      const units = CATEGORIES[state.category].units;
      el.fromUnit.innerHTML = "";
      el.toUnit.innerHTML = "";

      Object.keys(units).forEach((key) => {
        const u = units[key];
        const label = `${u.name} (${u.symbol})`;

        const optFrom = document.createElement("option");
        optFrom.value = key;
        optFrom.textContent = label;
        el.fromUnit.appendChild(optFrom);

        const optTo = document.createElement("option");
        optTo.value = key;
        optTo.textContent = label;
        el.toUnit.appendChild(optTo);
      });

      el.fromUnit.value = state.fromUnit;
      el.toUnit.value = state.toUnit;
    }

    function renderPresets() {
      const presets = CATEGORIES[state.category].presets;
      el.quickPresets.innerHTML = "";
      presets.forEach((p) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "preset-chip";
        btn.textContent = p.label;
        btn.addEventListener("click", () => {
          state.fromUnit = p.from;
          state.toUnit = p.to;
          el.fromUnit.value = p.from;
          el.toUnit.value = p.to;
          el.fromValue.value = String(p.val);
          calculateAndRender();
        });
        el.quickPresets.appendChild(btn);
      });
    }

    function validateInput() {
      const raw = el.fromValue.value.trim();
      const cat = CATEGORIES[state.category];
      el.fromValue.classList.remove("is-invalid");
      el.convError.textContent = "";

      if (raw === "") {
        el.fromValue.classList.add("is-invalid");
        el.convError.textContent = "Enter a numeric value to convert.";
        return null;
      }

      const num = Number(raw);
      if (!Number.isFinite(num)) {
        el.fromValue.classList.add("is-invalid");
        el.convError.textContent = "Please enter a valid finite number.";
        return null;
      }

      if (state.category === "temperature") {
        const unitMeta = cat.units[state.fromUnit];
        if (num < unitMeta.min) {
          el.fromValue.classList.add("is-invalid");
          el.convError.textContent = `Value cannot be below absolute zero (${unitMeta.min} ${unitMeta.symbol}).`;
          return null;
        }
      } else if (!cat.allowNegative && num < 0) {
        el.fromValue.classList.add("is-invalid");
        el.convError.textContent = `Negative values are not valid for ${state.category} measurements.`;
        return null;
      }

      return num;
    }

    function updateFormulaBar() {
      const units = CATEGORIES[state.category].units;
      if (state.category === "temperature") {
        el.formulaText.textContent = getTemperatureFormulaText(state.fromUnit, state.toUnit);
        return;
      }
      const oneUnit = convertValue(state.category, 1, state.fromUnit, state.toUnit);
      el.formulaText.textContent = `1 ${units[state.fromUnit].symbol} = ${formatNumber(oneUnit)} ${units[state.toUnit].symbol}`;
    }

    function renderMatrix(validValue) {
      const units = CATEGORIES[state.category].units;
      el.matrixGrid.innerHTML = "";

      Object.keys(units).forEach((unitKey) => {
        const u = units[unitKey];
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = "matrix-tile" + (unitKey === state.toUnit ? " is-target" : "");
        tile.title = `Select ${u.name} and copy value`;

        const nameEl = document.createElement("span");
        nameEl.className = "matrix-unit-name";
        nameEl.textContent = `${u.name} (${u.symbol})`;

        const valEl = document.createElement("span");
        valEl.className = "matrix-unit-val";

        if (validValue === null) {
          valEl.textContent = "--";
          tile.disabled = true;
        } else {
          const converted = convertValue(state.category, validValue, state.fromUnit, unitKey);
          const formatted = formatNumber(converted);
          valEl.textContent = `${formatted} ${u.symbol}`;
          tile.addEventListener("click", () => {
            state.toUnit = unitKey;
            el.toUnit.value = unitKey;
            calculateAndRender();
            copyTextToClipboard(`${formatted} ${u.symbol}`, `Copied ${formatted} ${u.symbol}`);
          });
        }

        tile.append(nameEl, valEl);
        el.matrixGrid.appendChild(tile);
      });
    }

    function calculateAndRender() {
      const units = CATEGORIES[state.category].units;
      el.fromSymbol.textContent = units[state.fromUnit].symbol;
      el.toSymbol.textContent = units[state.toUnit].symbol;
      updateFormulaBar();

      const validValue = validateInput();
      const hasValid = validValue !== null;

      el.copyResultBtn.disabled = !hasValid;
      el.copyEquationBtn.disabled = !hasValid;
      el.saveConvBtn.disabled = !hasValid;

      if (!hasValid) {
        state.lastFormattedResult = "";
        el.toValue.textContent = "--";
        renderMatrix(null);
        return;
      }

      const out = convertValue(state.category, validValue, state.fromUnit, state.toUnit);
      const formatted = formatNumber(out);
      state.lastFormattedResult = formatted;
      el.toValue.textContent = formatted;
      renderMatrix(validValue);
    }

    function selectCategory(catKey) {
      if (!CATEGORIES[catKey]) return;
      state.category = catKey;
      const cat = CATEGORIES[catKey];
      state.fromUnit = cat.defaultFrom;
      state.toUnit = cat.defaultTo;
      storage.updatePrefs({ convCategory: catKey });

      const tabs = el.categoryTabs.querySelectorAll(".conv-cat-btn");
      tabs.forEach((btn) => {
        const active = btn.dataset.cat === catKey;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });

      el.categoryTitle.textContent = cat.title;
      el.fromValue.value = String(cat.defaultValue);
      populateUnitSelects();
      renderPresets();
      calculateAndRender();
    }

    function swapUnits() {
      const prevFrom = state.fromUnit;
      state.fromUnit = state.toUnit;
      state.toUnit = prevFrom;

      el.fromUnit.value = state.fromUnit;
      el.toUnit.value = state.toUnit;

      state.isSwapRotated = !state.isSwapRotated;
      el.swapBtn.classList.toggle("is-rotated", state.isSwapRotated);

      calculateAndRender();
    }

    function copyTextToClipboard(text, toastMessage, animateCopyBtn) {
      const onSuccess = () => {
        if (animateCopyBtn) {
          el.copyResultBtn.classList.add("is-copied");
          el.copyBtnLabel.textContent = "Copied!";
          global.setTimeout(() => {
            el.copyResultBtn.classList.remove("is-copied");
            el.copyBtnLabel.textContent = "Copy";
          }, 1500);
        }
        app.showToast(toastMessage || "Copied to clipboard.");
      };

      if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(text).then(onSuccess).catch(() => {
          fallbackCopy(text, onSuccess);
        });
      } else {
        fallbackCopy(text, onSuccess);
      }
    }

    function fallbackCopy(text, onSuccess) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        onSuccess();
      } catch (_) {
        app.showToast("Clipboard permission unavailable.", true);
      } finally {
        document.body.removeChild(ta);
      }
    }

    function saveConversion() {
      const validValue = validateInput();
      if (validValue === null) {
        app.showToast("Enter a valid value before saving.", true);
        return;
      }

      const units = CATEGORIES[state.category].units;
      const fromFormatted = formatNumber(validValue);
      const toFormatted = state.lastFormattedResult;

      const entry = {
        id: "conv_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        timestamp: new Date().toISOString(),
        category: state.category,
        fromValue: validValue,
        fromUnit: state.fromUnit,
        toUnit: state.toUnit,
        expression: `${fromFormatted} ${units[state.fromUnit].symbol} → ${toFormatted} ${units[state.toUnit].symbol}`,
        resultOnly: toFormatted
      };

      state.history.unshift(entry);
      if (state.history.length > MAX_HISTORY) {
        state.history = state.history.slice(0, MAX_HISTORY);
      }

      storage.saveConvHistory(state.history);
      renderHistory();
      app.showToast(`Saved: ${entry.expression}`);
    }

    function restoreConversion(entry) {
      if (!CATEGORIES[entry.category]) return;
      selectCategory(entry.category);
      state.fromUnit = entry.fromUnit;
      state.toUnit = entry.toUnit;
      el.fromUnit.value = entry.fromUnit;
      el.toUnit.value = entry.toUnit;
      el.fromValue.value = String(entry.fromValue);
      calculateAndRender();
      app.showToast(`Restored ${entry.expression}`);
    }

    function deleteHistoryEntry(id) {
      state.history = state.history.filter((item) => item.id !== id);
      storage.saveConvHistory(state.history);
      renderHistory();
      app.showToast("Conversion removed.");
    }

    function clearHistory() {
      if (state.history.length === 0) return;
      state.history = [];
      storage.saveConvHistory([]);
      renderHistory();
      app.showToast("Conversion history cleared.");
    }

    function renderHistory() {
      el.convHistoryBadge.textContent = String(state.history.length);
      el.clearConvHistoryBtn.disabled = state.history.length === 0;
      el.convHistoryList.innerHTML = "";
      el.convHistoryEmpty.classList.toggle("is-hidden", state.history.length > 0);

      state.history.forEach((entry) => {
        const li = document.createElement("li");
        li.className = "history-item";

        const main = document.createElement("div");
        main.className = "history-item-main";

        const top = document.createElement("div");
        top.className = "history-item-top";

        const catBadge = document.createElement("span");
        catBadge.className = "history-tag";
        catBadge.textContent = entry.category.toUpperCase();

        const expr = document.createElement("span");
        expr.className = "history-bmi-badge";
        expr.textContent = entry.expression;

        top.append(catBadge, expr);

        const time = document.createElement("span");
        time.className = "history-time";
        time.textContent = formatDateShort(entry.timestamp);

        main.append(top, time);

        const actions = document.createElement("div");
        actions.className = "history-item-actions";

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "icon-btn";
        copyBtn.title = "Copy expression";
        copyBtn.setAttribute("aria-label", `Copy ${entry.expression}`);
        copyBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
        copyBtn.addEventListener("click", () => copyTextToClipboard(entry.expression, `Copied: ${entry.expression}`));

        const restoreBtn = document.createElement("button");
        restoreBtn.type = "button";
        restoreBtn.className = "icon-btn";
        restoreBtn.title = "Load conversion";
        restoreBtn.setAttribute("aria-label", `Load ${entry.expression}`);
        restoreBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 3v5h5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        restoreBtn.addEventListener("click", () => restoreConversion(entry));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "icon-btn is-delete";
        delBtn.title = "Delete entry";
        delBtn.setAttribute("aria-label", `Delete ${entry.expression}`);
        delBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12" stroke-linecap="round"/></svg>`;
        delBtn.addEventListener("click", () => deleteHistoryEntry(entry.id));

        actions.append(copyBtn, restoreBtn, delBtn);
        li.append(main, actions);
        el.convHistoryList.appendChild(li);
      });
    }

    // Events
    el.categoryTabs.querySelectorAll(".conv-cat-btn").forEach((btn) => {
      btn.addEventListener("click", () => selectCategory(btn.dataset.cat));
    });

    el.fromValue.addEventListener("input", calculateAndRender);
    el.fromUnit.addEventListener("change", () => {
      state.fromUnit = el.fromUnit.value;
      calculateAndRender();
    });
    el.toUnit.addEventListener("change", () => {
      state.toUnit = el.toUnit.value;
      calculateAndRender();
    });

    el.swapBtn.addEventListener("click", swapUnits);

    el.copyResultBtn.addEventListener("click", () => {
      if (!state.lastFormattedResult) return;
      copyTextToClipboard(state.lastFormattedResult, `Copied ${state.lastFormattedResult}`, true);
    });

    el.copyEquationBtn.addEventListener("click", () => {
      const validValue = validateInput();
      if (validValue === null || !state.lastFormattedResult) return;
      const units = CATEGORIES[state.category].units;
      const fromVal = formatNumber(validValue);
      const eq = `${fromVal} ${units[state.fromUnit].symbol} = ${state.lastFormattedResult} ${units[state.toUnit].symbol}`;
      copyTextToClipboard(eq, `Copied: ${eq}`);
    });

    el.saveConvBtn.addEventListener("click", saveConversion);
    el.clearConvHistoryBtn.addEventListener("click", clearHistory);

    // Initialize
    selectCategory(state.category);
    renderHistory();
  }

  global.initConverterModule = initConverterModule;
})(window);
