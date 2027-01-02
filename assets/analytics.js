// Visits and contact-button clicks are separate from confirmed customer inquiries.
(() => {
  'use strict';
  if (window.moavanAnalyticsLoaded) return;
  window.moavanAnalyticsLoaded = true;
  const measurementId = 'G-0SCHQV5RPX';
  const current = new URL(location.href);
  const rules = {
    goal: /^(wireless|partner|store)$/,
    origin_goal: /^(wireless|partner|store)$/,
    utm_source: /^(threads|facebook|instagram|naver|youtube|wordpress|homepage)$/,
    utm_medium: /^(organic_social|owned_content|paid_social)$/,
    utm_campaign: /^(moavan_daily3|MOAVAN_PG_\d{6}|moavan_pg_pilot)$/,
    utm_content: /^(g\d{3}-(info|promo)-(steps|faq)|pg_\d{1,8}|pg_700000000[1-5]|pg_\d{8}[1-7](?:_(?:t(?:0[1-9]|10)|f0[1-8]|[nsr]0[1-3]|l01))?|pg_ad_[a-z][a-z0-9]{0,15})$/
  };
  const testVisit = [...current.searchParams].some(([k, v]) =>
    /^(qa_test|qa|test|preview|internal|debug_mode|traffic_type)$/i.test(k) ||
    (/^utm_/i.test(k) && /(?:^|[_-])(test|internal|debug|qa)(?:$|[_-])/i.test(v)));
  const attribution = {};
  for (const [key, rule] of Object.entries(rules)) {
    const value = current.searchParams.get(key);
    if (value && rule.test(value)) attribution[key] = value;
  }
  // Validate a whole tag set. Dropping just the key can misattribute the session.
  const {utm_source: source, utm_medium: medium, utm_campaign: campaign, utm_content: key} = attribution;
  function validTags() {
    if (Object.keys(rules).some(k => current.searchParams.getAll(k).length > 1 ||
        (current.searchParams.has(k) && !attribution[k]))) return false;
    const paid = medium === 'paid_social', pilot = campaign === 'moavan_pg_pilot', ad = key?.startsWith('pg_ad_');
    if (paid || pilot || ad) return paid && pilot && ad && ['facebook', 'instagram'].includes(source);
    if (key && !source) return false;
    const weekly = /^pg_(\d{4})(\d\d)(\d\d)[1-7](?:_([tfnsrl])\d\d)?$/.exec(key);
    if (!weekly) return !key?.startsWith('g') || !campaign || campaign === 'moavan_daily3';
    // weekly_release.day_key names a Monday, even across the year boundary.
    const [, year, month, day, slot] = weekly;
    const date = [year, month, day].join('-');
    const monday = new Date(date);
    if (monday.getUTCDay() !== 1 || !monday.toJSON().startsWith(date)) return false;
    const channels = {t:'threads', f:'facebook', r:'instagram', s:'youtube', l:'youtube', n:'naver'};
    if (slot && (source !== channels[slot] || !medium || !campaign)) return false;
    const expected = ['naver','homepage','wordpress'].includes(source) ? 'owned_content' : 'organic_social';
    return (!medium || medium === expected) && (!campaign || campaign === 'MOAVAN_PG_' + year + month);
  }
  if (!validTags()) {
    for (const key of Object.keys(attribution)) if (key.startsWith('utm_')) delete attribution[key];
  }
  if (current.pathname === '/event-202612-wired.html') attribution.goal ||= 'store';
  // 새 블로그 글을 직접 찾은 독자와 다른 채널에서 온 독자를 분리한다.
  const {article, topic} = document.documentElement?.dataset || {};
  if (![...current.searchParams.keys()].some(k => /^utm_/i.test(k)) &&
      /^\/blog\/field-\d{8}\.html$/.test(current.pathname) &&
      /^pg_\d{8}[1-7]$/.test(article || '') && rules.goal.test(topic || '')) {
    Object.assign(attribution, {goal:topic, utm_content:article, utm_source:'homepage', utm_medium:'owned_content'});
  }
  // Carry only known campaign fields along the guide -> product-page journey.
  if (attribution.utm_content?.startsWith('pg_') && attribution.goal) {
    attribution.origin_goal ||= attribution.goal;
  }
  if (attribution.origin_goal && !attribution.goal) attribution.goal = attribution.origin_goal;
  if (current.pathname === '/nonbusiness.html') attribution.goal = 'wireless';
  for (const link of document.querySelectorAll('a[href]')) {
    if (link.getAttribute('href').startsWith('#')) continue;
    const destination = new URL(link.href, current);
    if (destination.origin !== current.origin || !['http:', 'https:'].includes(destination.protocol)) continue;
    if (testVisit) destination.searchParams.set('qa_test', '1');
    // Do not combine the entry tags with a link that already sets a campaign.
    if (![...destination.searchParams.keys()].some(k => /^utm_/i.test(k))) {
      for (const [key, value] of Object.entries(attribution)) {
        if (key !== 'goal' && !destination.searchParams.has(key)) destination.searchParams.set(key, value);
      }
    }
    link.href = destination.href;
  }
  // Do not load Google on local previews or tagged QA journeys.
  if (testVisit || !['moavan.com', 'www.moavan.com'].includes(current.hostname)) return;
  const page = new URL(current.origin + current.pathname);
  for (const [key, value] of Object.entries(attribution)) page.searchParams.set(key, value);
  let referrer = '';
  try { referrer = new URL(document.referrer).origin; } catch { /* direct visit */ }
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    send_page_view: false,
    page_location: page.href,
    page_referrer: referrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  const entry = {
    send_to: measurementId,
    page_referrer: referrer,
    entry_source: attribution.utm_source || 'direct',
    entry_medium: attribution.utm_medium || 'unknown',
    entry_campaign: attribution.utm_campaign || 'unknown',
    content_key: attribution.utm_content || 'direct',
    sales_goal: attribution.goal || 'other'
  };
  window.gtag('event', 'page_view', {
    ...entry,
    page_location: page.href,
    page_title: document.title
  });
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  tag.referrerPolicy = 'no-referrer';
  document.head.append(tag);
  let contacted = false;
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const destination = new URL(link.href, current);
    const number = destination.pathname.replace(/-/g, '');
    const method = destination.protocol === 'tel:' && ['15442960','01099792343'].includes(number) ? 'phone'
      : destination.protocol === 'sms:' && number === '01099792343' ? 'sms'
      : destination.origin === 'https://pf.kakao.com' && destination.pathname === '/_IxbxgXG/chat' ? 'kakao' : null;
    if (!method) return;
    // No form values, contact text, phone numbers or arbitrary URL queries.
    const label = link.getAttribute('data-placement');
    const placement = ['hero', 'sticky', 'body'].includes(label) ? label
      : link.closest?.('.mobile-bar, .mobile-contact, .dock') ? 'sticky'
      : link.closest?.('footer') ? 'footer'
      : link.closest?.('#contact, .contact-actions, .contact-box') ? 'contact'
      : link.closest?.('.hero') ? 'hero'
      : link.closest?.('main, article') ? 'body' : 'other';
    // Only the contact event carries these markers, never the page view or actual URL.
    const clickPage = new URL(page.href);
    clickPage.searchParams.set('mv_method', method);
    clickPage.searchParams.set('mv_place', placement);
    const contact = {
      ...entry,
      contact_method: method,
      contact_placement: placement,
      page_location: clickPage.href
    };
    window.gtag('event', 'contact_click', contact);
    // 한 페이지를 열고 전화와 카카오톡을 번갈아 눌러도 최초 행동은 한 번만 센다.
    if (!contacted) {
      contacted = true;
      window.gtag('event', 'contact_once', contact);
    }
    // Only explicitly tagged Kakao CTAs on the two pilot guides.
    const pilotGuide = /^\/guides\/guide-(005|008)\.html$/.test(current.pathname);
    const intent = link.getAttribute('data-contact-intent');
    if (method === 'kakao' && pilotGuide && (intent === 'existing' || intent === 'installation')) {
      window.gtag('event', intent === 'existing' ? 'guide_terminal_help_click' : 'guide_terminal_install_click', {
        send_to: measurementId,
        page_location: page.href,
        page_referrer: referrer
      });
    }
  });
})();
