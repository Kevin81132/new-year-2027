// Both entry points use the visitor's current local calendar, even after sleep.
(() => {
  const clockPage = location.pathname.endsWith('/countdown.html');
  function checkDate() {
    const clockDue = Date.now() >= new Date(2026, 11, 31, 12, 0, 0).getTime();
    if (clockDue === clockPage) return;
    if (clockDue && window.__NY2027?.state.soundEnabled) {
      try { sessionStorage.setItem('continueSound','1'); } catch {}
    }
    document.documentElement.hidden = true;
    location.replace(clockDue ? 'countdown.html?v=36' : 'index.html?v=36');
  }
  checkDate();
  window.addEventListener('pageshow', checkDate);
  document.addEventListener('visibilitychange', checkDate);
  setInterval(checkDate, 250);
})();
