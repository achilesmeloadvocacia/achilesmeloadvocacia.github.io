/* V7: keep the mobile contact available without overlapping the cookie choice. */
(() => {
  'use strict';
  const sticky = document.querySelector('.sticky-cta');
  if (!sticky) return;
  const primary = document.querySelectorAll('[data-cta-position="hero"], [data-cta-position="middle"], .contact [data-cta-position="end"], .contact-box [data-cta-position="end"]');
  // With JS unavailable, the ordinary contact links remain available.
  const media = window.matchMedia('(max-width: 520px)');
  function update() {
    const panel = document.querySelector('.am-analytics-panel');
    const menu = document.querySelector('.mobile-menu.open');
    const top = document.querySelector('.home-nav');
    const safeTop = top ? top.getBoundingClientRect().bottom : 0;
    const inView = [...primary].some(link => {
      const r = link.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= safeTop && r.bottom <= window.innerHeight - 76;
    });
    sticky.hidden = !media.matches || !!menu || !!(panel && !panel.hidden) || inView;
  }
  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(() => { queued = false; update(); });
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  media.addEventListener('change', schedule);
  // Consent and mobile menu both toggle attributes, including after an inter-tab decision.
  const observe = new MutationObserver(schedule);
  const panel = document.querySelector('.am-analytics-panel');
  if (panel) observe.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  const menu = document.querySelector('.mobile-menu');
  if (menu) observe.observe(menu, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('load', schedule, { once: true });
  update();
})();
