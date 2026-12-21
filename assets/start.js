(() => {
  'use strict';
  const goal = document.documentElement.dataset.goal;
  const story = document.getElementById('field-story');
  const tag = new URL(location.href).searchParams.get('utm_content');
  if (story && /^pg_\d{8}[1-7]$/.test(tag || '')) {
    fetch('/blog/', {credentials:'omit'}).then(response => response.ok ? response.text() : '')
      .then(html => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const dest = doc.querySelector('[data-original="' + tag + '"] h3 a')?.getAttribute('href');
        if (dest && /^\/blog\/field-\d{8}\.html$/.test(dest)) {
          const link = new URL(story.href);
          link.pathname = dest;
          story.href = link.href;
          story.textContent = '이 주제의 실전 안내 ↗';
        }
      }).catch(() => {});
  }
  for (const tab of document.querySelectorAll('a[data-tab]')) {
    // analytics.js에서 허용한 유입 정보만 이어 붙인다.
    if (tab.dataset.tab === goal) tab.setAttribute('aria-current', 'page');
  }
  document.title = document.querySelector('.dock [data-for="' + goal + '"]').textContent + ' | 주식회사 모아밴';

  const choices = document.querySelector('fieldset[data-for="' + goal + '"]');
  const sample = document.getElementById('sample');
  const feedback = document.getElementById('feedback');
  function showExample() {
    sample.textContent = choices.querySelector('input:checked').dataset.example;
    feedback.textContent = '';
  }
  choices.addEventListener('change', showExample);
  window.addEventListener('pageshow', showExample);
  showExample();
  document.getElementById('copy-sample').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(sample.textContent);
      feedback.textContent = '복사했습니다. 카카오톡에 붙여 넣고 내 상황에 맞게 고쳐 주세요.';
    } catch {
      feedback.textContent = '문장을 길게 누르거나 드래그해서 복사해 주세요.';
    }
  });

  // 넓은 화면에서 첫 상담 버튼이 보일 때만 하단의 중복 버튼을 접는다.
  if ('IntersectionObserver' in window) {
    const dock = document.querySelector('.dock');
    new IntersectionObserver(([entry]) => {
      dock.classList.toggle('at-hero', entry.intersectionRatio >= 0.95);
    }, { threshold: 0.95 }).observe(document.querySelector('.hero-actions'));
  }
})();
