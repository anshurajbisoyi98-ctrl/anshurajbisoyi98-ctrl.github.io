// Digits swap with no tween: a clock that eases reads as decoration, not data.
export function startClocks() {
  const hm = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const hms = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const els = [...document.querySelectorAll<HTMLElement>('[data-ist]')];
  const tick = () => {
    const now = new Date();
    for (const el of els) el.textContent = (el.dataset.ist === 'hms' ? hms : hm).format(now);
  };
  tick();
  setInterval(tick, 1000);
}
