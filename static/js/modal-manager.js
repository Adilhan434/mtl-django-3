// Modal Manager: centralizes modal open/close state and moves modal overlays
// so they aren't affected by background transforms.

(function () {
  const Module = {};
  let openCount = 0;
  let isModalOpenClassApplied = false;

  function anyVisibleModalPresent() {
    const overlays = document.querySelectorAll('.modal-overlay, .modal');
    for (const o of overlays) {
      const cs = window.getComputedStyle(o);
      const rect = o.getBoundingClientRect();
      if (
        cs.display !== 'none' &&
        cs.visibility !== 'hidden' &&
        rect.width > 0 &&
        rect.height > 0
      ) {
        return true;
      }
    }
    return false;
  }

  function applyModalOpenClass() {
    if (!isModalOpenClassApplied) {
      document.body.classList.add('modal-open');
      document.documentElement.classList.add('modal-open');
      document.body.style.overflow = 'hidden';
      isModalOpenClassApplied = true;
      updateModalOverlayAlignment();
    }
  }

  function removeModalOpenClass() {
    if (isModalOpenClassApplied) {
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
      document.body.style.overflow = '';
      isModalOpenClassApplied = false;
    }
  }

  function ensureModalOpenState() {
    // Only apply modal open if we have at least one open count AND a visible modal
    if (openCount > 0 && anyVisibleModalPresent()) {
      applyModalOpenClass();
    } else {
      // If no known opens or no visible modals, remove classes
      removeModalOpenClass();
    }
  }

  Module.open = function () {
    openCount++;
    // If modal is currently visible, apply open class; otherwise re-check shortly
    if (anyVisibleModalPresent()) {
      applyModalOpenClass();
    } else {
      // Sometimes the modal may be shown right after open() is called (animations/delayed DOM changes)
      setTimeout(ensureModalOpenState, 200);
    }
  };

  Module.close = function () {
    if (openCount <= 0) return;
    openCount--;
    ensureModalOpenState();
  };

  Module.reset = function () {
    openCount = 0;
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
  };

  // Move known modals outside of the page wrapper so they aren't transformed
  function moveModalsToBodyRoot() {
    const modalSelectors = [
      '#vin-modal',
      '#privacy-modal',
      '#terms-modal',
      '#risk-modal',
      '#modalContainer', // fallback in modal-functions
    ];

    modalSelectors.forEach((sel) => {
      const el = document.querySelector(sel);
      if (el && el.parentElement !== document.body) {
        document.body.appendChild(el);
      }
    });

    // Additionally move any element that uses .modal-overlay or .modal-modal class
    document.querySelectorAll('.modal-overlay, .fixed.inset-0').forEach((m) => {
      if (m && m.parentElement !== document.body) {
        document.body.appendChild(m);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    moveModalsToBodyRoot();

    // Expose to window as a stable API
    window.ModalManager = Module;

    // If older inline scripts still use body.classList.add('modal-open') we keep compatibility
    // by watching for that class and keep openCount in sync.
    const observer = new MutationObserver((mutations) => {
      // If modal-open was added outside of our API, sync openCount
      const bodyHasClass = document.body.classList.contains('modal-open');
      if (bodyHasClass && openCount === 0) {
        openCount = 1; // best-effort sync
      }
      if (!bodyHasClass && openCount > 0) {
        openCount = 0;
      }
    });

    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    // Also watch for DOM changes that may reveal or hide modals and re-evaluate state
    const bodyObserver = new MutationObserver(function () {
      ensureModalOpenState();
    });
    bodyObserver.observe(document.body, { childList: true, subtree: true, attributes: true });
    // Re-align overlays on resize
    window.addEventListener('resize', function () {
      updateModalOverlayAlignment();
    });
  });

  function updateModalOverlayAlignment() {
    const overlays = document.querySelectorAll('.modal-overlay, .modal');
    overlays.forEach((o) => {
      const content = o.querySelector('.modal-content') || o.firstElementChild;
      if (!content) {
        o.style.alignItems = 'center';
        return;
      }
      const rect = content.getBoundingClientRect();
      const available = window.innerHeight - 80; // 40px top/bottom margin
      if (rect.height <= available) {
        o.style.alignItems = 'center';
      } else {
        o.style.alignItems = 'flex-start';
      }
    });
  }

  // expose alignment function for other scripts
  Module.updateModalOverlayAlignment = updateModalOverlayAlignment;
})();
