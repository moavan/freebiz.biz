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
    utm_content: /^(g\d{3}-(info|promo)-(steps|faq)|pg_\d{1,10}|pg_ad_[a-z][a-z0-9]{0,15})$/
  };
  const attribution = {};
  for (const [key, rule] of Object.entries(rules)) {
    const value = current.searchParams.get(key);
    if (value && rule.test(value)) attribution[key] = value;
  }
  // 광고 식별값이 섞인 링크는 검증한 조합만 기록한다. 잘못된 광고를 일반 글에 더하지 않는다.
  const paid = attribution.utm_medium === 'paid_social';
  const pilot = attribution.utm_campaign === 'moavan_pg_pilot';
  const adKey = attribution.utm_content?.startsWith('pg_ad_');
  if (Object.keys(rules).some(k => current.searchParams.getAll(k).length > 1) ||
      ((paid || pilot || adKey) && !(paid && pilot && adKey && ['facebook','instagram'].includes(attribution.utm_source)))) {
    for (const key of Object.keys(attribution)) if (key.startsWith('utm_')) delete attribution[key];
  }
  if (current.pathname === '/event-202612-wired.html') attribution.goal ||= 'store';
  // 새 블로그 글을 직접 찾은 독자와 다른 채널에서 온 독자를 분리한다.
  const {article, topic} = document.documentElement?.dataset || {};
  if (!current.searchParams.has('utm_source') && !current.searchParams.has('utm_content') &&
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
    for (const [key, value] of Object.entries(attribution)) {
      if (key !== 'goal' && !destination.searchParams.has(key)) destination.searchParams.set(key, value);
    }
    link.href = destination.href;
  }
  // Local previews never send test traffic to the production analytics property.
  if (!['moavan.com', 'www.moavan.com'].includes(current.hostname)) return;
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
  window.gtag('event', 'page_view', {
    send_to: measurementId,
    page_location: page.href,
    page_referrer: referrer,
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
    const method = destination.protocol === 'tel:' ? 'phone'
      : destination.protocol === 'sms:' ? 'sms'
      : destination.hostname === 'pf.kakao.com' && destination.pathname === '/_IxbxgXG/chat' ? 'kakao' : null;
    if (!method) return;
    // No form values, contact text, phone numbers or arbitrary URL queries.
    const placement = link.getAttribute('data-placement');
    const contact = {
      send_to: measurementId,
      contact_method: method,
      contact_placement: ['hero', 'sticky', 'body'].includes(placement) ? placement : 'other',
      sales_goal: attribution.goal || 'other',
      content_key: attribution.utm_content || 'direct',
      page_location: page.href,
      page_referrer: referrer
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
