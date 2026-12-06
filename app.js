/* FOODSTERS — canteen ordering web app (staff / vendor / admin) */
(function () {
  const cfg = window.FOODSTERS_CONFIG || {};
  const app = document.getElementById('app');
  if (!cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes('YOUR-PROJECT')) {
    app.innerHTML = '<div class="center"><div class="brand">Foodsters</div><p>Setup needed: open <b>config.js</b> and paste your Supabase URL and anon key.</p></div>';
    return;
  }
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

  // ---------- helpers ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rs = (n) => '₹' + (n || 0);
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const nowHM = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' });
  const timeOf = (iso) => new Date(iso).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
  const itemsText = (items) => (items || []).map((i) => i.qty + ' × ' + i.name).join(', ');
  const STATUS = { new: 'Waiting', accepted: 'Accepted', preparing: 'Preparing', ready: 'On the way', delivered: 'Delivered', rejected: 'Rejected', cancelled: 'Cancelled' };
  const VSTATUS = { new: 'New', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready', delivered: 'Delivered' };
  const NEXT = { accepted: ['preparing', 'Start preparing'], preparing: ['ready', 'Mark ready'], ready: ['delivered', 'Delivered'] };
  const REASONS = ['Item finished', 'Too busy right now', 'Canteen closing'];
  let toastT;
  function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800); }
  function fail(e) { console.error(e); toast((e && e.message) || 'Something went wrong'); }

  // ---------- state ----------
  const S = {
    session: null, profile: null, mode: 'staff', tab: null,
    menu: [], spots: [], settings: { upi_id: '' }, orders: [], people: [],
    cart: JSON.parse(localStorage.getItem('fs_cart') || '{}'),
    spot: localStorage.getItem('fs_spot') || '', when: 'now', later: '', pay: 'cash', note: '',
    shotFile: null, shotName: '', busy: false, otpSent: false, loginEmail: '', resendAt: 0,
    rejecting: null, shotUrls: {}, pick: null, sound: false, voice: localStorage.getItem('fs_voice') !== 'off', lang: localStorage.getItem('fs_lang') || 'en'
  };
  const saveCart = () => localStorage.setItem('fs_cart', JSON.stringify(S.cart));
  const isAvail = (m) => m.active && m.available_on === today();
  const menuOpenToday = () => S.menu.some(isAvail);

  // ---------- data ----------
  async function loadCommon() {
    const [m, s, st] = await Promise.all([
      sb.from('menu_items').select('*').order('category').order('sort').order('name'),
      sb.from('spots').select('*').order('sort').order('name'),
      sb.from('settings').select('*').eq('id', 1).maybeSingle()
    ]);
    if (m.error) throw m.error;
    S.menu = m.data || []; S.spots = s.data || []; S.settings = st.data || { upi_id: '' };
    if (!S.spot || !S.spots.some((x) => x.name === S.spot)) S.spot = (S.spots[0] || {}).name || '';
  }
  async function loadOrders() {
    let q = sb.from('orders').select('*');
    if (S.mode === 'staff') q = q.eq('user_id', S.session.user.id).order('created_at', { ascending: false }).limit(20);
    else q = q.eq('order_date', today()).order('token', { ascending: true });
    const { data, error } = await q;
    if (error) throw error;
    S.orders = data || [];
  }
  async function loadPeople() {
    const { data, error } = await sb.from('profiles').select('*').order('role').order('name');
    if (error) throw error; S.people = data || [];
  }
  async function refresh() {
    try { await loadCommon(); await loadOrders(); if (S.mode === 'admin') await loadPeople(); render(); } catch (e) { fail(e); }
    if (S.mode !== 'staff') cleanupScreenshots();
  }
  // Once a day, the canteen/admin phone deletes payment screenshots older than 30 days (keeps storage free)
  async function cleanupScreenshots() {
    try {
      if (localStorage.getItem('fs_cleanup') === today()) return;
      const cut = new Date(Date.now() - 30 * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      const { data, error } = await sb.from('orders').select('id,screenshot_path').lt('order_date', cut).not('screenshot_path', 'is', null).limit(200);
      if (error) throw error;
      if (data.length) {
        const rm = await sb.storage.from('screenshots').remove(data.map((o) => o.screenshot_path));
        if (rm.error) throw rm.error;
        const up = await sb.from('orders').update({ screenshot_path: null }).in('id', data.map((o) => o.id));
        if (up.error) throw up.error;
      }
      localStorage.setItem('fs_cleanup', today());
    } catch (e) { console.warn('Screenshot cleanup skipped', e); }
  }

  let channel;
  function subscribe() {
    if (channel) sb.removeChannel(channel);
    channel = sb.channel('fs-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (p) => {
        if (p.eventType === 'INSERT' && S.mode !== 'staff' && p.new) announce(p.new);
        if (p.eventType === 'UPDATE' && S.mode === 'staff' && p.new && p.old && p.new.status !== p.old.status) toast('Order #' + p.new.token + ': ' + STATUS[p.new.status]);
        loadOrders().then(render).catch(fail);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => loadCommon().then(render).catch(fail))
      .subscribe();
  }

  // ---------- sound + voice alerts (canteen phone) ----------
  let actx, wakeLock, remindT;
  function chime(times) {
    if (!S.sound || !actx) return 0;
    actx.resume && actx.resume();
    const notes = [[988, 0], [740, 0.28], [988, 0.56], [1318, 0.84]];
    let end = 0;
    for (let r = 0; r < (times || 2); r++) {
      notes.forEach(([f, t0]) => {
        const t = actx.currentTime + r * 1.4 + t0, o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        o.start(t); o.stop(t + 0.55); end = Math.max(end, r * 1.4 + t0 + 0.55);
      });
    }
    if (navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]);
    return end * 1000;
  }
  function say(text) {
    if (!S.voice || !text || !window.speechSynthesis) return;
    const hi = S.lang === 'hi', vs = speechSynthesis.getVoices();
    const u = new SpeechSynthesisUtterance(text);
    const v = hi ? vs.find((x) => /^hi/i.test(x.lang)) : (vs.find((x) => /en[-_]IN/i.test(x.lang)) || vs.find((x) => /^en/i.test(x.lang)));
    if (v) u.voice = v;
    u.lang = v ? v.lang : (hi ? 'hi-IN' : 'en-IN'); u.rate = 0.9; u.volume = 1;
    speechSynthesis.speak(u);
  }
  function spokenTime(hm) {
    const [h, m] = hm.split(':').map(Number), h12 = (h % 12) || 12;
    if (S.lang === 'hi') return m ? h12 + ' बजकर ' + m + ' मिनट पर' : h12 + ' बजे';
    return h12 + (m ? ' ' + String(m).padStart(2, '0') : '') + (h < 12 ? ' A M' : ' P M');
  }
  const T = {
    en: {
      order: (o, items, when) => 'New order. Token ' + o.token + ', from ' + o.customer_name + '. ' + items + '. ' + when + ', to ' + o.spot + '.' + (o.note ? ' Note: ' + o.note + '.' : ''),
      now: 'Deliver now', at: (t) => 'Deliver at ' + t,
      one: (t) => 'Reminder. Token ' + t + ' is waiting to be accepted.',
      many: (n) => 'Reminder. ' + n + ' orders are waiting to be accepted.',
      on: 'Sound and voice alerts are on.'
    },
    hi: {
      order: (o, items, when) => 'नया ऑर्डर। टोकन ' + o.token + ', ' + o.customer_name + ' से। ' + items + '। ' + when + ', ' + o.spot + ' में।' + (o.note ? ' नोट: ' + o.note + '।' : ''),
      now: 'अभी पहुँचाना है', at: (t) => t + ' पहुँचाना है',
      one: (t) => 'याद दिलाना। टोकन ' + t + ' स्वीकार होने का इंतज़ार कर रहा है।',
      many: (n) => 'याद दिलाना। ' + n + ' ऑर्डर स्वीकार होने का इंतज़ार कर रहे हैं।',
      on: 'आवाज़ अलर्ट चालू हैं।'
    }
  };
  const tr = () => T[S.lang] || T.en;
  function announce(o) {
    const wait = chime(2);
    const items = (o.items || []).map((i) => i.qty + ' ' + i.name).join(', ');
    const when = o.deliver_at ? tr().at(spokenTime(o.deliver_at)) : tr().now;
    setTimeout(() => say(tr().order(o, items, when)), wait + 200);
  }
  function remindWaiting() {
    const waiting = S.orders.filter((o) => o.status === 'new' && Date.now() - new Date(o.created_at).getTime() > 60000);
    if (!waiting.length || !S.sound) return;
    const wait = chime(1);
    setTimeout(() => say(waiting.length === 1 ? tr().one(waiting[0].token) : tr().many(waiting.length)), wait + 200);
  }
  async function keepAwake() {
    try { if ('wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); } } catch (e) {}
  }
  function startAlerts() {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { toast('Sound is not supported on this phone'); return; }
    S.sound = true; keepAwake();
    if (window.speechSynthesis) {
      speechSynthesis.getVoices();
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); speechSynthesis.resume(); } catch (e) {}
    } else if (S.voice) toast('This browser has no voice. Open Foodsters in Chrome for spoken alerts.');
    clearInterval(remindT); remindT = setInterval(remindWaiting, 60000);
    const wait = chime(1);
    setTimeout(() => say(tr().on), wait + 200);
  }
  const beep = () => chime(2);
  // ---------- image compression ----------
  function compress(file) {
    return new Promise((res, rej) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 1200, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read image'))), 'image/jpeg', 0.7);
      };
      img.onerror = () => rej(new Error('Please choose an image file')); img.src = url;
    });
  }

  // ---------- views ----------
  function header(dark) {
    const p = S.profile;
    const sw = p.role === 'admin'
      ? '<select data-change="mode" aria-label="Switch view" style="width:auto;min-height:38px">' +
        [['staff', 'Order food'], ['vendor', 'Canteen view'], ['admin', 'Admin']].map((m) => '<option value="' + m[0] + '"' + (S.mode === m[0] ? ' selected' : '') + '>' + m[1] + '</option>').join('') + '</select>'
      : '';
    return '<div class="top' + (dark ? ' dark' : '') + '"><div><div class="brand">Foodsters</div><div class="who">' + esc(p.name || p.email || '') + '</div></div>' +
      '<div class="row">' + sw + '<button class="btn ghost" data-act="signout" style="min-height:38px' + (dark ? ';color:#fff;border-color:#57534E;background:transparent' : '') + '">Sign out</button></div></div>';
  }
  function tabbar(tabs) {
    return '<nav class="bar"><div class="in">' + tabs.map((t) => '<button class="tab' + (S.tab === t[0] ? ' on' : '') + '" data-act="tab" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div></nav>';
  }

  function viewLogin() {
    return '<div class="center" style="display:flex;flex-direction:column;gap:14px;text-align:left;max-width:380px;margin:0 auto">' +
      '<div class="brand" style="font-size:36px;text-align:center">Foodsters</div>' +
      '<div class="muted" style="text-align:center">Order from the school canteen</div>' +
      (S.otpSent
        ? '<div class="field"><label for="otp">Enter the code we emailed to ' + esc(S.loginEmail) + '</label><input id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code"></div>' +
          '<div class="small muted">Not in your inbox? Check Spam or Promotions.</div>' +
          '<button class="btn primary big" data-act="verify"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Checking…' : 'Sign in') + '</button>' +
          '<div class="row"><button class="btn ghost" data-act="relogin">Change email</button><button class="btn ghost" data-act="resend"' + (S.resendAt > Date.now() ? ' disabled' : '') + '>Resend code</button></div>'
        : '<div class="field"><label for="em">Your email</label><input id="em" type="email" autocomplete="email" placeholder="name@school.com"></div>' +
          '<button class="btn primary big" data-act="login"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Sending…' : 'Email me a code') + '</button>') +
      '</div>';
  }
  function viewName() {
    return '<div class="center" style="display:flex;flex-direction:column;gap:14px;text-align:left;max-width:380px;margin:0 auto">' +
      '<div class="brand" style="font-size:32px">Welcome!</div><div class="muted">What name should the canteen see on your orders?</div>' +
      '<div class="field"><label for="nm">Your name</label><input id="nm" type="text" maxlength="40" placeholder="e.g. Priya Sharma"></div>' +
      '<button class="btn primary big" data-act="savename">Continue</button></div>';
  }

  // ----- staff -----
  function cartLines() {
    return S.menu.filter((m) => S.cart[m.id] > 0 && isAvail(m)).map((m) => ({ m, qty: S.cart[m.id], sum: m.price * S.cart[m.id] }));
  }
  function staffMenu() {
    if (!S.menu.length) return '<div class="center muted">The menu hasn\'t been added yet.</div>';
    if (!menuOpenToday()) return '<div class="center"><div class="bold" style="font-size:17px">Today\'s menu isn\'t ready yet</div><div class="muted" style="margin-top:6px">The canteen will open it soon. This page updates by itself.</div></div>';
    let html = '', cat = null;
    S.menu.filter(isAvail).forEach((m) => {
      if (m.category !== cat) { cat = m.category; html += '<h3>' + esc(cat) + '</h3>'; }
      const q = S.cart[m.id] || 0;
      html += '<div class="card"><div class="row"><div><div class="bold">' + esc(m.name) + '</div><div class="small muted">' + rs(m.price) + '</div></div>' +
        (q === 0 ? '<button class="btn" data-act="add" data-id="' + m.id + '">Add</button>'
          : '<div class="stepper"><button data-act="sub" data-id="' + m.id + '" aria-label="Remove one">−</button><b style="min-width:18px;text-align:center">' + q + '</b><button data-act="add" data-id="' + m.id + '" aria-label="Add one">+</button></div>') +
        '</div></div>';
    });
    const lines = cartLines(), n = lines.reduce((a, l) => a + l.qty, 0), tot = lines.reduce((a, l) => a + l.sum, 0);
    if (n) html += '<div class="float"><button class="btn primary big" data-act="tab" data-v="cart"><span>' + n + ' item' + (n > 1 ? 's' : '') + ' · ' + rs(tot) + '</span><span>View cart</span></button></div>';
    return html;
  }
  function laterTimes() {
    const out = [], cur = nowHM();
    for (let h = 7; h <= 18; h++) for (const mm of ['00', '30']) { const t = String(h).padStart(2, '0') + ':' + mm; if (t > cur) out.push(t); }
    return out;
  }
  function staffCart() {
    const lines = cartLines(), tot = lines.reduce((a, l) => a + l.sum, 0);
    if (!lines.length) return '<div class="center muted">Your cart is empty.</div><button class="btn" data-act="tab" data-v="menu">Back to menu</button>';
    const times = laterTimes(); if (S.when === 'later' && !times.includes(S.later)) S.later = times[0] || '';
    return '<button class="btn ghost" data-act="tab" data-v="menu" style="align-self:flex-start">Back to menu</button>' +
      '<div class="card"><h2>Your order</h2>' + lines.map((l) => '<div class="row"><span>' + l.qty + ' × ' + esc(l.m.name) + '</span><b>' + rs(l.sum) + '</b></div>').join('') +
      '<div class="row bold" style="border-top:1px dashed #D6D3D1;padding-top:8px"><span>Total</span><span>' + rs(tot) + '</span></div></div>' +
      '<div class="field"><label for="spot">Deliver to</label><select id="spot" data-change="spot">' +
      S.spots.map((s) => '<option' + (s.name === S.spot ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></div>' +
      '<div class="field"><span class="label">When</span><div class="pills"><button class="btn' + (S.when === 'now' ? ' on' : '') + '" data-act="when" data-v="now">Now</button>' +
      '<button class="btn' + (S.when === 'later' ? ' on' : '') + '" data-act="when" data-v="later"' + (times.length ? '' : ' disabled') + '>Schedule</button></div>' +
      (S.when === 'later' ? '<select aria-label="Delivery time" data-change="later">' + times.map((t) => '<option' + (t === S.later ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' : '') + '</div>' +
      '<div class="field"><span class="label">Payment</span><div class="pills"><button class="btn' + (S.pay === 'cash' ? ' on' : '') + '" data-act="pay" data-v="cash">Cash on delivery</button>' +
      '<button class="btn' + (S.pay === 'upi' ? ' on' : '') + '" data-act="pay" data-v="upi">UPI</button></div>' +
      (S.pay === 'upi' ? '<div class="card" style="border:1px solid var(--line)"><div class="small">Pay <b>' + rs(tot) + '</b> to the canteen UPI ID below from any UPI app, then upload the screenshot.</div>' +
        '<div class="row"><b style="word-break:break-all">' + esc(S.settings.upi_id || 'UPI ID not set yet') + '</b>' + (S.settings.upi_id ? '<button class="btn ghost" data-act="copyupi">Copy</button>' : '') + '</div>' +
        '<label class="btn" for="shot" style="display:flex;align-items:center;justify-content:center;border-style:dashed">' + (S.shotName ? 'Screenshot added — tap to change' : 'Upload payment screenshot') + '</label>' +
        '<input id="shot" type="file" accept="image/*" data-change="shot" style="display:none"></div>' : '') + '</div>' +
      '<div class="field"><label for="note">Note for canteen (optional)</label><textarea id="note" rows="2" maxlength="200" data-input="note" placeholder="e.g. less sugar, no onion">' + esc(S.note) + '</textarea></div>' +
      '<button class="btn primary big" data-act="place"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Placing order…' : 'Place order · ' + rs(tot)) + '</button>';
  }
  function staffOrders() {
    if (!S.orders.length) return '<div class="center muted">No orders yet.</div>';
    const order = ['new', 'accepted', 'preparing', 'ready', 'delivered'];
    return S.orders.map((o) => {
      const i = order.indexOf(o.status);
      return '<div class="card"><div class="row"><span class="token">#' + o.token + '</span><span class="chip c-' + o.status + '">' + STATUS[o.status] + '</span></div>' +
        '<div>' + esc(itemsText(o.items)) + '</div>' +
        '<div class="small muted">' + (o.order_date === today() ? 'Today' : esc(o.order_date)) + ' ' + timeOf(o.created_at) + ' · ' + esc(o.spot) + ' · ' + (o.deliver_at ? 'at ' + esc(o.deliver_at) + ' · ' : '') + (o.pay === 'upi' ? 'UPI' : 'Cash') + ' ' + rs(o.total) + '</div>' +
        (i >= 0 ? '<div class="steps">' + order.map((_, k) => '<span class="' + (k <= i ? 'on' : '') + '"></span>').join('') + '</div>' : '') +
        (o.status === 'rejected' ? '<div class="note">Reason: ' + esc(o.reject_reason || '—') + '</div>' : '') +
        '<div class="row wrap">' + (o.status === 'new' ? '<button class="btn bad" data-act="cancel" data-id="' + o.id + '">Cancel order</button>' : '') +
        '<button class="btn" data-act="reorder" data-id="' + o.id + '">Reorder</button></div></div>';
    }).join('');
  }

  // ----- vendor -----
  function vendorQueue() {
    const open = S.orders.filter((o) => ['new', 'accepted', 'preparing', 'ready'].includes(o.status));
    let html = (menuOpenToday() ? '' : '<div class="card new-order"><div class="bold">Today\'s menu isn\'t open yet</div><div class="small muted">Staff can\'t order until you set it.</div><button class="btn primary" data-act="tab" data-v="vmenu">Set today\'s menu</button></div>') + '<div class="row"><span class="small muted">Live orders, oldest first</span>' +
      (S.sound ? '<span class="chip c-ready">Alerts on</span>' : '<button class="btn primary" data-act="sound">Turn on alerts</button>') + '</div>' +
      '<div class="row wrap" style="justify-content:flex-start"><button class="btn ghost" data-act="voice">' + (S.voice ? 'Voice: on' : 'Voice: off') + '</button><button class="btn ghost" data-act="lang">' + (S.lang === 'hi' ? 'भाषा: हिंदी' : 'Language: English') + '</button><button class="btn ghost" data-act="testalert">Test alert</button></div>';
    if (!open.length) return html + '<div class="center muted">No open orders. New ones appear here automatically.</div>';
    return html + open.map((o) => {
      const rej = S.rejecting === o.id;
      return '<div class="card' + (o.status === 'new' ? ' new-order' : '') + '">' +
        '<div class="row"><div><span class="token">#' + o.token + '</span> <b>' + esc(o.customer_name) + '</b></div><span class="chip c-' + o.status + '">' + VSTATUS[o.status] + '</span></div>' +
        '<div class="bold" style="font-weight:500">' + esc(itemsText(o.items)) + '</div>' +
        (o.note ? '<div class="note">Note: ' + esc(o.note) + '</div>' : '') +
        '<div class="small muted row wrap" style="justify-content:flex-start;gap:4px 12px"><span>Ordered ' + timeOf(o.created_at) + '</span><b style="color:var(--ink)">' + (o.deliver_at ? 'Deliver at ' + esc(o.deliver_at) : 'Deliver now') + '</b><span>' + esc(o.spot) + '</span><span>' + (o.pay === 'upi' ? (o.paid ? 'UPI paid' : 'UPI — check screenshot') : 'Cash') + ' ' + rs(o.total) + '</span></div>' +
        (o.pay === 'upi' ? '<div class="pills"><button class="btn ghost" data-act="viewshot" data-id="' + o.id + '">' + (S.shotUrls[o.id] ? 'Hide screenshot' : 'View screenshot') + '</button>' +
          '<button class="btn ' + (o.paid ? 'ok' : '') + '" style="' + (o.paid ? '' : 'border-color:var(--ok);color:var(--ok)') + '" data-act="paid" data-id="' + o.id + '">' + (o.paid ? 'Paid' : 'Mark paid') + '</button></div>' +
          (S.shotUrls[o.id] ? '<img class="shot" alt="Payment screenshot from ' + esc(o.customer_name) + '" src="' + esc(S.shotUrls[o.id]) + '">' : '') : '') +
        (o.status === 'new' && !rej ? '<div class="pills"><button class="btn bad" data-act="reject" data-id="' + o.id + '">Reject</button><button class="btn ok" style="flex:2" data-act="accept" data-id="' + o.id + '">Accept</button></div>' : '') +
        (rej ? '<div class="small bold">Why? Staff will see this reason.</div><div class="pills">' + REASONS.map((r, k) => '<button class="btn ghost" data-act="rejectwhy" data-id="' + o.id + '" data-v="' + k + '">' + r + '</button>').join('') + '<button class="btn ghost" data-act="rejectno">Back</button></div>' : '') +
        (NEXT[o.status] ? '<button class="btn primary" data-act="next" data-id="' + o.id + '">' + NEXT[o.status][1] + '</button>' : '') +
        '</div>';
    }).join('');
  }
  function vendorKitchen() {
    const t = {};
    S.orders.filter((o) => o.status === 'accepted' || o.status === 'preparing').forEach((o) => o.items.forEach((i) => { t[i.name] = (t[i.name] || 0) + i.qty; }));
    const rows = Object.keys(t).sort((a, b) => t[b] - t[a]);
    if (!rows.length) return '<div class="center muted">Nothing to prepare right now.</div>';
    return '<div class="card"><div class="small muted">Everything to make for accepted orders</div>' +
      rows.map((n) => '<div class="row" style="border-bottom:1px solid var(--soft);padding-bottom:8px"><span style="font-size:17px">' + esc(n) + '</span><span class="stat" style="color:var(--brand);font-size:26px">' + t[n] + '</span></div>').join('') + '</div>';
  }
  function vendorDelivery() {
    const g = {};
    S.orders.filter((o) => o.status === 'ready').forEach((o) => { (g[o.spot] = g[o.spot] || []).push(o); });
    const spots = Object.keys(g);
    if (!spots.length) return '<div class="center muted">Nothing ready to deliver yet.</div>';
    return spots.map((sp) => '<div class="card"><div class="row"><h2 style="margin:0">' + esc(sp) + '</h2><span class="small muted">' + g[sp].length + ' order' + (g[sp].length > 1 ? 's' : '') + '</span></div>' +
      g[sp].map((o) => '<div class="row small"><span>#' + o.token + ' ' + esc(o.customer_name) + ' — ' + esc(itemsText(o.items)) + '</span><b style="white-space:nowrap">' + (o.pay === 'upi' ? (o.paid ? 'UPI paid ' : 'UPI unconfirmed ') : 'Collect ') + rs(o.total) + '</b></div>').join('') +
      '<button class="btn ok" data-act="deliverall" data-v="' + esc(sp) + '">Mark all delivered</button></div>').join('');
  }
  function lastDayIds() {
    const past = S.menu.filter((m) => m.active && m.available_on && m.available_on < today()).map((m) => m.available_on).sort();
    const last = past[past.length - 1];
    return last ? S.menu.filter((m) => m.active && m.available_on === last).map((m) => m.id) : [];
  }
  function vendorMenu() {
    const items = S.menu.filter((m) => m.active);
    if (!items.length) return '<div class="center muted">No menu items yet. The admin adds them.</div>';
    const open = menuOpenToday();
    if (!S.pick) S.pick = new Set(open ? items.filter(isAvail).map((m) => m.id) : lastDayIds());
    const n = S.pick.size;
    let html = open
      ? '<div class="note" style="background:#DCFCE7;color:#166534">Today\'s menu is open. Untick anything that runs out, then tap Update.</div>'
      : '<div class="card new-order"><div class="bold" style="font-size:17px">Good morning! Set today\'s menu</div><div class="small muted">Staff can\'t order until you open it. Tick what you\'re making today.</div></div>';
    html += '<div class="row wrap" style="justify-content:flex-start"><button class="btn ghost" data-act="picklast">Same as last time</button><button class="btn ghost" data-act="pickall">Select all</button><button class="btn ghost" data-act="picknone">Clear</button></div>';
    let cat = null; html += '<div class="card">';
    items.forEach((m) => {
      if (m.category !== cat) { cat = m.category; html += '<div class="small muted bold" style="margin-top:6px">' + esc(cat) + '</div>'; }
      const on = S.pick.has(m.id);
      html += '<label class="row" style="border-bottom:1px solid var(--soft);padding:6px 0;cursor:pointer"><span><span style="font-weight:500">' + esc(m.name) + '</span> <span class="small muted">' + rs(m.price) + '</span></span>' +
        '<input type="checkbox" data-change="pick" data-id="' + m.id + '"' + (on ? ' checked' : '') + ' style="width:24px;height:24px;min-height:0"></label>';
    });
    html += '</div><div class="float"><button class="btn ok big" data-act="savemenu"><span>' + (open ? 'Update today\'s menu' : 'Open today\'s menu') + '</span><span>' + n + ' item' + (n === 1 ? '' : 's') + '</span></button></div>';
    return html;
  }
  function vendorToday() {
    const done = S.orders.filter((o) => o.status === 'delivered');
    const sum = (l) => l.reduce((a, o) => a + o.total, 0);
    const sold = {}; done.forEach((o) => o.items.forEach((i) => { sold[i.name] = (sold[i.name] || 0) + i.qty; }));
    const top = Object.keys(sold).sort((a, b) => sold[b] - sold[a]).slice(0, 8);
    const rej = S.orders.filter((o) => o.status === 'rejected' || o.status === 'cancelled').length;
    const unpaid = done.filter((o) => o.pay === 'upi' && !o.paid).length;
    return '<div class="grid2">' +
      [['Orders delivered', done.length], ['Total sales', rs(sum(done))], ['Cash', rs(sum(done.filter((o) => o.pay === 'cash')))], ['UPI', rs(sum(done.filter((o) => o.pay === 'upi')))]]
        .map((s) => '<div class="card"><div class="small muted">' + s[0] + '</div><div class="stat">' + s[1] + '</div></div>').join('') + '</div>' +
      (unpaid ? '<div class="note">' + unpaid + ' delivered UPI order' + (unpaid > 1 ? 's are' : ' is') + ' not marked paid yet.</div>' : '') +
      '<div class="card"><div class="bold">Best sellers today</div>' + (top.length ? top.map((n) => '<div class="row small"><span>' + esc(n) + '</span><b>' + sold[n] + ' sold</b></div>').join('') : '<div class="small muted">No deliveries yet.</div>') + '</div>' +
      '<div class="small muted">Rejected or cancelled today: ' + rej + '</div>';
  }

  // ----- admin -----
  function adminItems() {
    return '<div class="card"><h2 style="margin:0">Upload menu from Excel</h2><div class="small muted">Columns: <b>Item</b>, <b>Price</b>, <b>Category</b>. An optional sheet named <b>Spots</b> with a <b>Spot</b> column adds delivery spots. Existing items are updated by name; new ones are added.</div>' +
      '<div class="row wrap"><a class="btn ghost" href="menu-template.xlsx" download style="display:flex;align-items:center;text-decoration:none">Download template</a>' +
      '<label class="btn primary" for="xl" style="display:flex;align-items:center">Upload Excel file</label><input id="xl" type="file" accept=".xlsx,.xls,.csv" data-change="excel" style="display:none"></div></div>' +
      '<div class="card"><h2 style="margin:0">Add one item</h2><div class="grid2"><input id="ni" type="text" placeholder="Item name" aria-label="Item name"><input id="np" type="number" min="0" placeholder="Price ₹" aria-label="Price"></div>' +
      '<input id="nc" type="text" placeholder="Category, e.g. Snacks" aria-label="Category"><button class="btn primary" data-act="additem">Add item</button></div>' +
      '<h3>All items (' + S.menu.length + ')</h3>' +
      S.menu.map((m) => '<div class="card" style="' + (m.active ? '' : 'opacity:.6') + '"><div class="grid2"><input type="text" value="' + esc(m.name) + '" data-item="' + m.id + '" data-k="name" aria-label="Name"><input type="number" min="0" value="' + m.price + '" data-item="' + m.id + '" data-k="price" aria-label="Price"></div>' +
        '<input type="text" value="' + esc(m.category) + '" data-item="' + m.id + '" data-k="category" aria-label="Category">' +
        '<div class="row wrap"><button class="btn" data-act="saveitem" data-id="' + m.id + '">Save</button><button class="btn ghost" data-act="toggleitem" data-id="' + m.id + '">' + (m.active ? 'Hide from menu' : 'Show on menu') + '</button><button class="btn bad" data-act="delitem" data-id="' + m.id + '">Delete</button></div></div>').join('');
  }
  function adminSpots() {
    return '<div class="card"><h2 style="margin:0">Delivery spots</h2><div class="row"><input id="ns" type="text" placeholder="e.g. Staff Room" aria-label="New spot"><button class="btn primary" data-act="addspot">Add</button></div>' +
      S.spots.map((s) => '<div class="row" style="border-bottom:1px solid var(--soft);padding-bottom:6px"><span>' + esc(s.name) + '</span><button class="btn bad" data-act="delspot" data-id="' + s.id + '">Remove</button></div>').join('') + '</div>';
  }
  function adminSettings() {
    return '<div class="card"><h2 style="margin:0">Canteen settings</h2><div class="field"><label for="upi">Canteen UPI ID</label><input id="upi" type="text" value="' + esc(S.settings.upi_id) + '" placeholder="e.g. canteen@okaxis"></div>' +
      '<button class="btn primary" data-act="savesettings">Save</button></div>' +
      '<div class="card"><h2 style="margin:0">Download orders as Excel</h2><div class="small muted">Keep a monthly copy in your Drive as a backup. Payment screenshots are deleted automatically after 30 days; order records stay.</div>' +
      '<div class="field"><label for="xm">Month</label><input id="xm" type="month" value="' + today().slice(0, 7) + '"></div>' +
      '<button class="btn primary" data-act="exportxl">Download Excel</button></div>';
  }
  function adminPeople() {
    return '<div class="small muted">Everyone who has signed in. Set the canteen person to <b>vendor</b>.</div>' +
      S.people.map((p) => '<div class="card"><div class="row"><div><div class="bold">' + esc(p.name || '(no name yet)') + '</div><div class="small muted" style="word-break:break-all">' + esc(p.email) + '</div></div>' +
        '<select style="width:auto" data-change="role" data-id="' + p.id + '"' + (p.id === S.profile.id ? ' disabled' : '') + '>' + ['staff', 'vendor', 'admin'].map((r) => '<option' + (p.role === r ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></div></div>').join('');
  }

  // ---------- render ----------
  const TABS = {
    staff: [['menu', 'Menu'], ['orders', 'My orders']],
    vendor: [['queue', 'Orders'], ['kitchen', 'Kitchen'], ['delivery', 'Delivery'], ['vmenu', 'Today\'s menu'], ['today', 'Today']],
    admin: [['items', 'Items'], ['spots', 'Spots'], ['settings', 'Settings'], ['people', 'People']]
  };
  function render() {
    if (!S.session) { app.innerHTML = viewLogin(); return; }
    if (!S.profile) { app.innerHTML = '<div class="center muted">Loading…</div>'; return; }
    if (!S.profile.name) { app.innerHTML = viewName(); return; }
    const tabs = TABS[S.mode];
    if (!S.tab || (!tabs.some((t) => t[0] === S.tab) && S.tab !== 'cart')) S.tab = tabs[0][0];
    const V = { menu: staffMenu, cart: staffCart, orders: staffOrders, queue: vendorQueue, kitchen: vendorKitchen, delivery: vendorDelivery, vmenu: vendorMenu, today: vendorToday, items: adminItems, spots: adminSpots, settings: adminSettings, people: adminPeople };
    const y = window.scrollY;
    app.innerHTML = header(S.mode === 'vendor') + '<main class="main">' + V[S.tab]() + '</main>' + (S.tab === 'cart' ? '' : tabbar(tabs));
    window.scrollTo(0, y);
  }

  // ---------- actions ----------
  const byId = (arr, id) => arr.find((x) => String(x.id) === String(id));
  async function setOrder(id, patch) {
    const { error } = await sb.from('orders').update(Object.assign({ updated_at: new Date().toISOString() }, patch)).eq('id', id);
    if (error) throw error; await loadOrders(); render();
  }
  const A = {
    async login(d, again) {
      const em = again ? S.loginEmail : (document.getElementById('em').value || '').trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(em)) return toast('Please enter a valid email');
      S.busy = true; render();
      const { error } = await sb.auth.signInWithOtp({ email: em });
      S.busy = false;
      if (error) { render(); return fail(error); }
      S.otpSent = true; S.loginEmail = em; S.resendAt = Date.now() + 60000;
      setTimeout(render, 60500); render();
      if (again) toast('New code sent');
      const o = document.getElementById('otp'); if (o) o.focus();
    },
    resend() { if (S.resendAt > Date.now()) return toast('Please wait a minute before resending'); return A.login(null, true); },
    async verify() {
      const code = (document.getElementById('otp').value || '').replace(/\D/g, '');
      if (code.length < 6) return toast('Enter the code from your email');
      S.busy = true; render();
      const { error } = await sb.auth.verifyOtp({ email: S.loginEmail, token: code, type: 'email' });
      S.busy = false;
      if (error) { render(); return fail(new Error('Wrong or expired code. Try again or resend.')); }
      S.otpSent = false;
    },
    relogin() { S.otpSent = false; S.busy = false; render(); },
    async signout() { await sb.auth.signOut(); },
    async savename() {
      const n = (document.getElementById('nm').value || '').trim();
      if (n.length < 2) return toast('Please enter your name');
      const { error } = await sb.from('profiles').update({ name: n }).eq('id', S.profile.id);
      if (error) return fail(error);
      S.profile.name = n; render();
    },
    tab(d) { S.tab = d.v; if (d.v === 'vmenu') S.pick = null; window.scrollTo(0, 0); render(); },
    add(d) { S.cart[d.id] = (S.cart[d.id] || 0) + 1; saveCart(); render(); },
    sub(d) { S.cart[d.id] = Math.max(0, (S.cart[d.id] || 0) - 1); if (!S.cart[d.id]) delete S.cart[d.id]; saveCart(); render(); },
    when(d) { S.when = d.v; render(); },
    pay(d) { S.pay = d.v; render(); },
    copyupi() { navigator.clipboard && navigator.clipboard.writeText(S.settings.upi_id).then(() => toast('UPI ID copied')); },
    async place() {
      const lines = cartLines(); if (!lines.length) return;
      if (!S.spot) return toast('Please choose where to deliver');
      if (S.pay === 'upi' && !S.shotFile) return toast('Please upload the payment screenshot');
      S.busy = true; render();
      try {
        let path = null;
        if (S.pay === 'upi') {
          const blob = await compress(S.shotFile);
          path = S.session.user.id + '/' + Date.now() + '.jpg';
          const up = await sb.storage.from('screenshots').upload(path, blob, { contentType: 'image/jpeg' });
          if (up.error) throw up.error;
        }
        const { data, error } = await sb.rpc('place_order', {
          p_items: lines.map((l) => ({ id: l.m.id, qty: l.qty })), p_spot: S.spot,
          p_deliver_at: S.when === 'later' ? S.later : '', p_note: S.note, p_pay: S.pay, p_screenshot: path || ''
        });
        if (error) throw error;
        S.cart = {}; saveCart(); S.note = ''; S.shotFile = null; S.shotName = ''; S.when = 'now';
        toast('Order placed! Your token is #' + data.token);
        S.tab = 'orders'; await loadOrders();
      } catch (e) { fail(e); }
      S.busy = false; render();
    },
    async cancel(d) { if (!confirmSafe('Cancel this order?')) return; const { error } = await sb.rpc('cancel_order', { p_id: Number(d.id) }); if (error) return fail(error); await loadOrders(); render(); },
    reorder(d) {
      const o = byId(S.orders, d.id); S.cart = {}; let miss = 0;
      o.items.forEach((i) => { const m = byId(S.menu, i.id); if (m && isAvail(m)) S.cart[m.id] = i.qty; else miss++; });
      saveCart(); if (o.spot && S.spots.some((s) => s.name === o.spot)) S.spot = o.spot;
      if (miss) toast(miss + ' item' + (miss > 1 ? 's are' : ' is') + ' not available today');
      S.tab = 'cart'; render();
    },
    sound() { startAlerts(); render(); },
    voice() { S.voice = !S.voice; localStorage.setItem('fs_voice', S.voice ? 'on' : 'off'); if (window.speechSynthesis) speechSynthesis.cancel(); render(); },
    lang() {
      S.lang = S.lang === 'hi' ? 'en' : 'hi'; localStorage.setItem('fs_lang', S.lang);
      if (window.speechSynthesis) { speechSynthesis.cancel(); if (S.lang === 'hi' && !speechSynthesis.getVoices().some((x) => /^hi/i.test(x.lang))) toast('No Hindi voice found on this device. Install Hindi in the phone\'s text-to-speech settings.'); }
      render();
    },
    testalert() {
      if (!S.sound) startAlerts();
      announce({ token: 24, customer_name: 'Priya', items: [{ qty: 2, name: 'Masala Chai' }, { qty: 1, name: 'Vada Pav' }], deliver_at: null, spot: 'Staff Room', note: '' });
      render();
    },
    accept(d) { return setOrder(d.id, { status: 'accepted' }); },
    reject(d) { S.rejecting = Number(d.id); render(); },
    rejectno() { S.rejecting = null; render(); },
    rejectwhy(d) { S.rejecting = null; return setOrder(d.id, { status: 'rejected', reject_reason: REASONS[d.v] }); },
    next(d) { const o = byId(S.orders, d.id); return setOrder(d.id, { status: NEXT[o.status][0] }); },
    paid(d) { const o = byId(S.orders, d.id); return setOrder(d.id, { paid: !o.paid }); },
    async viewshot(d) {
      if (S.shotUrls[d.id]) { delete S.shotUrls[d.id]; return render(); }
      const o = byId(S.orders, d.id); if (!o.screenshot_path) return toast('No screenshot');
      const { data, error } = await sb.storage.from('screenshots').createSignedUrl(o.screenshot_path, 600);
      if (error) return fail(error); S.shotUrls[d.id] = data.signedUrl; render();
    },
    async deliverall(d) {
      const ids = S.orders.filter((o) => o.status === 'ready' && o.spot === d.v).map((o) => o.id);
      const { error } = await sb.from('orders').update({ status: 'delivered', updated_at: new Date().toISOString() }).in('id', ids);
      if (error) return fail(error); await loadOrders(); render();
    },
    picklast() { S.pick = new Set(lastDayIds()); if (!S.pick.size) toast('No earlier menu found. Tick items yourself.'); render(); },
    pickall() { S.pick = new Set(S.menu.filter((m) => m.active).map((m) => m.id)); render(); },
    picknone() { S.pick = new Set(); render(); },
    async savemenu() {
      const ids = Array.from(S.pick || []);
      if (!ids.length && !confirmSafe('Close the menu for today?')) return;
      const { error } = await sb.rpc('set_today_menu', { p_ids: ids });
      if (error) return fail(error);
      await loadCommon(); S.pick = null;
      toast(ids.length ? 'Today\'s menu is open: ' + ids.length + ' items' : 'Menu closed for today');
      S.tab = 'queue'; render();
    },
    async avail(d) { const { error } = await sb.rpc('set_item_today', { p_id: Number(d.id), p_available: d.v === '1' }); if (error) return fail(error); await loadCommon(); render(); },
    async additem() {
      const name = document.getElementById('ni').value.trim(), price = parseInt(document.getElementById('np').value, 10), category = document.getElementById('nc').value.trim() || 'Other';
      if (!name || isNaN(price)) return toast('Enter item name and price');
      const { error } = await sb.from('menu_items').insert({ name, price, category, sort: S.menu.length });
      if (error) return fail(error.code === '23505' ? new Error('That item already exists') : error);
      toast('Added ' + name); await loadCommon(); render();
    },
    async saveitem(d) {
      const patch = {}; document.querySelectorAll('[data-item="' + d.id + '"]').forEach((el) => { patch[el.dataset.k] = el.dataset.k === 'price' ? parseInt(el.value, 10) : el.value.trim(); });
      if (!patch.name || isNaN(patch.price)) return toast('Name and price are needed');
      const { error } = await sb.from('menu_items').update(patch).eq('id', d.id);
      if (error) return fail(error); toast('Saved'); await loadCommon(); render();
    },
    async toggleitem(d) { const m = byId(S.menu, d.id); const { error } = await sb.from('menu_items').update({ active: !m.active }).eq('id', d.id); if (error) return fail(error); await loadCommon(); render(); },
    async delitem(d) { if (!confirmSafe('Delete this item for good?')) return; const { error } = await sb.from('menu_items').delete().eq('id', d.id); if (error) return fail(error); await loadCommon(); render(); },
    async addspot() {
      const name = document.getElementById('ns').value.trim(); if (!name) return;
      const { error } = await sb.from('spots').insert({ name, sort: S.spots.length });
      if (error) return fail(error.code === '23505' ? new Error('That spot already exists') : error); await loadCommon(); render();
    },
    async delspot(d) { const { error } = await sb.from('spots').delete().eq('id', d.id); if (error) return fail(error); await loadCommon(); render(); },
    async exportxl() {
      if (!window.XLSX) return toast('Excel tool still loading, try again');
      const m = document.getElementById('xm').value; if (!m) return toast('Pick a month');
      const [y, mo] = m.split('-').map(Number);
      const end = new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10);
      const { data, error } = await sb.from('orders').select('*').gte('order_date', m + '-01').lte('order_date', end).order('order_date').order('token');
      if (error) return fail(error);
      if (!data.length) return toast('No orders in that month');
      const rows = data.map((o) => ({
        Date: o.order_date, Token: o.token, Time: timeOf(o.created_at), Name: o.customer_name, Items: itemsText(o.items), Total: o.total,
        Payment: o.pay === 'upi' ? 'UPI' : 'Cash', Paid: o.pay === 'upi' ? (o.paid ? 'Yes' : 'No') : '', Spot: o.spot,
        'Deliver at': o.deliver_at || 'Now', Status: STATUS[o.status], 'Reject reason': o.reject_reason || '', Note: o.note || ''
      }));
      const ok = data.filter((o) => o.status === 'delivered');
      const sum = (l) => l.reduce((a, o) => a + o.total, 0);
      const summary = [{ Item: 'Delivered orders', Value: ok.length }, { Item: 'Total sales', Value: sum(ok) },
        { Item: 'Cash', Value: sum(ok.filter((o) => o.pay === 'cash')) }, { Item: 'UPI', Value: sum(ok.filter((o) => o.pay === 'upi')) }];
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(rows), 'Orders');
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(summary), 'Summary');
      window.XLSX.writeFile(wb, 'Foodsters-orders-' + m + '.xlsx');
    },
    async savesettings() {
      const { error } = await sb.from('settings').update({ upi_id: document.getElementById('upi').value.trim() }).eq('id', 1);
      if (error) return fail(error); toast('Saved'); await loadCommon(); render();
    }
  };
  // Tap twice to confirm (avoids browser pop-up dialogs)
  let confirmKey = null, confirmT;
  function confirmSafe(msg) {
    if (confirmKey === msg) { confirmKey = null; return true; }
    confirmKey = msg; clearTimeout(confirmT); confirmT = setTimeout(() => { confirmKey = null; }, 3000);
    toast(msg + ' Tap again to confirm.'); return false;
  }

  async function importExcel(file) {
    if (!window.XLSX) return toast('Excel reader still loading, try again');
    try {
      const wb = window.XLSX.read(await file.arrayBuffer());
      const find = (n) => wb.SheetNames.find((s) => s.toLowerCase() === n);
      const norm = (row) => { const o = {}; Object.keys(row).forEach((k) => { o[k.trim().toLowerCase()] = row[k]; }); return o; };
      const menuSheet = wb.Sheets[find('menu') || wb.SheetNames[0]];
      const rows = window.XLSX.utils.sheet_to_json(menuSheet).map(norm);
      let added = 0, updated = 0, skipped = 0;
      const existing = {}; S.menu.forEach((m) => { existing[m.name.trim().toLowerCase()] = m; });
      const inserts = [];
      for (const r of rows) {
        const name = String(r.item || r.name || '').trim(), price = parseInt(String(r.price || '').replace(/[^\d]/g, ''), 10);
        const category = String(r.category || 'Other').trim() || 'Other';
        if (!name || isNaN(price)) { skipped++; continue; }
        const ex = existing[name.toLowerCase()];
        if (ex) { const { error } = await sb.from('menu_items').update({ price, category, active: true }).eq('id', ex.id); if (error) throw error; updated++; }
        else { inserts.push({ name, price, category, sort: S.menu.length + inserts.length }); existing[name.toLowerCase()] = { id: -1 }; }
      }
      if (inserts.length) { const { error } = await sb.from('menu_items').insert(inserts); if (error) throw error; added = inserts.length; }
      let spotsAdded = 0;
      const sp = find('spots');
      if (sp) {
        const have = new Set(S.spots.map((s) => s.name.toLowerCase()));
        const sRows = window.XLSX.utils.sheet_to_json(wb.Sheets[sp]).map(norm)
          .map((r) => String(r.spot || r.name || '').trim()).filter((n) => n && !have.has(n.toLowerCase()) && have.add(n.toLowerCase()));
        if (sRows.length) { const { error } = await sb.from('spots').insert(sRows.map((name, i) => ({ name, sort: S.spots.length + i }))); if (error) throw error; spotsAdded = sRows.length; }
      }
      toast('Menu: ' + added + ' added, ' + updated + ' updated' + (skipped ? ', ' + skipped + ' rows skipped' : '') + (spotsAdded ? '. Spots added: ' + spotsAdded : ''));
      await loadCommon(); render();
    } catch (e) { fail(e); }
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    const fn = A[el.dataset.act]; if (fn) Promise.resolve(fn(el.dataset)).catch(fail);
  });
  document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.input; if (k) S[k] = e.target.value; });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.id) return;
    const m = { em: 'login', otp: 'verify', nm: 'savename', ns: 'addspot' }[e.target.id]; if (m) A[m]();
  });
  document.addEventListener('change', async (e) => {
    const k = e.target.dataset && e.target.dataset.change; if (!k) return;
    const v = e.target.value;
    if (k === 'pick') { const id = Number(e.target.dataset.id); if (!S.pick) S.pick = new Set(); if (e.target.checked) S.pick.add(id); else S.pick.delete(id); render(); }
    else if (k === 'spot') { S.spot = v; localStorage.setItem('fs_spot', v); }
    else if (k === 'later') S.later = v;
    else if (k === 'shot') { const f = e.target.files[0]; if (f) { S.shotFile = f; S.shotName = f.name; render(); } }
    else if (k === 'excel') { const f = e.target.files[0]; if (f) importExcel(f); e.target.value = ''; }
    else if (k === 'mode') { S.mode = v; S.tab = null; S.shotUrls = {}; window.scrollTo(0, 0); await refresh(); }
    else if (k === 'role') { const { error } = await sb.from('profiles').update({ role: v }).eq('id', e.target.dataset.id); if (error) fail(error); else toast('Role updated'); await loadPeople(); render(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.profile) { refresh(); if (S.sound) keepAwake(); } });

  // ---------- start ----------
  async function onSession(session) {
    S.session = session;
    if (!session) { S.profile = null; if (channel) sb.removeChannel(channel); render(); return; }
    let { data } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
    if (!data) { await new Promise((r) => setTimeout(r, 800)); ({ data } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle()); }
    S.profile = data || { id: session.user.id, email: session.user.email, role: 'staff', name: '' };
    S.mode = S.profile.role; S.tab = null;
    subscribe(); await refresh();
    if (S.mode === 'vendor' && S.menu.length && !menuOpenToday()) { S.tab = 'vmenu'; render(); }
  }
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'INITIAL_SESSION') {
      if ((S.session && session && S.session.user.id === session.user.id) && ev === 'SIGNED_IN') { S.session = session; return; }
      setTimeout(() => onSession(session).catch(fail), 0);
    } else if (session) S.session = session;
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
