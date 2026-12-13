/**
 * VITALYTICS – Application Controller
 * Coordinates Studio tab switching, animated navigation pill, and toast feedback.
 */
(function (global) {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const storage = global.VitalyticsStorage;
    const prefs = storage.getPrefs();

    const tabButtons = Array.from(document.querySelectorAll(".nav-tab"));
    const navIndicator = document.getElementById("navPillIndicator");
    const panels = {
      bmi: document.getElementById("panel-bmi"),
      converter: document.getElementById("panel-converter")
    };
    const toastContainer = document.getElementById("toastContainer");

    function showToast(message, isError) {
      if (!toastContainer) return;

      while (toastContainer.children.length >= 3) {
        toastContainer.firstElementChild.remove();
      }

      const toast = document.createElement("div");
      toast.className = "toast" + (isError ? " is-error" : "");

      const dot = document.createElement("span");
      dot.className = "toast-dot";

      const text = document.createElement("span");
      text.textContent = message;

      toast.append(dot, text);
      toastContainer.appendChild(toast);

      global.setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(8px)";
        toast.style.transition = "opacity 0.22s ease, transform 0.22s ease";
        global.setTimeout(() => toast.remove(), 240);
      }, 2600);
    }

    function positionNavIndicator(activeTab) {
      if (!navIndicator || !activeTab) return;
      const track = activeTab.parentElement;
      const trackRect = track.getBoundingClientRect();
      const tabRect = activeTab.getBoundingClientRect();
      const offsetLeft = tabRect.left - trackRect.left - 4;
      navIndicator.style.width = `${tabRect.width}px`;
      navIndicator.style.transform = `translateX(${Math.max(0, offsetLeft)}px)`;
    }

    let bmiController = null;

    function setActiveModule(moduleKey, persist) {
      if (!panels[moduleKey]) return;

      tabButtons.forEach((btn) => {
        const isActive = btn.dataset.module === moduleKey;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
        if (isActive) {
          positionNavIndicator(btn);
        }
      });

      Object.keys(panels).forEach((key) => {
        const isTarget = key === moduleKey;
        panels[key].hidden = !isTarget;
        panels[key].classList.toggle("is-active", isTarget);
      });

      if (moduleKey === "bmi" && bmiController && typeof bmiController.refresh === "function") {
        bmiController.refresh();
      }

      if (persist) {
        storage.updatePrefs({ activeModule: moduleKey });
      }
    }

    tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        setActiveModule(btn.dataset.module, true);
      });
    });

    global.addEventListener("resize", () => {
      const active = document.querySelector(".nav-tab.is-active");
      positionNavIndicator(active);
    });

    const appApi = { showToast };

    if (typeof global.initBmiModule === "function") {
      bmiController = global.initBmiModule(appApi);
    }
    if (typeof global.initConverterModule === "function") {
      global.initConverterModule(appApi);
    }

    const startModule = prefs.activeModule === "converter" ? "converter" : "bmi";
    setActiveModule(startModule, false);

    // Ensure indicator positions accurately after fonts/layout settle
    global.requestAnimationFrame(() => {
      const active = document.querySelector(".nav-tab.is-active");
      positionNavIndicator(active);
    });
  });
})(window);
