// main.js - features: progress bar, smooth scroll, intersection observer, counters, form validation, tracking
(() => {
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  // Progress bar
  const progress = document.getElementById('progress');
  function updateProgress() {
    const h = document.documentElement;
    const pct = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100 || 0;
    progress.style.width = pct + '%';
  }
  document.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // Smooth scroll (respect reduced-motion)
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    });
  });

  // IntersectionObserver: lazy images + counters + reveal
  const lazyImgs = $$('.lazy');
  const counters = $$('.counter');
  try {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        if (el.classList.contains('lazy')) {
          el.src = el.dataset.src;
          el.classList.remove('lazy');
        }
        if (el.classList.contains('counter')) {
          const target = parseInt(el.dataset.target || '0', 10);
          const dur = 1200;
          let start = null;
          const step = ts => {
            if (!start) start = ts;
            const prog = Math.min((ts - start) / dur, 1);
            el.textContent = Math.floor(prog * target);
            if (prog < 1) requestAnimationFrame(step);
            else el.textContent = target;
          };
          requestAnimationFrame(step);
        }
        obs.unobserve(el);
      });
    }, { threshold: 0.25 });
    lazyImgs.forEach(i => io.observe(i));
    counters.forEach(c => io.observe(c));
  } catch (e) {
    lazyImgs.forEach(i => i.src = i.dataset.src);
    counters.forEach(c => c.textContent = c.dataset.target);
  }

  // Form validation & submission (with simple tracking)
  const form = document.getElementById('leadForm');
  const status = document.getElementById('formStatus');
  if (form) {
    const clearErrors = () => $$('.error').forEach(el => el.textContent = '');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors();
      const name = form.name.value.trim();
      const phone = form.phone.value.trim();
      const area = form.area.value.trim();
      let ok = true;
      if (!name) { $('#err-name').textContent = 'الاسم مطلوب'; ok = false; }
      if (!phone || !/^[0-9+\-\s]{6,20}$/.test(phone)) { $('#err-phone').textContent = 'رقم جوال صالح مطلوب'; ok = false; }
      if (!area) { $('#err-area').textContent = 'المنطقة مطلوبة'; ok = false; }
      if (!ok) return;
      const btn = form.querySelector('button[type="submit"]');
      btn.setAttribute('disabled', 'true');
      status.textContent = 'جاري الإرسال...';
      const payload = { name, phone, area, message: form.message.value || '', source: location.href, ts: new Date().toISOString() };
      // local tracking
      try {
        const conv = JSON.parse(localStorage.getItem('conv') || '[]');
        conv.push({ ts: payload.ts, area });
        localStorage.setItem('conv', JSON.stringify(conv));
      } catch (err) {}
      try {
        const res = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (res.ok) {
          status.textContent = 'تم استلام طلبك، سنتواصل خلال 24 ساعة.';
          form.reset();
        } else {
          status.textContent = 'حدث خطأ مؤقت، حاول لاحقاً.';
        }
      } catch (err) {
        status.textContent = 'تعذّر الوصول إلى الخادم.';
      } finally {
        btn.removeAttribute('disabled');
      }
    });
  }

  // Prefetch fonts/server hints
  const preconnect = document.createElement('link');
  preconnect.rel = 'preconnect';
  preconnect.href = 'https://fonts.gstatic.com';
  preconnect.crossOrigin = '';
  document.head.appendChild(preconnect);

})();
