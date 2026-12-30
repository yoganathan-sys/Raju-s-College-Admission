// Study2Success — Shared Guide Interactions & Verified Calculators
document.addEventListener('DOMContentLoaded', () => {
  // Mobile menu toggle
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.querySelector('.main-nav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // FAQ accordion
  document.querySelectorAll('.faq-question').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(isOpen));
    });
  });

  // Quick-nav active link highlighting on scroll
  const quickLinks = Array.from(document.querySelectorAll('.quick-nav a[href^="#"]'));
  if (quickLinks.length > 0 && 'IntersectionObserver' in window) {
    const sections = quickLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = '#' + entry.target.id;
            quickLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === id));
          }
        });
      },
      { rootMargin: '-25% 0px -65% 0px', threshold: 0 }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  // Paramedical Cutoff Calculator (TN Medical Selection verified 200-mark formula: Bio/2 + Phy/4 + Che/4 or Bot/4 + Zoo/4 + Phy/4 + Che/4)
  const paraForm = document.getElementById('paramedical-calc-form');
  if (paraForm) {
    const streamSel = document.getElementById('para-stream');
    const bioWrap = document.getElementById('para-bio-wrap');
    const botWrap = document.getElementById('para-bot-wrap');
    const zooWrap = document.getElementById('para-zoo-wrap');
    const outScore = document.getElementById('para-cutoff-score');
    const outNote = document.getElementById('para-cutoff-note');

    const updateFields = () => {
      const isSplit = streamSel.value === 'bot-zoo';
      bioWrap.style.display = isSplit ? 'none' : 'block';
      botWrap.style.display = isSplit ? 'block' : 'none';
      zooWrap.style.display = isSplit ? 'block' : 'none';
    };

    const calculate = (e) => {
      if (e) e.preventDefault();
      const phy = Math.min(100, Math.max(0, Number(document.getElementById('para-phy').value) || 0));
      const che = Math.min(100, Math.max(0, Number(document.getElementById('para-che').value) || 0));
      let cutoff = 0;
      if (streamSel.value === 'bio') {
        const bio = Math.min(100, Math.max(0, Number(document.getElementById('para-bio').value) || 0));
        cutoff = bio / 1 + phy / 2 + che / 2;
        outNote.textContent = `Formula: Biology (${bio}) + Physics/2 (${(phy / 2).toFixed(2)}) + Chemistry/2 (${(che / 2).toFixed(2)}) out of 200`;
      } else {
        const bot = Math.min(100, Math.max(0, Number(document.getElementById('para-bot').value) || 0));
        const zoo = Math.min(100, Math.max(0, Number(document.getElementById('para-zoo').value) || 0));
        cutoff = bot / 2 + zoo / 2 + phy / 2 + che / 2;
        outNote.textContent = `Formula: Botany/2 (${(bot / 2).toFixed(2)}) + Zoology/2 (${(zoo / 2).toFixed(2)}) + Physics/2 (${(phy / 2).toFixed(2)}) + Chemistry/2 (${(che / 2).toFixed(2)}) out of 200`;
      }
      outScore.textContent = cutoff.toFixed(2) + ' / 200';
    };

    streamSel.addEventListener('change', () => {
      updateFields();
      calculate();
    });
    paraForm.addEventListener('submit', calculate);
    paraForm.addEventListener('input', calculate);
    updateFields();
  }

  // TNAU Agriculture Cutoff Calculator (Verified 200-mark formula: 4 subjects × 50% each)
  const tnauForm = document.getElementById('tnau-calc-form');
  if (tnauForm) {
    const outScore = document.getElementById('tnau-cutoff-score');
    const outNote = document.getElementById('tnau-cutoff-note');
    const calculate = (e) => {
      if (e) e.preventDefault();
      const s1 = Math.min(100, Math.max(0, Number(document.getElementById('tnau-s1').value) || 0));
      const s2 = Math.min(100, Math.max(0, Number(document.getElementById('tnau-s2').value) || 0));
      const s3 = Math.min(100, Math.max(0, Number(document.getElementById('tnau-s3').value) || 0));
      const s4 = Math.min(100, Math.max(0, Number(document.getElementById('tnau-s4').value) || 0));
      const total = (s1 + s2 + s3 + s4) / 2;
      outScore.textContent = total.toFixed(2) + ' / 200';
      outNote.textContent = `Formula: (S1 + S2 + S3 + S4) ÷ 2 = (${s1} + ${s2} + ${s3} + ${s4}) ÷ 2 out of 200`;
    };
    tnauForm.addEventListener('submit', calculate);
    tnauForm.addEventListener('input', calculate);
  }
});
