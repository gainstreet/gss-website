
'use strict';
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const fine = window.matchMedia('(pointer: fine)');
const hero = document.querySelector('.hero');
const art = document.querySelector('.art');
function drift(event) {
  if (reduce.matches || !fine.matches || event.pointerType !== 'mouse') return;
  const box = hero.getBoundingClientRect();
  art.style.setProperty('--dx', ((event.clientX-box.left)/box.width-.5)*16+'px');
  art.style.setProperty('--dy', ((event.clientY-box.top)/box.height-.5)*16+'px');
}
function resetArt() {
  art.style.removeProperty('--dx');
  art.style.removeProperty('--dy');
}
hero.addEventListener('pointermove', drift);
hero.addEventListener('pointerleave', resetArt);
reduce.addEventListener('change', resetArt);
if ('IntersectionObserver' in window && !reduce.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('seen');
      observer.unobserve(entry.target);
    }
  }, {rootMargin:'0px 0px -10% 0px'});
  document.querySelectorAll('.rise').forEach(el => {
    el.parentElement.classList.add('armed');
    observer.observe(el.parentElement);
  });
}

