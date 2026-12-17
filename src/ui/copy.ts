import { gsap } from 'gsap';

const EMAIL = 'anshurajbisoyi98@gmail.com';

export function copyEmail() {
  const toast = document.getElementById('toast')!;
  const say = (msg: string) => {
    toast.textContent = msg;
    gsap.killTweensOf(toast);
    gsap.timeline()
      .fromTo(toast, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, ease: 'flight' })
      .to(toast, { opacity: 0, duration: 0.16, ease: 'flight' }, '+=1.6');
  };
  document.querySelectorAll('[data-copy]').forEach((btn) => btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      say('Email copied');
    } catch {
      // Clipboard blocked (permissions, insecure context): select the address so one keystroke copies it.
      const link = document.querySelector('[data-email]');
      if (link) {
        const range = document.createRange();
        range.selectNodeContents(link);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
      }
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { /* unsupported */ }
      say(ok ? 'Email copied' : 'Address selected. Press ⌘C or Ctrl+C to copy');
    }
  }));
}
