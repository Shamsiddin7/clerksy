/* ==========================================================================
   Clerksy Interactive Enhancements
   - Native <dialog closedby="any"> modals with light-dismiss & exit fallbacks
   - Modern :user-invalid ARIA validation sync + polite live announcer
   - Scroll-driven animation IntersectionObserver fallback
   - Responsive mobile drawer, sticky header elevation, plan estimator, e-book
   ========================================================================== */

(() => {
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Sticky Header Elevation & Back-to-Top Control
     ------------------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  const backToTop = document.querySelector('.back-to-top');

  const onScroll = () => {
    const y = window.scrollY;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (backToTop) backToTop.classList.toggle('is-visible', y > 520);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    });
  }

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const menuToggle = document.querySelector('.nav__toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');

  const setDrawerOpen = (open) => {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    mobileDrawer.classList.toggle('is-open', open);
    mobileDrawer.hidden = !open;
  };

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const next = menuToggle.getAttribute('aria-expanded') !== 'true';
      setDrawerOpen(next);
    });

    mobileDrawer.querySelectorAll('a, button').forEach((item) => {
      item.addEventListener('click', () => setDrawerOpen(false));
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 920) setDrawerOpen(false);
    });
  }

  /* ------------------------------------------------------------------------
     3. Native <dialog> Modals: Light-Dismiss & Top-Layer Exit Fallbacks
     ------------------------------------------------------------------------ */
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
  }

  async function closeTopLayer(dialog) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 600)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  const dialogs = document.querySelectorAll('dialog.modal');
  dialogs.forEach((dialog) => {
    // Route Esc / native cancel through animated close helper
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeTopLayer(dialog);
    });

    // Fallback light-dismiss for browsers without <dialog closedby="any">
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isInside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isInside) closeTopLayer(dialog);
      });
    }

    dialog.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => closeTopLayer(dialog));
    });
  });

  // Trigger buttons for any modal dialog
  document.querySelectorAll('[data-open-dialog]').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      const targetId = trigger.getAttribute('data-open-dialog');
      const dialog = document.getElementById(targetId);
      if (!dialog) return;
      // Reset previous success view if reopening
      const form = dialog.querySelector('form');
      const success = dialog.querySelector('.modal__success');
      if (form) form.hidden = false;
      if (success) success.classList.remove('is-visible');
      dialog.showModal();
    });
  });

  /* ------------------------------------------------------------------------
     4. Consistent ARIA Validation Sync + :user-invalid Fallback
     ------------------------------------------------------------------------ */
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);

  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) =>
      n.replaceWith(`${n.getAttribute('aria-label')}: `)
    );
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const flagged = new WeakSet();
  const announced = new WeakSet();
  const dirtyState = new WeakMap();

  const syncAria = (el, announce = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  document.querySelectorAll('input, select, textarea').forEach((el) => {
    el.setAttribute('aria-invalid', 'false');
  });

  if (!supportsUserInvalid) {
    const updateFallback = (input) => {
      const isValid = input.validity.valid;
      input.classList.toggle('user-invalid-fallback', !isValid);
      input.classList.toggle('user-valid-fallback', isValid);
      syncAria(input, !isValid);
    };

    document.addEventListener('blur', (e) => {
      const input = e.target;
      if (!input.checkValidity) return;
      const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      state.hasBlurred = true;
      dirtyState.set(input, state);
      if (state.hasInteracted) updateFallback(input);
    }, true);

    document.addEventListener('input', (e) => {
      const input = e.target;
      if (!input.checkValidity) return;
      const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(input, state);
      if (state.hasBlurred) updateFallback(input);
    });

    document.addEventListener('invalid', (e) => {
      const input = e.target;
      if (!input.checkValidity) return;
      dirtyState.set(input, { hasInteracted: true, hasBlurred: true });
      announced.add(input);
      updateFallback(input);
    }, true);
  } else {
    document.addEventListener('blur', (e) => syncAria(e.target, true), true);
    document.addEventListener('input', (e) => {
      if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
    });
    document.addEventListener('change', (e) => syncAria(e.target, true), true);
    document.addEventListener('invalid', (e) => {
      announced.add(e.target);
      syncAria(e.target);
    }, true);
  }

  document.addEventListener('reset', (e) => {
    setTimeout(() => {
      [...e.target.elements].forEach((el) => {
        dirtyState.delete(el);
        el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
        syncAria(el);
      });
    });
  }, true);

  /* ------------------------------------------------------------------------
     5. Discovery Call Plan Estimator & Form Submissions
     ------------------------------------------------------------------------ */
  const teamSizeSelect = document.getElementById('team-size');
  const planPriceEl = document.getElementById('plan-estimate-price');
  const planPrices = {
    '1-25': '$969 USD / mo',
    '26-100': '$1,490 USD / mo',
    '101-250': '$2,290 USD / mo',
    '250+': 'Custom Enterprise',
  };

  if (teamSizeSelect && planPriceEl) {
    const updatePrice = () => {
      planPriceEl.textContent = planPrices[teamSizeSelect.value] || '$969 USD / mo';
    };
    teamSizeSelect.addEventListener('change', updatePrice);
    updatePrice();
  }

  const discoveryForm = document.getElementById('discovery-form');
  if (discoveryForm) {
    discoveryForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!discoveryForm.reportValidity()) return;
      const name = document.getElementById('call-name').value.trim();
      const email = document.getElementById('call-email').value.trim();
      const size = teamSizeSelect?.value || '1-25';
      const summary = document.getElementById('discovery-success-text');
      if (summary) {
        summary.textContent = `Thanks, ${name}! A Clerksy HR specialist will reach out to ${email} within 24 hours with a tailored plan for ${size} employees.`;
      }
      discoveryForm.hidden = true;
      document.getElementById('discovery-success')?.classList.add('is-visible');
      discoveryForm.reset();
    });
  }

  const ebookForm = document.getElementById('ebook-form');
  if (ebookForm) {
    ebookForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!ebookForm.reportValidity()) return;
      const email = document.getElementById('ebook-email').value.trim();
      const summary = document.getElementById('ebook-success-text');
      if (summary) {
        summary.textContent = `Your copy of "A H(uman)R Experience" is ready and a link has been queued for ${email}.`;
      }
      ebookForm.hidden = true;
      document.getElementById('ebook-success')?.classList.add('is-visible');

      // Generate a lightweight downloadable HR checklist right in the browser
      const guideText = [
        'CLERKSY — A H(uman)R Experience: Quick-Start Checklist',
        '======================================================',
        '',
        '1. Set Clear Employee Expectations',
        '   - Publish an accessible handbook covering onboarding, remote/hybrid norms, and growth tracks.',
        '',
        '2. Stay Compliant Without the Paperwork Headache',
        '   - Run quarterly compliance audits, safety trainings, and encrypted document storage.',
        '',
        '3. Build a People-First Workplace',
        '   - Schedule recurring 1:1 check-ins, conflict mediation channels, and performance reviews.',
        '',
        'Need hands-on HR support? Call 844-332-6440 or book a free discovery call with Clerksy.',
      ].join('\n');

      const blob = new Blob([guideText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Clerksy-Human-HR-Guide.txt';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      ebookForm.reset();
    });
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!loginForm.reportValidity()) return;
      const email = document.getElementById('login-email').value.trim();
      const summary = document.getElementById('login-success-text');
      if (summary) {
        summary.textContent = `Demo preview: workspace authentication for ${email} is simulated in this front-end showcase.`;
      }
      loginForm.hidden = true;
      document.getElementById('login-success')?.classList.add('is-visible');
      loginForm.reset();
    });
  }

  const newsletterForm = document.getElementById('newsletter-form');
  const newsletterStatus = document.getElementById('newsletter-status');
  if (newsletterForm && newsletterStatus) {
    newsletterForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!newsletterForm.reportValidity()) return;
      const emailInput = document.getElementById('newsletter-email');
      const email = emailInput.value.trim();
      newsletterStatus.textContent = `You're subscribed! Clerksy HR updates will be sent to ${email}.`;
      newsletterForm.reset();
    });
  }

  /* ------------------------------------------------------------------------
     6. Scroll-Driven Reveal Fallback (for browsers without CSS view())
     ------------------------------------------------------------------------ */
  const supportsScrollTimeline = CSS.supports(
    '(animation-timeline: view()) and (animation-range: entry)'
  );

  if (!supportsScrollTimeline && !prefersReducedMotion()) {
    const revealEls = document.querySelectorAll('.reveal');
    revealEls.forEach((el) => el.classList.add('reveal-fallback'));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));
  }
})();
