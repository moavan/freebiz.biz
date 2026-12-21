(() => {
  'use strict';
  const query = new URLSearchParams(location.search);
  const channels = new Map([['naver','NV'], ['facebook','FB'], ['instagram','IG'],
    ['threads','TH'], ['youtube','YT'], ['homepage','HP']]);
  const channel = channels.get(query.get('utm_source'));
  const key = query.get('utm_content') || '';
  const medium = query.get('utm_medium');
  const unique = ['utm_source', 'utm_content', 'utm_medium', 'utm_campaign']
    .every(name => query.getAll(name).length <= 1);
  const day = /^pg_(\d{4})(\d{2})(\d{2})[1-7]$/.exec(key);
  const date = day && day.slice(1).join('-');
  const organic = [null, 'organic_social', 'owned_content'].includes(medium)
    && date && new Date(date).toJSON()?.startsWith(date);
  const paid = ['FB', 'IG'].includes(channel) && medium === 'paid_social'
    && query.get('utm_campaign') === 'moavan_pg_pilot' && /^pg_ad_[a-z][a-z0-9]{0,15}$/.test(key);
  if (unique && channel && (organic || paid)) {
    const code = document.getElementById('sample-code');
    code.textContent = '안내 코드 ' + channel + '-' + (paid ? 'AD-' + key.slice(6) : key.slice(3));
    code.hidden = false;
  }

  const button = document.getElementById('copy-sample');
  const status = document.getElementById('copy-status');
  const dialog = document.querySelector('.examples .dialog');
  button.hidden = false;
  document.querySelector('.examples fieldset').addEventListener('change', () => { status.textContent = ''; });
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(dialog.innerText.trim());
      status.textContent = '복사했습니다. 카카오톡에 붙여 넣고 상황에 맞게 고쳐 주세요.';
    } catch {
      status.textContent = '복사할 수 없습니다. 위 문장을 직접 선택해 복사해 주세요.';
    }
  });
})();
