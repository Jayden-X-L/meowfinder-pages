(function () {
  function privatePage() {
    return /^\/(admin|auth)(\/|$)/.test(window.location.pathname) ||
      /(?:[?#&])(access_token|refresh_token|token|token_hash|code)=/.test(window.location.search + window.location.hash);
  }

  if (privatePage()) return;
  // Enrol a test browser before loading any Google code, including automatic events.
  var flag = new URLSearchParams(location.search).get('mf_test');
  var testMode = flag === '1';
  try {
    if (testMode) localStorage.setItem('mf.test.v1','1');
    else if (flag === '0') localStorage.removeItem('mf.test.v1');
    else testMode = localStorage.getItem('mf.test.v1') === '1';
  } catch (_) {}
  window.mfTest = testMode;
  if (testMode) {
    window['ga-disable-G-1L1R1CTELG'] = true;
    return;
  }
  window.addEventListener('storage', function(e) {
    if (e.key === 'mf.test.v1' && e.newValue === '1') {
      window.mfTest = true;
      window['ga-disable-G-1L1R1CTELG'] = true;
    }
  });

  function safeLocation(value) {
    if (!value) return '';
    try {
      var url = new URL(value, window.location.origin);
      return url.origin + url.pathname;
    } catch (_) {
      return '';
    }
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', 'G-1L1R1CTELG', {
    page_location: safeLocation(window.location.href),
    page_referrer: safeLocation(document.referrer),
    send_page_view: false
  });
  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-1L1R1CTELG';
  document.head.append(script);

  var allowedEvents = ['tip_select', 'begin_checkout', 'purchase', 'tip_cancel', 'tip_payment_error', 'scenario_select', 'search_routine_step', 'search_routine_check', 'cat_found', 'thanks_submit_success', 'sound_feedback', 'feedback_error', 'cat_sound_play', 'cat_sound_play_success', 'volume_change', 'internal_link_click', 'page_ready', 'page_view'];
  var allowedParams = ['tip_option','tip_version','tip_device','tip_source', 'scenario_id', 'step_number', 'item_number', 'checked', 'action', 'has_photo', 'consent_publish', 'played', 'language', 'sound_id', 'sound_name', 'sound_type', 'sound_file', 'value', 'href'];

  function track(eventName, params) {
    if (window.mfTest || privatePage() || allowedEvents.indexOf(eventName) < 0) return;
    var payload = {
      event_category: 'meowfinder',
      page_path: window.location.pathname,
      page_location: safeLocation(window.location.href),
      page_referrer: safeLocation(document.referrer),
      language: document.documentElement.lang
    };
    allowedParams.forEach(function (key) {
      var value = params && params[key];
      if (typeof value === 'boolean' || typeof value === 'number') payload[key] = value;
      else if (typeof value === 'string') payload[key] = value.slice(0, 100);
    });
    if (params && params.currency === 'USD' && Number.isFinite(params.value)) {
      payload.currency = 'USD';
      if (eventName === 'purchase' || eventName === 'begin_checkout') {
        payload.items = [{item_id:'meowfinder_tip',item_name:'MeowFinder tip',price:params.value,quantity:1}];
      }
    }
    if (eventName === 'purchase') {
      if (!payload.items || !/^[0-9a-f-]{36}$/.test(params.transaction_id || '')) return;
      payload.transaction_id = params.transaction_id;
    }
    window.gtag('event', eventName, payload);
    if (eventName === 'cat_found' || eventName === 'tip_select') readSession();
  }
  function readSession() {
    if (navigator.globalPrivacyControl || window.mfTest || window['ga-disable-G-1L1R1CTELG']) return;
    var session = {};
    window.mfTipSession = session;
    window.gtag('get', 'G-1L1R1CTELG', 'client_id', function (id) {
      if (typeof id === 'string' && /^\d{1,16}\.\d{1,16}$/.test(id)) session.client = id;
    });
    window.gtag('get', 'G-1L1R1CTELG', 'session_id', function (id) {
      if (/^[1-9]\d{0,12}$/.test(String(id))) session.session = Number(id);
    });
  }
  window.meowfinderTrack = track;
  if (location.hash === '#mf-cancel' || location.hash === '#mf-return') readSession();

  document.addEventListener('play', function (event) {
    var target = event.target;
    if (target && target.tagName === 'AUDIO' && target.dataset.soundId) {
      track('cat_sound_play', {
        sound_id: target.dataset.soundId,
        sound_name: target.dataset.soundName,
        sound_type: target.dataset.soundType,
        sound_file: target.getAttribute('src'),
        value: target.volume
      });
    }
  }, true);

  document.addEventListener('change', function (event) {
    var target = event.target;
    if (target && target.matches && target.matches('input[type="range"][data-sound-id]')) {
      track('volume_change', { sound_id: target.dataset.soundId, value: Number(target.value) });
    }
  }, true);

  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest && event.target.closest('a');
    if (!link) return;
    try {
      var url = new URL(link.href);
      if (url.origin === window.location.origin && !/^\/(admin|auth)(\/|$)/.test(url.pathname)) {
        track('internal_link_click', { href: url.pathname });
      }
    } catch (_) { /* Ignore links without an HTTP location. */ }
  }, true);

  track('page_view');
  track('page_ready');
}());
