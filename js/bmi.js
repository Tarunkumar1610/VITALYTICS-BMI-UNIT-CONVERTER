/**
 * VITALYTICS – BMI Studio Module
 * Handles metric/imperial BMI computation, animated SVG gauge, category spectrum,
 * input validation, LocalStorage history, and snapshot comparison.
 */
(function (global) {
  "use strict";

  const KG_PER_LB = 0.45359237;
  const CM_PER_INCH = 2.54;
  const MAX_HISTORY = 40;

  const CATEGORIES = [
    { id: "underweight", label: "Underweight", color: "#38bdf8", min: 0, max: 18.5 },
    { id: "normal", label: "Normal Weight", color: "#b4ff39", min: 18.5, max: 25 },
    { id: "overweight", label: "Overweight", color: "#facc15", min: 25, max: 30 },
    { id: "obese", label: "Obese", color: "#fb7185", min: 30, max: Infinity }
  ];

  function classifyBmi(bmi) {
    if (bmi < 18.5) return CATEGORIES[0];
    if (bmi < 25) return CATEGORIES[1];
    if (bmi < 30) return CATEGORIES[2];
    return CATEGORIES[3];
  }

  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  function roundTo(val, decimals) {
    const factor = Math.pow(10, decimals);
    return Math.round(val * factor) / factor;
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

  function initBmiModule(app) {
    const storage = global.VitalyticsStorage;
    const prefs = storage.getPrefs();

    const state = {
      system: prefs.bmiSystem === "imperial" ? "imperial" : "metric",
      history: storage.getBmiHistory(),
      currentResult: null,
      gaugeCurrentProgress: 0,
      gaugeCurrentBmi: 0,
      gaugeAnimId: null,
      compareA: "",
      compareB: "live"
    };

    // DOM Elements
    const el = {
      btnMetric: document.getElementById("btnMetric"),
      btnImperial: document.getElementById("btnImperial"),
      metricHeightGroup: document.getElementById("metricHeightGroup"),
      imperialHeightGroup: document.getElementById("imperialHeightGroup"),
      metricWeightGroup: document.getElementById("metricWeightGroup"),
      imperialWeightGroup: document.getElementById("imperialWeightGroup"),

      heightCm: document.getElementById("heightCm"),
      heightCmRange: document.getElementById("heightCmRange"),
      heightCmError: document.getElementById("heightCmError"),

      heightFt: document.getElementById("heightFt"),
      heightIn: document.getElementById("heightIn"),
      heightImpError: document.getElementById("heightImpError"),

      weightKg: document.getElementById("weightKg"),
      weightKgRange: document.getElementById("weightKgRange"),
      weightKgError: document.getElementById("weightKgError"),

      weightLbs: document.getElementById("weightLbs"),
      weightLbsRange: document.getElementById("weightLbsRange"),
      weightLbsError: document.getElementById("weightLbsError"),

      bmiNote: document.getElementById("bmiNote"),
      bmiForm: document.getElementById("bmiForm"),
      saveBmiBtn: document.getElementById("saveBmiBtn"),
      resetBmiBtn: document.getElementById("resetBmiBtn"),

      bmiCategoryBadge: document.getElementById("bmiCategoryBadge"),
      bmiValueDisplay: document.getElementById("bmiValueDisplay"),
      healthyRangeDisplay: document.getElementById("healthyRangeDisplay"),
      weightDeltaAdvice: document.getElementById("weightDeltaAdvice"),
      bmiPrimeDisplay: document.getElementById("bmiPrimeDisplay"),
      bmiCategoriesGrid: document.getElementById("bmiCategoriesGrid"),

      gaugeProgressArc: document.getElementById("gaugeProgressArc"),
      gaugeIndicatorDot: document.getElementById("gaugeIndicatorDot"),

      compareSelectA: document.getElementById("compareSelectA"),
      compareSelectB: document.getElementById("compareSelectB"),
      compareLatestBtn: document.getElementById("compareLatestBtn"),
      compareResultsBody: document.getElementById("compareResultsBody"),

      bmiHistoryList: document.getElementById("bmiHistoryList"),
      bmiHistoryEmpty: document.getElementById("bmiHistoryEmpty"),
      clearBmiHistoryBtn: document.getElementById("clearBmiHistoryBtn"),
      bmiHistoryBadge: document.getElementById("bmiHistoryBadge")
    };

    let arcLength = 0;

    function ensureArcLength() {
      if (!el.gaugeProgressArc) return 400;
      if (arcLength <= 0) {
        try {
          const len = el.gaugeProgressArc.getTotalLength();
          if (len > 0) {
            arcLength = len;
            el.gaugeProgressArc.style.strokeDasharray = String(arcLength);
            el.gaugeProgressArc.style.strokeDashoffset = String(arcLength);
          }
        } catch (_) {
          return 400;
        }
      }
      return arcLength > 0 ? arcLength : 400;
    }

    ensureArcLength();

    function clearErrors() {
      const pairs = [
        [el.heightCm, el.heightCmError],
        [el.heightFt, el.heightImpError],
        [el.heightIn, el.heightImpError],
        [el.weightKg, el.weightKgError],
        [el.weightLbs, el.weightLbsError]
      ];
      pairs.forEach(([input, msgEl]) => {
        if (input) input.classList.remove("is-invalid");
        if (msgEl) msgEl.textContent = "";
      });
    }

    function setFieldError(input, msgEl, message) {
      if (input) input.classList.add("is-invalid");
      if (msgEl) msgEl.textContent = message;
    }

    function readAndValidate() {
      clearErrors();
      let valid = true;
      let heightCm = 0;
      let weightKg = 0;
      let displayInput = "";

      if (state.system === "metric") {
        const h = parseFloat(el.heightCm.value);
        const w = parseFloat(el.weightKg.value);

        if (el.heightCm.value.trim() === "" || Number.isNaN(h)) {
          setFieldError(el.heightCm, el.heightCmError, "Enter height in centimeters.");
          valid = false;
        } else if (h < 50 || h > 272) {
          setFieldError(el.heightCm, el.heightCmError, "Height must be between 50 and 272 cm.");
          valid = false;
        } else {
          heightCm = h;
        }

        if (el.weightKg.value.trim() === "" || Number.isNaN(w)) {
          setFieldError(el.weightKg, el.weightKgError, "Enter weight in kilograms.");
          valid = false;
        } else if (w < 15 || w > 450) {
          setFieldError(el.weightKg, el.weightKgError, "Weight must be between 15 and 450 kg.");
          valid = false;
        } else {
          weightKg = w;
        }

        displayInput = `${roundTo(heightCm, 1)} cm · ${roundTo(weightKg, 1)} kg`;
      } else {
        const ft = parseFloat(el.heightFt.value);
        const inch = el.heightIn.value.trim() === "" ? 0 : parseFloat(el.heightIn.value);
        const lbs = parseFloat(el.weightLbs.value);

        if (el.heightFt.value.trim() === "" || Number.isNaN(ft) || Number.isNaN(inch)) {
          setFieldError(el.heightFt, el.heightImpError, "Enter valid feet and inches.");
          valid = false;
        } else if (ft < 1 || ft > 8 || !Number.isInteger(ft)) {
          setFieldError(el.heightFt, el.heightImpError, "Feet must be a whole number (1–8).");
          valid = false;
        } else if (inch < 0 || inch >= 12) {
          setFieldError(el.heightIn, el.heightImpError, "Inches must be between 0 and 11.9.");
          valid = false;
        } else {
          const totalIn = ft * 12 + inch;
          if (totalIn < 20 || totalIn > 107) {
            setFieldError(el.heightFt, el.heightImpError, "Total height must be 1 ft 8 in – 8 ft 11 in.");
            valid = false;
          } else {
            heightCm = totalIn * CM_PER_INCH;
          }
        }

        if (el.weightLbs.value.trim() === "" || Number.isNaN(lbs)) {
          setFieldError(el.weightLbs, el.weightLbsError, "Enter weight in pounds.");
          valid = false;
        } else if (lbs < 33 || lbs > 992) {
          setFieldError(el.weightLbs, el.weightLbsError, "Weight must be between 33 and 992 lbs.");
          valid = false;
        } else {
          weightKg = lbs * KG_PER_LB;
        }

        displayInput = `${ft} ft ${roundTo(inch, 1)} in · ${roundTo(lbs, 1)} lbs`;
      }

      if (!valid) return null;

      const heightM = heightCm / 100;
      const bmi = weightKg / (heightM * heightM);
      const category = classifyBmi(bmi);

      return {
        bmi,
        heightCm,
        weightKg,
        system: state.system,
        displayInput,
        category
      };
    }

    function animateGauge(targetBmi, color) {
      if (state.gaugeAnimId) {
        global.cancelAnimationFrame(state.gaugeAnimId);
      }

      const targetProgress = clamp((targetBmi - 10) / 35, 0.01, 1);
      const startProgress = state.gaugeCurrentProgress;
      const startBmi = state.gaugeCurrentBmi || targetBmi;
      const startTime = global.performance.now();
      const duration = 420;

      el.gaugeProgressArc.style.stroke = color;
      el.gaugeIndicatorDot.setAttribute("stroke", color);

      function step(now) {
        const elapsed = now - startTime;
        const t = clamp(elapsed / duration, 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);

        const curProgress = startProgress + (targetProgress - startProgress) * eased;
        const curBmi = startBmi + (targetBmi - startBmi) * eased;

        state.gaugeCurrentProgress = curProgress;
        state.gaugeCurrentBmi = curBmi;

        const len = ensureArcLength();
        const offset = len * (1 - curProgress);
        el.gaugeProgressArc.style.strokeDashoffset = String(offset);

        const pt = el.gaugeProgressArc.getPointAtLength(len * curProgress);
        el.gaugeIndicatorDot.setAttribute("cx", pt.x.toFixed(2));
        el.gaugeIndicatorDot.setAttribute("cy", pt.y.toFixed(2));
        el.bmiValueDisplay.textContent = curBmi.toFixed(1);

        if (t < 1) {
          state.gaugeAnimId = global.requestAnimationFrame(step);
        } else {
          state.gaugeAnimId = null;
        }
      }

      state.gaugeAnimId = global.requestAnimationFrame(step);
    }

    function updateCategoryHighlight(activeId) {
      const chips = el.bmiCategoriesGrid.querySelectorAll(".category-chip");
      chips.forEach((chip) => {
        chip.classList.toggle("is-active", chip.dataset.category === activeId);
      });
    }

    function updateInsights(result) {
      const heightM = result.heightCm / 100;
      const minKg = 18.5 * heightM * heightM;
      const maxKg = 24.9 * heightM * heightM;
      const prime = result.bmi / 25;

      el.bmiPrimeDisplay.textContent = prime.toFixed(2);

      if (state.system === "metric") {
        el.healthyRangeDisplay.textContent = `${minKg.toFixed(1)} – ${maxKg.toFixed(1)} kg`;
        if (result.weightKg < minKg) {
          el.weightDeltaAdvice.textContent = `+${(minKg - result.weightKg).toFixed(1)} kg to Normal`;
        } else if (result.weightKg > maxKg) {
          el.weightDeltaAdvice.textContent = `-${(result.weightKg - maxKg).toFixed(1)} kg to Normal`;
        } else {
          el.weightDeltaAdvice.textContent = "Within optimal zone";
        }
      } else {
        const minLbs = minKg / KG_PER_LB;
        const maxLbs = maxKg / KG_PER_LB;
        const curLbs = result.weightKg / KG_PER_LB;
        el.healthyRangeDisplay.textContent = `${minLbs.toFixed(1)} – ${maxLbs.toFixed(1)} lbs`;
        if (curLbs < minLbs) {
          el.weightDeltaAdvice.textContent = `+${(minLbs - curLbs).toFixed(1)} lbs to Normal`;
        } else if (curLbs > maxLbs) {
          el.weightDeltaAdvice.textContent = `-${(curLbs - maxLbs).toFixed(1)} lbs to Normal`;
        } else {
          el.weightDeltaAdvice.textContent = "Within optimal zone";
        }
      }
    }

    function calculateAndRender() {
      const result = readAndValidate();
      state.currentResult = result;
      el.saveBmiBtn.disabled = !result;

      if (!result) {
        el.bmiValueDisplay.textContent = "--";
        el.bmiCategoryBadge.textContent = "Invalid Input";
        el.bmiCategoryBadge.removeAttribute("data-cat");
        el.healthyRangeDisplay.textContent = "--";
        el.weightDeltaAdvice.textContent = "Check input range";
        el.bmiPrimeDisplay.textContent = "--";
        updateCategoryHighlight("");
        renderComparison();
        return;
      }

      el.bmiCategoryBadge.textContent = result.category.label;
      el.bmiCategoryBadge.setAttribute("data-cat", result.category.id);
      updateCategoryHighlight(result.category.id);
      updateInsights(result);
      animateGauge(result.bmi, result.category.color);
      renderComparison();
    }

    function switchSystem(nextSystem, convertInputs) {
      if (state.system === nextSystem) return;

      // Convert valid current inputs when switching systems so user keeps measurements
      if (convertInputs && state.currentResult) {
        if (nextSystem === "imperial") {
          const totalIn = state.currentResult.heightCm / CM_PER_INCH;
          const ft = Math.floor(totalIn / 12);
          const inch = roundTo(totalIn - ft * 12, 1);
          const lbs = roundTo(state.currentResult.weightKg / KG_PER_LB, 1);
          el.heightFt.value = clamp(ft, 1, 8);
          el.heightIn.value = inch >= 12 ? 11.5 : inch;
          el.weightLbs.value = lbs;
          el.weightLbsRange.value = clamp(Math.round(lbs), 45, 485);
        } else {
          const cm = roundTo(state.currentResult.heightCm, 1);
          const kg = roundTo(state.currentResult.weightKg, 1);
          el.heightCm.value = cm;
          el.heightCmRange.value = clamp(cm, 50, 250);
          el.weightKg.value = kg;
          el.weightKgRange.value = clamp(kg, 20, 220);
        }
      }

      state.system = nextSystem;
      storage.updatePrefs({ bmiSystem: nextSystem });
      applySystemVisibility();
      calculateAndRender();
    }

    function applySystemVisibility() {
      const isMetric = state.system === "metric";
      el.btnMetric.classList.toggle("is-active", isMetric);
      el.btnMetric.setAttribute("aria-pressed", String(isMetric));
      el.btnImperial.classList.toggle("is-active", !isMetric);
      el.btnImperial.setAttribute("aria-pressed", String(!isMetric));

      el.metricHeightGroup.classList.toggle("is-hidden", !isMetric);
      el.metricWeightGroup.classList.toggle("is-hidden", !isMetric);
      el.imperialHeightGroup.classList.toggle("is-hidden", isMetric);
      el.imperialWeightGroup.classList.toggle("is-hidden", isMetric);
    }

    function syncSliderToNumber(numberEl, sliderEl) {
      const val = parseFloat(numberEl.value);
      if (!Number.isNaN(val)) {
        sliderEl.value = clamp(val, parseFloat(sliderEl.min), parseFloat(sliderEl.max));
      }
    }

    function saveSnapshot(e) {
      e.preventDefault();
      const result = readAndValidate();
      if (!result) {
        app.showToast("Please fix highlighted measurement errors first.", true);
        return;
      }

      const note = el.bmiNote.value.trim();
      const entry = {
        id: "bmi_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        timestamp: new Date().toISOString(),
        bmi: roundTo(result.bmi, 2),
        heightCm: roundTo(result.heightCm, 2),
        weightKg: roundTo(result.weightKg, 2),
        system: result.system,
        displayInput: result.displayInput,
        categoryId: result.category.id,
        categoryLabel: result.category.label,
        note
      };

      state.history.unshift(entry);
      if (state.history.length > MAX_HISTORY) {
        state.history = state.history.slice(0, MAX_HISTORY);
      }

      storage.saveBmiHistory(state.history);
      el.bmiNote.value = "";

      // Default comparison: compare new/latest snapshot vs live or previous
      state.compareA = entry.id;
      if (state.history.length >= 2 && state.compareB !== "live") {
        state.compareB = entry.id;
        state.compareA = state.history[1].id;
      } else {
        state.compareB = "live";
      }

      renderHistory();
      populateCompareSelectors();
      renderComparison();
      app.showToast(`Logged BMI ${entry.bmi.toFixed(1)} (${entry.categoryLabel})`);
    }

    function loadEntryIntoInputs(entry) {
      if (entry.system && entry.system !== state.system) {
        state.system = entry.system;
        storage.updatePrefs({ bmiSystem: entry.system });
        applySystemVisibility();
      }

      if (state.system === "metric") {
        const cm = roundTo(entry.heightCm, 1);
        const kg = roundTo(entry.weightKg, 1);
        el.heightCm.value = cm;
        el.weightKg.value = kg;
        syncSliderToNumber(el.heightCm, el.heightCmRange);
        syncSliderToNumber(el.weightKg, el.weightKgRange);
      } else {
        const totalIn = entry.heightCm / CM_PER_INCH;
        const ft = Math.floor(totalIn / 12);
        const inch = roundTo(totalIn - ft * 12, 1);
        const lbs = roundTo(entry.weightKg / KG_PER_LB, 1);
        el.heightFt.value = ft;
        el.heightIn.value = inch >= 12 ? 11.5 : inch;
        el.weightLbs.value = lbs;
        syncSliderToNumber(el.weightLbs, el.weightLbsRange);
      }

      calculateAndRender();
      app.showToast(`Loaded snapshot (${entry.bmi.toFixed(1)} BMI)`);
    }

    function deleteHistoryEntry(id) {
      state.history = state.history.filter((item) => item.id !== id);
      storage.saveBmiHistory(state.history);
      renderHistory();
      populateCompareSelectors();
      renderComparison();
      app.showToast("Snapshot removed from history.");
    }

    function clearHistory() {
      if (state.history.length === 0) return;
      state.history = [];
      storage.saveBmiHistory([]);
      renderHistory();
      populateCompareSelectors();
      renderComparison();
      app.showToast("BMI history cleared.");
    }

    function renderHistory() {
      el.bmiHistoryBadge.textContent = String(state.history.length);
      el.clearBmiHistoryBtn.disabled = state.history.length === 0;
      el.compareLatestBtn.disabled = state.history.length < 2;

      el.bmiHistoryList.innerHTML = "";
      el.bmiHistoryEmpty.classList.toggle("is-hidden", state.history.length > 0);

      state.history.forEach((entry) => {
        const li = document.createElement("li");
        li.className = "history-item";

        const main = document.createElement("div");
        main.className = "history-item-main";

        const top = document.createElement("div");
        top.className = "history-item-top";

        const dot = document.createElement("span");
        dot.className = `cat-dot dot-${entry.categoryId}`;

        const badge = document.createElement("span");
        badge.className = "history-bmi-badge";
        badge.textContent = `${entry.bmi.toFixed(1)} BMI`;

        const catText = document.createElement("span");
        catText.className = "history-meta";
        catText.textContent = entry.categoryLabel;

        top.append(dot, badge, catText);

        if (entry.note) {
          const tag = document.createElement("span");
          tag.className = "history-tag";
          tag.textContent = entry.note;
          top.appendChild(tag);
        }

        const meta = document.createElement("div");
        meta.className = "history-meta mono-num";
        meta.textContent = entry.displayInput;

        const time = document.createElement("span");
        time.className = "history-time";
        time.textContent = formatDateShort(entry.timestamp);

        main.append(top, meta, time);

        const actions = document.createElement("div");
        actions.className = "history-item-actions";

        const loadBtn = document.createElement("button");
        loadBtn.type = "button";
        loadBtn.className = "icon-btn";
        loadBtn.title = "Load measurements into calculator";
        loadBtn.setAttribute("aria-label", `Load BMI ${entry.bmi.toFixed(1)} snapshot`);
        loadBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 3v5h5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        loadBtn.addEventListener("click", () => loadEntryIntoInputs(entry));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "icon-btn is-delete";
        delBtn.title = "Delete snapshot";
        delBtn.setAttribute("aria-label", `Delete BMI ${entry.bmi.toFixed(1)} snapshot`);
        delBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12" stroke-linecap="round"/></svg>`;
        delBtn.addEventListener("click", () => deleteHistoryEntry(entry.id));

        actions.append(loadBtn, delBtn);
        li.append(main, actions);
        el.bmiHistoryList.appendChild(li);
      });
    }

    function optionLabel(entry) {
      const notePart = entry.note ? ` (${entry.note})` : "";
      return `${entry.bmi.toFixed(1)} BMI${notePart} · ${formatDateShort(entry.timestamp)}`;
    }

    function populateCompareSelectors() {
      const prevA = state.compareA;
      const prevB = state.compareB;

      el.compareSelectA.innerHTML = "";
      el.compareSelectB.innerHTML = "";

      const liveOptB = document.createElement("option");
      liveOptB.value = "live";
      liveOptB.textContent = "Live Current Input";
      el.compareSelectB.appendChild(liveOptB);

      if (state.history.length === 0) {
        const emptyOpt = document.createElement("option");
        emptyOpt.value = "";
        emptyOpt.textContent = "No saved snapshots";
        el.compareSelectA.appendChild(emptyOpt);
        el.compareSelectA.disabled = true;
        el.compareSelectB.disabled = true;
        state.compareA = "";
        state.compareB = "live";
        return;
      }

      el.compareSelectA.disabled = false;
      el.compareSelectB.disabled = false;

      state.history.forEach((entry) => {
        const optA = document.createElement("option");
        optA.value = entry.id;
        optA.textContent = optionLabel(entry);
        el.compareSelectA.appendChild(optA);

        const optB = document.createElement("option");
        optB.value = entry.id;
        optB.textContent = optionLabel(entry);
        el.compareSelectB.appendChild(optB);
      });

      const hasA = state.history.some((x) => x.id === prevA);
      const hasB = prevB === "live" || state.history.some((x) => x.id === prevB);

      state.compareA = hasA ? prevA : state.history[0].id;
      state.compareB = hasB ? prevB : "live";

      el.compareSelectA.value = state.compareA;
      el.compareSelectB.value = state.compareB;
    }

    function resolveTargetB() {
      if (state.compareB === "live") {
        if (!state.currentResult) return null;
        return {
          bmi: state.currentResult.bmi,
          weightKg: state.currentResult.weightKg,
          categoryLabel: state.currentResult.category.label,
          label: "Live Input"
        };
      }
      const found = state.history.find((x) => x.id === state.compareB);
      if (!found) return null;
      return {
        bmi: found.bmi,
        weightKg: found.weightKg,
        categoryLabel: found.categoryLabel,
        label: found.note || formatDateShort(found.timestamp)
      };
    }

    function renderComparison() {
      if (state.history.length === 0) {
        el.compareResultsBody.innerHTML = `
          <div class="empty-state compact-empty">
            <p>Log at least <strong>1 snapshot</strong> to compare your live calculation against a saved baseline, or log <strong>2+</strong> to compare records.</p>
          </div>`;
        return;
      }

      const entryA = state.history.find((x) => x.id === state.compareA);
      const entryB = resolveTargetB();

      if (!entryA || !entryB) {
        el.compareResultsBody.innerHTML = `
          <div class="empty-state compact-empty">
            <p>Enter valid measurements or select two saved snapshots to compare.</p>
          </div>`;
        return;
      }

      const bmiDiff = entryB.bmi - entryA.bmi;
      const pctDiff = entryA.bmi > 0 ? (bmiDiff / entryA.bmi) * 100 : 0;
      const weightDiffKg = entryB.weightKg - entryA.weightKg;
      const weightDiffDisplay = state.system === "metric"
        ? `${weightDiffKg >= 0 ? "+" : ""}${weightDiffKg.toFixed(1)} kg`
        : `${weightDiffKg >= 0 ? "+" : ""}${(weightDiffKg / KG_PER_LB).toFixed(1)} lbs`;

      const bmiSign = bmiDiff > 0 ? "+" : "";
      const pctSign = pctDiff > 0 ? "+" : "";
      const deltaClass = Math.abs(bmiDiff) < 0.05
        ? "delta-neutral"
        : bmiDiff > 0
          ? "delta-positive"
          : "delta-negative";

      el.compareResultsBody.innerHTML = "";

      const grid = document.createElement("div");
      grid.className = "compare-metrics-grid";

      const stats = [
        { label: "BMI Change", val: `${bmiSign}${bmiDiff.toFixed(2)}`, cls: deltaClass },
        { label: "Weight Delta", val: weightDiffDisplay, cls: deltaClass },
        { label: "Relative Shift", val: `${pctSign}${pctDiff.toFixed(1)}%`, cls: deltaClass }
      ];

      stats.forEach((s) => {
        const box = document.createElement("div");
        box.className = "compare-stat";

        const lbl = document.createElement("span");
        lbl.className = "compare-stat-label";
        lbl.textContent = s.label;

        const val = document.createElement("span");
        val.className = `compare-stat-val ${s.cls}`;
        val.textContent = s.val;

        box.append(lbl, val);
        grid.appendChild(box);
      });

      const summary = document.createElement("div");
      summary.className = "compare-summary-bar";

      const shift = document.createElement("div");
      shift.className = "compare-shift";
      shift.textContent = `${entryA.categoryLabel} (${entryA.bmi.toFixed(1)}) → ${entryB.categoryLabel} (${entryB.bmi.toFixed(1)})`;

      const noteEl = document.createElement("span");
      if (Math.abs(bmiDiff) < 0.05) {
        noteEl.textContent = "No measurable BMI change";
      } else {
        noteEl.textContent = bmiDiff < 0 ? "Lower BMI than baseline" : "Higher BMI than baseline";
      }

      summary.append(shift, noteEl);
      el.compareResultsBody.append(grid, summary);
    }

    function resetInputs() {
      if (state.system === "metric") {
        el.heightCm.value = "175";
        el.weightKg.value = "70";
        syncSliderToNumber(el.heightCm, el.heightCmRange);
        syncSliderToNumber(el.weightKg, el.weightKgRange);
      } else {
        el.heightFt.value = "5";
        el.heightIn.value = "9";
        el.weightLbs.value = "154.3";
        syncSliderToNumber(el.weightLbs, el.weightLbsRange);
      }
      el.bmiNote.value = "";
      calculateAndRender();
      app.showToast("Measurements reset to defaults.");
    }

    // Bind Events
    el.btnMetric.addEventListener("click", () => switchSystem("metric", true));
    el.btnImperial.addEventListener("click", () => switchSystem("imperial", true));

    el.heightCm.addEventListener("input", () => {
      syncSliderToNumber(el.heightCm, el.heightCmRange);
      calculateAndRender();
    });
    el.heightCmRange.addEventListener("input", () => {
      el.heightCm.value = el.heightCmRange.value;
      calculateAndRender();
    });

    el.weightKg.addEventListener("input", () => {
      syncSliderToNumber(el.weightKg, el.weightKgRange);
      calculateAndRender();
    });
    el.weightKgRange.addEventListener("input", () => {
      el.weightKg.value = el.weightKgRange.value;
      calculateAndRender();
    });

    el.heightFt.addEventListener("input", calculateAndRender);
    el.heightIn.addEventListener("input", calculateAndRender);

    el.weightLbs.addEventListener("input", () => {
      syncSliderToNumber(el.weightLbs, el.weightLbsRange);
      calculateAndRender();
    });
    el.weightLbsRange.addEventListener("input", () => {
      el.weightLbs.value = el.weightLbsRange.value;
      calculateAndRender();
    });

    el.bmiForm.addEventListener("submit", saveSnapshot);
    el.resetBmiBtn.addEventListener("click", resetInputs);
    el.clearBmiHistoryBtn.addEventListener("click", clearHistory);

    el.compareSelectA.addEventListener("change", () => {
      state.compareA = el.compareSelectA.value;
      renderComparison();
    });
    el.compareSelectB.addEventListener("change", () => {
      state.compareB = el.compareSelectB.value;
      renderComparison();
    });

    el.compareLatestBtn.addEventListener("click", () => {
      if (state.history.length < 2) return;
      // Compare older (index 1) as Baseline A vs newer (index 0) as Target B
      state.compareA = state.history[1].id;
      state.compareB = state.history[0].id;
      el.compareSelectA.value = state.compareA;
      el.compareSelectB.value = state.compareB;
      renderComparison();
      app.showToast("Comparing two most recent snapshots.");
    });

    // Initial render
    applySystemVisibility();
    renderHistory();
    populateCompareSelectors();
    calculateAndRender();

    return {
      refresh: calculateAndRender
    };
  }

  global.initBmiModule = initBmiModule;
})(window);
