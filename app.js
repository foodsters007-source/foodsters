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
    rejecting: null, shotUrls: {}, pick: null, lunchDays: [], bills: [], myMonthly: [], unpaid: [], monthOrders: [], monthDays: [], lunchMonth: null, lunchSel: null, subEdit: false, lunchSpot: '', billMonth: null, anim: null, lunchDish: null, qview: 'open', accDate: null, accOrders: [], sound: false, voice: localStorage.getItem('fs_voice') !== 'off', alertsWanted: localStorage.getItem('fs_alerts') !== 'off', lang: localStorage.getItem('fs_lang') || 'en'
  };
  const monthOf = (d) => d.slice(0, 7);
  const addMonths = (m, n) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const daysIn = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo, 0)).getUTCDate(); };
  const dayStr = (m, d) => m + '-' + String(d).padStart(2, '0');
  const tomorrow = () => { const d = new Date(today() + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
  const monthName = (m) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const niceDate = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const liveOrder = (o) => !['rejected', 'cancelled'].includes(o.status);
  const payLabel = (o) => o.pay === 'monthly' ? 'Monthly bill' : (o.pay === 'upi' ? 'UPI' : 'Cash');
  const staffStatus = (o) => {
    if (o.status !== 'delivered') return STATUS[o.status];
    if (o.pay === 'monthly') return 'Delivered';
    return o.paid ? 'Completed' : 'Payment pending';
  };
  const staffChip = (o) => o.status === 'delivered' && o.pay !== 'monthly' && !o.paid ? 'c-new' : 'c-' + o.status;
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
  async function loadExtra() {
    const me = S.session.user.id, m = monthOf(today());
    if (S.mode === 'staff') {
      const [ld, b, mo] = await Promise.all([
        sb.from('lunch_days').select('*').eq('user_id', me).gte('day', addMonths(m, -1) + '-01').order('day'),
        sb.from('monthly_bills').select('*').eq('user_id', me),
        sb.from('orders').select('*').eq('user_id', me).eq('pay', 'monthly').gte('order_date', addMonths(m, -1) + '-01')
      ]);
      if (ld.error) throw ld.error;
      S.lunchDays = ld.data || []; S.bills = b.data || []; S.myMonthly = (mo.data || []).filter(liveOrder);
    } else {
      const bm = S.billMonth || m, end = dayStr(bm, daysIn(bm));
      const [ld, up, mo, md, b, pp] = await Promise.all([
        sb.from('lunch_days').select('*').gte('day', today()).lte('day', tomorrow()),
        sb.from('orders').select('*').eq('status', 'delivered').eq('paid', false).order('order_date', { ascending: false }).limit(200),
        sb.from('orders').select('*').eq('pay', 'monthly').gte('order_date', bm + '-01').lte('order_date', end),
        sb.from('lunch_days').select('*').gte('day', bm + '-01').lte('day', end),
        sb.from('monthly_bills').select('*').eq('month', bm),
        sb.from('profiles').select('*')
      ]);
      if (ld.error) throw ld.error;
      S.lunchDays = ld.data || []; S.unpaid = (up.data || []).filter((o) => o.pay !== 'monthly');
      S.monthOrders = (mo.data || []).filter(liveOrder); S.monthDays = md.data || []; S.bills = b.data || [];
      if (S.mode === 'vendor') S.people = pp.data || [];
      const ad = S.accDate || today();
      if (ad === today()) S.accOrders = S.orders;
      else { const r = await sb.from('orders').select('*').eq('order_date', ad).order('token', { ascending: true }); if (r.error) throw r.error; S.accOrders = r.data || []; }
    }
  }
  async function refresh() {
    try { await loadCommon(); await loadOrders(); if (S.mode === 'admin') await loadPeople(); await loadExtra(); render(); } catch (e) { fail(e); }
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
        if (p.eventType === 'UPDATE' && S.mode === 'staff' && p.new && ['accepted', 'preparing', 'ready', 'delivered'].includes(p.new.status) && (!p.old || p.old.status !== p.new.status)) showAnim(p.new.status, p.new.token);
        loadOrders().then(loadExtra).then(render).catch(fail);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lunch_days' }, () => loadExtra().then(render).catch(fail))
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
  // ---------- order animations (drawn in code: no images, no storage) ----------
  const ANIM = {
    placed: ['Order placed!', '<svg viewBox="0 0 120 120" class="an-pop" aria-hidden="true"><circle cx="60" cy="60" r="48" fill="#C2410C"/><path class="an-draw" d="M38 62 l15 15 l30 -32" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
    new: ['Sent to the canteen', '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="an-ring" cx="60" cy="60" r="30" fill="none" stroke="#C2410C" stroke-width="4"/><circle class="an-ring an-d2" cx="60" cy="60" r="30" fill="none" stroke="#C2410C" stroke-width="4"/><circle cx="60" cy="60" r="26" fill="#FFEDD5"/><path d="M48 56h24M48 66h16" stroke="#C2410C" stroke-width="6" stroke-linecap="round"/></svg>'],
    accepted: ['Accepted by the canteen', '<svg viewBox="0 0 120 120" class="an-bounce" aria-hidden="true"><circle cx="60" cy="60" r="44" fill="#15803D"/><path class="an-draw" d="M40 62 l13 13 l28 -30" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>'],
    preparing: ['Being prepared', '<svg viewBox="0 0 120 120" aria-hidden="true"><path class="an-steam" d="M48 40c-6-8 6-12 0-20" fill="none" stroke="#A8A29E" stroke-width="4" stroke-linecap="round"/><path class="an-steam an-d2" d="M62 38c-6-8 6-12 0-20" fill="none" stroke="#A8A29E" stroke-width="4" stroke-linecap="round"/><path class="an-steam an-d3" d="M76 40c-6-8 6-12 0-20" fill="none" stroke="#A8A29E" stroke-width="4" stroke-linecap="round"/><g class="an-lid"><rect x="30" y="46" width="60" height="8" rx="4" fill="#57534E"/><rect x="54" y="40" width="12" height="8" rx="3" fill="#57534E"/></g><path d="M30 56h60v22a16 16 0 0 1-16 16H46a16 16 0 0 1-16-16z" fill="#C2410C"/><rect x="20" y="60" width="12" height="6" rx="3" fill="#9A3412"/><rect x="88" y="60" width="12" height="6" rx="3" fill="#9A3412"/><path class="an-flame" d="M52 104c0-6 8-8 8-14 0 6 8 8 8 14z" fill="#F59E0B"/></svg>'],
    ready: ['On the way to you', '<svg viewBox="0 0 160 120" aria-hidden="true"><g class="an-road"><rect x="0" y="104" width="30" height="4" rx="2" fill="#D6D3D1"/><rect x="50" y="104" width="30" height="4" rx="2" fill="#D6D3D1"/><rect x="100" y="104" width="30" height="4" rx="2" fill="#D6D3D1"/><rect x="150" y="104" width="30" height="4" rx="2" fill="#D6D3D1"/></g><g class="an-ride"><rect x="40" y="46" width="30" height="26" rx="5" fill="#C2410C"/><path d="M70 82h34l-8-22h-14" fill="none" stroke="#1C1917" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 82h40" stroke="#1C1917" stroke-width="6" stroke-linecap="round"/><circle cx="42" cy="88" r="10" fill="#1C1917"/><circle cx="42" cy="88" r="4" fill="#E7E5E4"/><circle cx="104" cy="88" r="10" fill="#1C1917"/><circle cx="104" cy="88" r="4" fill="#E7E5E4"/><circle cx="88" cy="40" r="8" fill="#FDBA74"/><path d="M84 50l-4 14h14" fill="none" stroke="#1C1917" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g><path class="an-wind" d="M10 60h20M4 72h22" stroke="#A8A29E" stroke-width="4" stroke-linecap="round"/></svg>'],
    delivered: ['Delivered. Enjoy!', '<svg viewBox="0 0 120 120" aria-hidden="true"><g class="an-confetti"><rect x="20" y="10" width="6" height="10" fill="#C2410C"/><rect x="40" y="4" width="6" height="10" fill="#15803D"/><rect x="70" y="8" width="6" height="10" fill="#2563EB"/><rect x="92" y="12" width="6" height="10" fill="#F59E0B"/><circle cx="56" cy="16" r="4" fill="#DB2777"/><circle cx="84" cy="2" r="4" fill="#15803D"/></g><g class="an-pop"><path d="M36 50h48l-4 50H40z" fill="#C2410C"/><path d="M48 50v-8a12 12 0 0 1 24 0v8" fill="none" stroke="#9A3412" stroke-width="5"/><path class="an-draw" d="M48 76l8 8l16 -16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>']
  };
  function animBlock(kind, big) {
    const a = ANIM[kind]; if (!a) return '';
    return '<div class="anim' + (big ? ' big' : '') + '">' + a[1] + '<div class="anim-label">' + a[0] + '</div></div>';
  }
  let animT;
  function showAnim(kind, token) {
    S.anim = { kind, token }; render();
    clearTimeout(animT); animT = setTimeout(() => { S.anim = null; render(); }, 2800);
  }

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

  // ---------- icons (inline, decorative) ----------
  const ICO = {
    cup: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h2a2 2 0 0 1 0 4h-2"/><path d="M8 2.5c-.6 1 .6 2-.2 3M12 2.5c-.6 1 .6 2-.2 3"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M7 7c1-2 3-2 4 0M13 6c1-2 3-2 4 0"/>',
    sandwich: '<path d="M3 15l9-9 9 9z"/><path d="M4 18h16"/><path d="M7 15l1.5 1.5L10 15l1.5 1.5L13 15l1.5 1.5L16 15"/>',
    plate: '<circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="3.5"/><path d="M3 4v5a2 2 0 0 0 2 2M5 4v18M21 4c-2 1-2 6 0 7v11"/>',
    glass: '<path d="M6 3h12l-1.5 17a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z"/><path d="M7 9h10"/>',
    food: '<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 3c-2 0-3 3-3 6s1 4 3 4v8"/>',
    menu: '<path d="M4 5h16M4 12h16M4 19h10"/>',
    cal: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
    bag: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    fire: '<path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-7z"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    rupee: '<path d="M6 4h12M6 9h12M9 4c6 0 6 10 0 10H6l8 7"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
  };
  const icon = (k, size) => '<svg class="ico" width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICO[k] || ICO.food) + '</svg>';
  const CATS = [
    [/tea|coffee|chai|hot drink|beverage/i, 'cup', 'cat-amber'],
    [/refresh|juice|lassi|lemon|soda|buttermilk|cold|shake/i, 'glass', 'cat-sky'],
    [/breakfast|poha|upma|idli|dosa|maggi/i, 'bowl', 'cat-green'],
    [/snack|sandwich|fries|toast|bread|samosa|pav/i, 'sandwich', 'cat-orange'],
    [/lunch|thali|meal|rice|dinner|biryani/i, 'plate', 'cat-rose']
  ];
  const catLook = (c) => { const hit = CATS.find((x) => x[0].test(c || '')); return hit ? { ico: hit[1], cls: hit[2] } : { ico: 'food', cls: 'cat-stone' }; };
  const greet = () => { const h = Number(new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).slice(0, 2)); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
  const firstName = () => ((S.profile && S.profile.name) || '').split(' ')[0];

  // ---------- views ----------
  function header(dark) {
    const p = S.profile;
    const sw = p.role === 'admin'
      ? '<select data-change="mode" aria-label="Switch view" style="width:auto;min-height:38px">' +
        [['staff', 'Order food'], ['vendor', 'Canteen view'], ['admin', 'Admin']].map((m) => '<option value="' + m[0] + '"' + (S.mode === m[0] ? ' selected' : '') + '>' + m[1] + '</option>').join('') + '</select>'
      : '';
    return '<header class="top' + (dark ? ' dark' : '') + '"><div class="brandbox"><span class="logo-pill">' + '<img class="logo" src="icons/logo.png" alt="Foodster\'s" width="554" height="158">' + '</span><span class="who">' + esc(p.name || p.email || '') + (dark ? ' · Canteen' : '') + '</span></div>' +
      '<div class="row">' + sw + '<button class="signout' + (dark ? ' dark' : '') + '" data-act="signout">Sign out</button></div></header>';
  }
  function tabbar(tabs) {
    const TI = { menu: 'menu', lunch: 'cal', orders: 'bag', queue: 'bell', kitchen: 'fire', delivery: 'truck', vlunch: 'users', money: 'rupee', vmenu: 'list', items: 'list', spots: 'pin', settings: 'gear', people: 'users' };
    return '<nav class="bar" aria-label="Main"><div class="in">' + tabs.map((t) => '<button class="tab' + (S.tab === t[0] ? ' on' : '') + '" data-act="tab" data-v="' + t[0] + '"' + (S.tab === t[0] ? ' aria-current="page"' : '') + '><span class="tab-ico">' + icon(TI[t[0]] || 'food', 22) + '</span><span>' + t[1] + '</span></button>').join('') + '</div></nav>';
  }

  function viewLogin() {
    return '<main class="center login" style="display:flex;flex-direction:column;gap:14px;text-align:left;max-width:400px;margin:0 auto">' +
      '<div class="login-hero">' + '<img class="logo" src="icons/logo.png" alt="Foodster\'s" width="554" height="158">' + '<div class="login-icons" aria-hidden="true"><span class="cat-amber">' + icon('cup', 26) + '</span><span class="cat-green">' + icon('bowl', 26) + '</span><span class="cat-orange">' + icon('sandwich', 26) + '</span><span class="cat-rose">' + icon('plate', 26) + '</span></div>' +
      '<h1 class="login-title">Order from the school canteen</h1><p class="muted" style="margin:0">Delivered to your desk. Sign in with your email.</p></div>' +
      (S.otpSent
        ? '<div class="field"><label for="otp">Enter the code we emailed to ' + esc(S.loginEmail) + '</label><input id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code"></div>' +
          '<div class="small muted">Not in your inbox? Check Spam or Promotions.</div>' +
          '<button class="btn primary big" data-act="verify"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Checking…' : 'Sign in') + '</button>' +
          '<div class="row"><button class="btn ghost" data-act="relogin">Change email</button><button class="btn ghost" data-act="resend"' + (S.resendAt > Date.now() ? ' disabled' : '') + '>Resend code</button></div>'
        : '<div class="field"><label for="em">Your email</label><input id="em" type="email" autocomplete="email" placeholder="name@school.com"></div>' +
          '<button class="btn primary big" data-act="login"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Sending…' : 'Email me a code') + '</button>') +
      '</main>';
  }
  function viewName() {
    return '<main class="center login" style="display:flex;flex-direction:column;gap:14px;text-align:left;max-width:400px;margin:0 auto">' +
      '<div class="login-hero">' + '<img class="logo" src="icons/logo.png" alt="Foodster\'s" width="554" height="158">' + '<h1 class="login-title">Welcome! What\'s your name?</h1><p class="muted" style="margin:0">Use your full name. Many people share a first name, so the canteen needs both to find you.</p></div>' +
      '<div class="grid2"><div class="field"><label for="fn">First name</label><input id="fn" type="text" maxlength="30" autocomplete="given-name" placeholder="Priya" aria-describedby="nmerr"></div>' +
      '<div class="field"><label for="ln">Last name</label><input id="ln" type="text" maxlength="30" autocomplete="family-name" placeholder="Sharma" aria-describedby="nmerr"></div></div>' +
      '<div id="nmerr" class="small" style="color:var(--bad)" role="alert"></div>' +
      '<button class="btn primary big" data-act="savename">Continue</button></main>';
  }

  // ----- staff -----
  function cartLines() {
    return S.menu.filter((m) => S.cart[m.id] > 0 && isAvail(m)).map((m) => ({ m, qty: S.cart[m.id], sum: m.price * S.cart[m.id] }));
  }
  function staffMenu() {
    if (!S.menu.length) return '<div class="center muted">The menu hasn\'t been added yet.</div>';
    S._lunchBanner = !!(bookedToday() && !lunchOrderToday() && menuOpenToday());
    if (!menuOpenToday()) return '<div class="center"><div class="bold" style="font-size:17px">Today\'s menu isn\'t ready yet</div><div class="muted" style="margin-top:6px">The canteen will open it soon. This page updates by itself.</div></div>';
    const nAv = S.menu.filter(isAvail).length;
    let html = '<section class="hello"><div><div class="hello-hi">' + greet() + (firstName() ? ', ' + esc(firstName()) : '') + '</div><div class="hello-sub">' + nAv + ' item' + (nAv === 1 ? '' : 's') + ' on today\'s menu · delivered to your desk</div></div><span class="hello-ico" aria-hidden="true">' + icon('bag', 28) + '</span></section>';
    let cat = null;
    html += S._lunchBanner ? '<button class="card new-order" data-act="tab" data-v="lunch" style="text-align:left;cursor:pointer;width:100%;font:inherit;display:flex;flex-direction:column;gap:2px"><span class="bold">Your subscription lunch is today</span><span class="small muted">Tap to choose your dish</span></button>' : '', cat = null;
    S.menu.filter(isAvail).forEach((m) => {
      const lk = catLook(m.category);
      if (m.category !== cat) { cat = m.category; html += '<h2 class="cat-h"><span class="cat-ico ' + lk.cls + '">' + icon(lk.ico, 18) + '</span>' + esc(cat) + '</h2>'; }
      const q = S.cart[m.id] || 0;
      html += '<div class="card item' + (q ? ' in-cart' : '') + '"><div class="row"><div class="item-l"><span class="item-ico ' + lk.cls + '" aria-hidden="true">' + icon(lk.ico, 22) + '</span><div><div class="bold">' + esc(m.name) + '</div><div class="price">' + rs(m.price) + '</div></div></div>' +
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
      (S.pay === 'upi' ? '<div class="card" style="border:1px solid var(--line)"><div class="small">Pay <b>' + rs(tot) + '</b> to the canteen UPI ID below. You can upload the screenshot <b>now or later</b> from My orders.</div>' +
        '<div class="row"><b style="word-break:break-all">' + esc(S.settings.upi_id || 'UPI ID not set yet') + '</b>' + (S.settings.upi_id ? '<button class="btn ghost" data-act="copyupi">Copy</button>' : '') + '</div>' +
        '<label class="btn" for="shot" style="display:flex;align-items:center;justify-content:center;border-style:dashed">' + (S.shotName ? 'Screenshot added — tap to change' : 'Upload screenshot now (optional)') + '</label>' +
        '<input id="shot" type="file" accept="image/*" data-change="shot" style="display:none"></div>' : '') + '</div>' +
      '<div class="field"><label for="note">Note for canteen (optional)</label><textarea id="note" rows="2" maxlength="200" data-input="note" placeholder="e.g. less sugar, no onion">' + esc(S.note) + '</textarea></div>' +
      '<button class="btn primary big" data-act="place"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Placing order…' : 'Place order · ' + rs(tot)) + '</button>';
  }
  async function uploadShot(file) {
    const blob = await compress(file);
    const path = S.session.user.id + '/' + Date.now() + '.jpg';
    const up = await sb.storage.from('screenshots').upload(path, blob, { contentType: 'image/jpeg' });
    if (up.error) throw up.error;
    return path;
  }
  function upiBox(amount, change, id) {
    return '<div class="small">Pay <b>' + rs(amount) + '</b> to <b style="word-break:break-all">' + esc(S.settings.upi_id || 'UPI ID not set yet') + '</b>' + (S.settings.upi_id ? ' <button class="btn ghost" data-act="copyupi" style="min-height:32px;padding:0 10px">Copy</button>' : '') + ', then upload the screenshot.</div>' +
      '<label class="btn primary" for="' + change + id + '" style="display:flex;align-items:center;justify-content:center">Upload payment screenshot</label>' +
      '<input id="' + change + id + '" type="file" accept="image/*" data-change="' + change + '" data-id="' + id + '" style="display:none">';
  }
  function staffOrders() {
    if (!S.orders.length) return '<div class="center muted">No orders yet.</div>';
    const flow = ['new', 'accepted', 'preparing', 'ready', 'delivered'];
    const active = S.orders.find((o) => ['new', 'accepted', 'preparing', 'ready'].includes(o.status));
    const owe = S.orders.filter((o) => o.status === 'delivered' && o.pay !== 'monthly' && !o.paid);
    let html = '';
    if (active) html += '<div class="card" style="align-items:center">' + animBlock(active.status, true) + '<div class="small muted">Token #' + active.token + ' · ' + esc(itemsText(active.items)) + '</div></div>';
    if (owe.length) html += '<div class="note">You have ' + owe.length + ' unpaid order' + (owe.length > 1 ? 's' : '') + ' · ' + rs(owe.reduce((x, o) => x + o.total, 0)) + '. Pay the canteen and upload the screenshot below.</div>';
    return html + S.orders.map((o) => {
      const i = flow.indexOf(o.status), pending = o.status === 'delivered' && o.pay !== 'monthly' && !o.paid;
      const earlyUpi = o.pay === 'upi' && !o.paid && o.status !== 'delivered' && liveOrder(o);
      return '<div class="card"><div class="row"><span class="token">#' + o.token + (o.is_lunch ? ' <span class="chip c-accepted">Lunch</span>' : '') + '</span><span class="chip ' + staffChip(o) + '">' + staffStatus(o) + '</span></div>' +
        '<div>' + esc(itemsText(o.items)) + '</div>' +
        '<div class="small muted">' + (o.order_date === today() ? 'Today' : esc(niceDate(o.order_date))) + ' ' + timeOf(o.created_at) + ' · ' + esc(o.spot) + ' · ' + (o.deliver_at ? 'at ' + esc(o.deliver_at) + ' · ' : '') + payLabel(o) + ' ' + rs(o.total) + (o.pay !== 'monthly' && o.paid ? ' · Paid' : '') + '</div>' +
        (i >= 0 ? '<div class="steps">' + flow.map((_, k) => '<span class="' + (k <= i ? 'on' : '') + '"></span>').join('') + '</div>' : '') +
        (o.status === 'rejected' ? '<div class="note">Reason: ' + esc(o.reject_reason || '—') + '</div>' : '') +
        (pending || earlyUpi ? upiBox(o.total, 'latershot', o.id) : '') +
        '<div class="row wrap">' + (o.status === 'new' ? '<button class="btn bad" data-act="cancel" data-id="' + o.id + '">Cancel order</button>' : '') +
        (o.is_lunch ? '' : '<button class="btn ghost" data-act="reorder" data-id="' + o.id + '">Reorder</button>') + '</div></div>';
    }).join('');
  }

  // ----- staff: lunch subscription -----
  const lunchDishes = () => { const av = S.menu.filter(isAvail), l = av.filter((m) => /lunch/i.test(m.category || '')); return l.length ? l : av; };
  const bookedToday = () => S.lunchDays.find((d) => d.day === today());
  const lunchOrderToday = () => S.orders.find((o) => o.is_lunch && o.order_date === today() && liveOrder(o));
  function lunchToday() {
    const b = bookedToday(); if (!b) return '';
    const lo = lunchOrderToday();
    if (lo) return '<div class="card" style="align-items:center"><div class="bold">Today\'s lunch: ' + esc(itemsText(lo.items)) + '</div><div class="small muted">Delivering to ' + esc(lo.spot) + ' · added to your monthly bill</div>' + animBlock(lo.status, false) + '</div>';
    const dishes = lunchDishes();
    if (!dishes.length) return '<div class="card new-order"><div class="bold">You have lunch today</div><div class="small muted">The canteen hasn\'t opened today\'s menu yet. Check back soon.</div></div>';
    if (!S.lunchDish || !dishes.some((m) => m.id === S.lunchDish)) S.lunchDish = dishes[0].id;
    return '<div class="card new-order"><div class="bold" style="font-size:17px">Your subscription lunch today: choose your dish</div>' +
      dishes.map((m) => '<label class="row" style="padding:6px 0;border-bottom:1px solid var(--soft);cursor:pointer"><span><span style="font-weight:500">' + esc(m.name) + '</span> <span class="small muted">' + rs(m.price) + '</span></span><input type="radio" name="dish" data-change="dish" value="' + m.id + '"' + (m.id === S.lunchDish ? ' checked' : '') + ' style="width:22px;height:22px;min-height:0"></label>').join('') +
      '<div class="small muted">Delivered to ' + esc(b.spot) + '. Added to your monthly bill.</div>' +
      '<button class="btn primary big" data-act="lunchorder"' + (S.busy ? ' disabled' : '') + '>Confirm today\'s lunch</button></div>';
  }
  function staffLunch() {
    const cur = monthOf(today()), t = today();
    if (!S.lunchMonth) S.lunchMonth = cur;
    const m = S.lunchMonth;
    const upcoming = S.lunchDays.filter((d) => d.day > t).sort((a, b) => (a.day < b.day ? -1 : 1));
    const editing = S.subEdit || !upcoming.length && !bookedToday();
    const mOrders = S.myMonthly.filter((o) => monthOf(o.order_date) === cur), amt = mOrders.reduce((x, o) => x + o.total, 0);
    const bill = S.bills.find((b) => b.month === cur);
    let html = lunchToday();
    if (!editing) {
      const spot = upcoming[0] ? upcoming[0].spot : (bookedToday() || {}).spot;
      html += '<div class="card"><div class="row"><span class="bold" style="font-size:17px">My lunch subscription</span><span class="chip c-delivered">Active</span></div>' +
        '<div class="small muted">' + upcoming.length + ' upcoming lunch day' + (upcoming.length === 1 ? '' : 's') + (spot ? ' · delivered to ' + esc(spot) : '') + '. Tap ✕ to cancel a day (until the day before).</div>' +
        '<div class="row wrap" style="justify-content:flex-start;gap:6px">' + (upcoming.length ? upcoming.map((d) => '<span class="daychip">' + niceDate(d.day) + ' <button class="daychip-x" data-act="lcancel" data-v="' + d.day + '" aria-label="Cancel lunch on ' + niceDate(d.day) + '">✕</button></span>').join('') : '<span class="small muted">No upcoming days. Only today is booked.</span>') + '</div>' +
        '<div class="pills"><button class="btn primary" data-act="subedit">Edit days</button><button class="btn bad" data-act="subcancel">Cancel subscription</button></div></div>';
    } else {
      const booked = new Set(S.lunchDays.filter((d) => monthOf(d.day) === m).map((d) => d.day));
      if (!S.lunchSel || S.lunchSel.m !== m) { S.lunchSel = new Set(booked); S.lunchSel.m = m; }
      if (!S.lunchSpot) { const any = S.lunchDays.find((d) => d.day >= t); S.lunchSpot = any ? any.spot : S.spot; }
      const first = new Date(m + '-01T00:00:00Z').getUTCDay(), lead = (first + 6) % 7, n = daysIn(m);
      let cal = '<div class="cal">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => '<div class="cal-h">' + x + '</div>').join('');
      for (let k = 0; k < lead; k++) cal += '<div></div>';
      for (let d = 1; d <= n; d++) {
        const ds = dayStr(m, d), locked = ds <= t, on = locked ? booked.has(ds) : S.lunchSel.has(ds);
        cal += '<button class="cal-d' + (on ? ' on' : '') + (locked ? ' locked' : '') + (ds === t ? ' today' : '') + '"' + (locked ? ' disabled' : ' data-act="lday" data-v="' + ds + '"') + ' aria-pressed="' + on + '" aria-label="' + niceDate(ds) + '">' + d + '</button>';
      }
      cal += '</div>';
      const futSel = Array.from(S.lunchSel).filter((x) => x > t);
      html += '<div class="card"><div class="bold" style="font-size:17px">' + (upcoming.length ? 'Edit your lunch days' : 'Subscribe to lunch') + '</div>' +
        '<div class="small muted">Pick the days you want lunch delivered. Each day you choose a dish from the lunch menu, and you pay once at the end of the month.</div>' +
        '<div class="row"><button class="btn ghost" data-act="lmonth" data-v="-1"' + (m <= cur ? ' disabled' : '') + ' aria-label="Previous month">‹</button><span class="bold">' + monthName(m) + '</span><button class="btn ghost" data-act="lmonth" data-v="1"' + (m > cur ? ' disabled' : '') + ' aria-label="Next month">›</button></div>' +
        cal +
        '<div class="pills"><button class="btn ghost" data-act="lweekdays">All weekdays</button><button class="btn ghost" data-act="lclear">Clear month</button></div>' +
        '<div class="field"><label for="lspot">Deliver lunch to</label><select id="lspot" data-change="lspot">' + S.spots.map((x) => '<option' + (x.name === S.lunchSpot ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></div>' +
        '<div class="pills">' + (upcoming.length || bookedToday() ? '<button class="btn ghost" data-act="subdone">Back</button>' : '') + '<button class="btn primary" data-act="savelunch">Save ' + futSel.length + ' day' + (futSel.length === 1 ? '' : 's') + ' in ' + monthName(m).split(' ')[0] + '</button></div></div>';
    }
    html += '<div class="card"><div class="row"><span class="bold">' + monthName(cur) + ' bill</span><span class="stat" style="font-size:22px">' + rs(amt) + '</span></div>' +
      '<div class="small muted">' + mOrders.length + ' lunch' + (mOrders.length === 1 ? '' : 'es') + ' so far · each lunch is priced by the dish you choose</div>' +
      (bill && bill.paid ? '<span class="chip c-delivered" style="align-self:flex-start">Paid</span>' : (amt > 0 ? upiBox(amt, 'billshot', cur) + '<div class="small muted">Or pay the canteen in cash; they\'ll mark it paid.</div>' : '')) + '</div>';
    return html;
  }

  // ----- vendor -----
  function vendorQueue() {
    const open = S.orders.filter((o) => ['new', 'accepted', 'preparing', 'ready'].includes(o.status));
    let html = (menuOpenToday() ? '' : '<div class="card new-order"><div class="bold">Today\'s menu isn\'t open yet</div><div class="small muted">Staff can\'t order until you set it.</div><button class="btn primary" data-act="tab" data-v="vmenu">Set today\'s menu</button></div>') + '<div class="row"><span class="small muted">Live orders, oldest first</span>' +
      (S.sound ? '<button class="chip c-ready chip-btn" data-act="soundoff" aria-pressed="true">' + icon('bell', 16) + ' Alerts on</button>' : (S.alertsWanted ? '<span class="chip c-new">' + icon('bell', 16) + ' Tap anywhere to start alerts</span>' : '<button class="btn primary" data-act="sound">Turn on alerts</button>')) + '</div>' +
      '<div class="row wrap" style="justify-content:flex-start"><button class="btn ghost" data-act="voice">' + (S.voice ? 'Voice: on' : 'Voice: off') + '</button><button class="btn ghost" data-act="lang">' + (S.lang === 'hi' ? 'भाषा: हिंदी' : 'Language: English') + '</button><button class="btn ghost" data-act="testalert">Test alert</button></div>';
    const doneList = S.orders.filter((o) => !['new', 'accepted', 'preparing', 'ready'].includes(o.status));
    html += '<div class="pills"><button class="btn' + (S.qview === 'open' ? ' on' : ' ghost') + '" data-act="qview" data-v="open">Open (' + open.length + ')</button><button class="btn' + (S.qview === 'done' ? ' on' : ' ghost') + '" data-act="qview" data-v="done">Done today (' + doneList.length + ')</button></div>';
    if (S.qview === 'done') return html + vendorDone(doneList);
    if (!open.length) return html + '<div class="center muted">No open orders. New ones appear here automatically.</div>';
    return html + open.map((o) => {
      const rej = S.rejecting === o.id;
      return '<div class="card' + (o.status === 'new' ? ' new-order' : '') + '">' +
        '<div class="row"><div><span class="token">#' + o.token + '</span> <b>' + esc(o.customer_name) + '</b></div><span class="chip c-' + o.status + '">' + VSTATUS[o.status] + '</span></div>' +
        '<div class="bold" style="font-weight:500">' + esc(itemsText(o.items)) + '</div>' +
        (o.note ? '<div class="note">Note: ' + esc(o.note) + '</div>' : '') +
        '<div class="small muted row wrap" style="justify-content:flex-start;gap:4px 12px"><span>Ordered ' + timeOf(o.created_at) + '</span><b style="color:var(--ink)">' + (o.deliver_at ? 'Deliver at ' + esc(o.deliver_at) : 'Deliver now') + '</b><span>' + esc(o.spot) + '</span><span>' + vPay(o) + ' ' + rs(o.total) + '</span></div>' +
        (o.is_lunch ? '<span class="chip c-accepted" style="align-self:flex-start">Lunch subscription</span>' : '') +
        (o.pay === 'upi' && o.screenshot_path ? '<div class="pills"><button class="btn ghost" data-act="viewshot" data-id="' + o.id + '">' + (S.shotUrls[o.id] ? 'Hide screenshot' : 'View screenshot') + '</button>' +
          '<button class="btn ' + (o.paid ? 'ok' : '') + '" style="' + (o.paid ? '' : 'border-color:var(--ok);color:var(--ok)') + '" data-act="paid" data-id="' + o.id + '">' + (o.paid ? 'Paid' : 'Mark paid') + '</button></div>' +
          (S.shotUrls[o.id] ? '<img class="shot" alt="Payment screenshot from ' + esc(o.customer_name) + '" src="' + esc(S.shotUrls[o.id]) + '">' : '') :
          (o.pay !== 'monthly' && !o.paid && o.status !== 'ready' ? '<button class="btn" style="border-color:var(--ok);color:var(--ok)" data-act="paid" data-id="' + o.id + '">Mark paid</button>' : '')) +
        (o.status === 'new' && !rej ? '<div class="pills"><button class="btn bad" data-act="reject" data-id="' + o.id + '">Reject</button><button class="btn ok" style="flex:2" data-act="accept" data-id="' + o.id + '">Accept</button></div>' : '') +
        (rej ? '<div class="small bold">Why? Staff will see this reason.</div><div class="pills">' + REASONS.map((r, k) => '<button class="btn ghost" data-act="rejectwhy" data-id="' + o.id + '" data-v="' + k + '">' + r + '</button>').join('') + '<button class="btn ghost" data-act="rejectno">Back</button></div>' : '') +
        (o.status === 'ready' ? (o.pay === 'monthly' || o.paid
            ? '<button class="btn ok" data-act="deliver" data-id="' + o.id + '" data-v="0">Delivered</button>'
            : '<div class="pills"><button class="btn ok" data-act="deliver" data-id="' + o.id + '" data-v="1">Delivered &amp; paid</button><button class="btn ghost" data-act="deliver" data-id="' + o.id + '" data-v="0">Delivered, pay later</button></div>')
          : (NEXT[o.status] ? '<button class="btn primary" data-act="next" data-id="' + o.id + '">' + NEXT[o.status][1] + '</button>' : '')) +
        '</div>';
    }).join('');
  }
  function payState(o) {
    if (o.status === 'rejected' || o.status === 'cancelled') return ['—', 'c-cancelled'];
    if (o.pay === 'monthly') return ['Monthly bill', 'c-accepted'];
    if (o.paid) return [(o.pay === 'upi' ? 'UPI' : 'Cash') + ' paid', 'c-delivered'];
    return [(o.pay === 'upi' ? 'UPI' : 'Cash') + ' unpaid', 'c-new'];
  }
  function txRow(o, actions) {
    const ps = payState(o), dead = o.status === 'rejected' || o.status === 'cancelled';
    return '<div class="card" style="gap:6px' + (dead ? ';opacity:.6' : '') + '"><div class="row"><span><span class="token" style="font-size:18px">#' + o.token + '</span> <b>' + esc(o.customer_name) + '</b></span><b>' + rs(o.total) + '</b></div>' +
      '<div class="small">' + esc(itemsText(o.items)) + '</div>' +
      '<div class="row wrap" style="justify-content:flex-start;gap:6px"><span class="chip c-' + o.status + '">' + (o.status === 'delivered' ? 'Delivered' : (STATUS[o.status] || o.status)) + '</span><span class="chip ' + ps[1] + '">' + ps[0] + '</span><span class="small muted">' + timeOf(o.created_at) + ' · ' + esc(o.spot) + '</span></div>' +
      (o.status === 'rejected' && o.reject_reason ? '<div class="small muted">Reason: ' + esc(o.reject_reason) + '</div>' : '') +
      (actions && !dead && o.pay !== 'monthly' && !o.paid ? '<div class="pills">' + (o.screenshot_path ? '<button class="btn ghost" data-act="viewshot3" data-id="' + o.id + '">' + (S.shotUrls[o.id] ? 'Hide screenshot' : 'View screenshot') + '</button>' : '') + '<button class="btn ok" data-act="paid2" data-id="' + o.id + '">Mark paid</button></div>' : '') +
      (S.shotUrls[o.id] ? '<img class="shot" alt="Payment screenshot" src="' + esc(S.shotUrls[o.id]) + '">' : '') + '</div>';
  }
  function vendorDone(list) {
    if (!list.length) return '<div class="center muted">No delivered orders yet today.</div>';
    const del = list.filter((o) => o.status === 'delivered').slice().reverse(), dead = list.filter((o) => o.status !== 'delivered');
    return (del.length ? '<h3>Delivered (' + del.length + ')</h3>' + del.map((o) => txRow(o, true)).join('') : '') +
      (dead ? (dead.length ? '<h3>Rejected or cancelled (' + dead.length + ')</h3>' + dead.map((o) => txRow(o, false)).join('') : '') : '');
  }
  function vPay(o) {
    if (o.pay === 'monthly') return 'Monthly bill';
    if (o.paid) return (o.pay === 'upi' ? 'UPI' : 'Cash') + ' paid';
    return o.pay === 'upi' ? (o.screenshot_path ? 'UPI screenshot sent' : 'UPI, pay later') : 'Cash';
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
      g[sp].map((o) => '<div class="row small"><span>#' + o.token + ' ' + esc(o.customer_name) + ' — ' + esc(itemsText(o.items)) + '</span><b style="white-space:nowrap">' + (o.pay === 'monthly' ? 'Monthly ' : o.paid ? 'Paid ' : o.pay === 'upi' ? 'UPI, unpaid ' : 'Collect ') + rs(o.total) + '</b></div>').join('') +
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
    const cats = Array.from(new Set(S.menu.map((m) => m.category).filter(Boolean)));
    html += '</div><div class="card"><div class="bold">Add a new item</div><div class="small muted">It goes on today\'s menu straight away and stays in the list for later days.</div>' +
      '<div class="grid2"><input id="vni" type="text" placeholder="Item name" aria-label="New item name"><input id="vnp" type="number" min="0" inputmode="numeric" placeholder="Price ₹" aria-label="Price"></div>' +
      '<input id="vnc" type="text" list="vcats" placeholder="Category, e.g. Snacks or Lunch" aria-label="Category"><datalist id="vcats">' + cats.map((c) => '<option value="' + esc(c) + '">').join('') + '</datalist>' +
      '<button class="btn primary" data-act="vadditem">Add to today\'s menu</button></div>';
    html += '<div style="height:70px"></div><div class="float"><button class="btn ok big" data-act="savemenu"><span>' + (open ? 'Update today\'s menu' : 'Open today\'s menu') + '</span><span>' + n + ' item' + (n === 1 ? '' : 's') + '</span></button></div>';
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

  const personName = (id) => { const p = S.people.find((x) => x.id === id); return p ? (p.name || p.email) : 'Staff'; };
  function vendorLunch() {
    const t = today(), tm = tomorrow();
    const todays = S.lunchDays.filter((d) => d.day === t), tom = S.lunchDays.filter((d) => d.day === tm);
    const lo = {}; S.orders.filter((o) => o.is_lunch && liveOrder(o)).forEach((o) => { lo[o.user_id] = o; });
    const chosen = todays.filter((d) => lo[d.user_id]).length;
    let html = '<div class="grid2"><div class="card"><div class="small muted">Lunches today</div><div class="stat">' + todays.length + '</div><div class="small muted">' + chosen + ' dish' + (chosen === 1 ? '' : 'es') + ' chosen</div></div>' +
      '<div class="card"><div class="small muted">Booked for tomorrow</div><div class="stat">' + tom.length + '</div><div class="small muted">' + niceDate(tm) + '</div></div></div>';
    if (!todays.length) return html + '<div class="center muted">No subscription lunches today.</div>';
    const g = {}; todays.forEach((d) => { (g[d.spot] = g[d.spot] || []).push(d); });
    const dishCount = {}; Object.values(lo).forEach((o) => o.items.forEach((i) => { dishCount[i.name] = (dishCount[i.name] || 0) + i.qty; }));
    if (Object.keys(dishCount).length) html += '<div class="card"><div class="bold">Lunch dishes to make</div>' + Object.keys(dishCount).map((n) => '<div class="row"><span>' + esc(n) + '</span><b>' + dishCount[n] + '</b></div>').join('') + '</div>';
    return html + Object.keys(g).map((sp) => '<div class="card"><h2 style="margin:0">' + esc(sp) + '</h2>' +
      g[sp].map((d) => { const o = lo[d.user_id]; return '<div class="row small" style="border-bottom:1px solid var(--soft);padding-bottom:6px"><span style="font-weight:500">' + esc(personName(d.user_id)) + '</span>' +
        (o ? '<span>' + esc(itemsText(o.items)) + ' <span class="chip c-' + o.status + '">' + (VSTATUS[o.status] || o.status) + '</span></span>' : '<span class="chip c-new">Not chosen yet</span>') + '</div>'; }).join('') + '</div>').join('');
  }
  function addDays(d, n) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function dayAccounts(list) {
    const live = list.filter(liveOrder), del = live.filter((o) => o.status === 'delivered');
    const pick = (f) => { const l = live.filter(f); return [l.length, l.reduce((a, o) => a + o.total, 0)]; };
    return {
      placed: live.length, delivered: del.length, sales: del.reduce((a, o) => a + o.total, 0),
      cash: pick((o) => o.pay === 'cash' && o.paid), upi: pick((o) => o.pay === 'upi' && o.paid),
      unpaid: pick((o) => o.status === 'delivered' && o.pay !== 'monthly' && !o.paid),
      monthly: pick((o) => o.pay === 'monthly'),
      open: pick((o) => o.status !== 'delivered'),
      dead: list.length - live.length
    };
  }
  function vendorMoney() {
    const bm = S.billMonth || monthOf(today()), ad = S.accDate || today(), a = dayAccounts(S.accOrders);
    const box = (label, main, sub, tone) => '<div class="card" style="gap:2px' + (tone ? ';border:1px solid ' + tone : '') + '"><div class="small muted">' + label + '</div><div class="stat" style="font-size:24px">' + main + '</div>' + (sub ? '<div class="small muted">' + sub + '</div>' : '') + '</div>';
    let html = '<h3>Daily accounts</h3><div class="row" style="gap:8px"><button class="btn ghost" data-act="accday" data-v="-1" aria-label="Previous day">‹</button>' +
      '<input id="accd" type="date" data-change="accdate" value="' + ad + '" max="' + today() + '" style="flex:1" aria-label="Day">' +
      '<button class="btn ghost" data-act="accday" data-v="1" aria-label="Next day"' + (ad >= today() ? ' disabled' : '') + '>›</button></div>' +
      '<div class="small muted">' + (ad === today() ? 'Today' : niceDate(ad)) + ' · ' + a.placed + ' order' + (a.placed === 1 ? '' : 's') + ' placed, ' + a.delivered + ' delivered</div>' +
      '<div class="grid2">' +
      box('Total sales', rs(a.sales), a.delivered + ' delivered') +
      box('Cash received', rs(a.cash[1]), a.cash[0] + ' order' + (a.cash[0] === 1 ? '' : 's'), '#86EFAC') +
      box('UPI received', rs(a.upi[1]), a.upi[0] + ' order' + (a.upi[0] === 1 ? '' : 's'), '#86EFAC') +
      box('Unpaid', rs(a.unpaid[1]), a.unpaid[0] + ' order' + (a.unpaid[0] === 1 ? '' : 's'), a.unpaid[0] ? '#FDBA74' : '') +
      box('Monthly lunch', rs(a.monthly[1]), a.monthly[0] + ' lunch' + (a.monthly[0] === 1 ? '' : 'es')) +
      box('Not delivered yet', rs(a.open[1]), a.open[0] + ' open · ' + a.dead + ' rejected/cancelled') +
      '</div>' +
      '<div class="row wrap"><span class="bold">All transactions (' + S.accOrders.length + ')</span><button class="btn ghost" data-act="dayxl">Download day as Excel</button></div>' +
      (S.accOrders.length ? S.accOrders.slice().reverse().map((o) => txRow(o, true)).join('') : '<div class="small muted">No orders on this day.</div>');
    html += '<h3>Pending payments (' + S.unpaid.length + ')</h3>';
    html += S.unpaid.length ? S.unpaid.map((o) => '<div class="card"><div class="row"><span><b>' + esc(o.customer_name) + '</b> <span class="small muted">#' + o.token + ' · ' + (o.order_date === today() ? 'Today' : niceDate(o.order_date)) + '</span></span><b>' + rs(o.total) + '</b></div>' +
      '<div class="small muted">' + esc(itemsText(o.items)) + ' · ' + vPay(o) + '</div>' +
      '<div class="pills">' + (o.screenshot_path ? '<button class="btn ghost" data-act="viewshot2" data-id="' + o.id + '">' + (S.shotUrls[o.id] ? 'Hide screenshot' : 'View screenshot') + '</button>' : '') + '<button class="btn ok" data-act="paid2" data-id="' + o.id + '">Mark paid</button></div>' +
      (S.shotUrls[o.id] ? '<img class="shot" alt="Payment screenshot" src="' + esc(S.shotUrls[o.id]) + '">' : '') + '</div>').join('') : '<div class="small muted">Everyone has paid.</div>';
    const per = {};
    S.monthOrders.forEach((o) => { const p = per[o.user_id] = per[o.user_id] || { n: 0, amt: 0, days: 0, name: o.customer_name }; p.n++; p.amt += o.total; });
    S.monthDays.forEach((d) => { const p = per[d.user_id] = per[d.user_id] || { n: 0, amt: 0, days: 0, name: personName(d.user_id) }; p.days++; });
    html += '<h3>Monthly lunch bills</h3><div class="field"><label for="bm">Month</label><input id="bm" type="month" data-change="billmonth" value="' + bm + '"></div>';
    const ids = Object.keys(per);
    html += ids.length ? ids.map((id) => { const p = per[id], b = S.bills.find((x) => x.user_id === id), paid = !!(b && b.paid);
      if (!p.amt && !paid) return '<div class="card"><div class="row"><b>' + esc(p.name) + '</b><span class="small muted">Nothing due yet</span></div><div class="small muted">' + p.days + ' days booked · 0 lunches had</div></div>';
      return '<div class="card"><div class="row"><b>' + esc(p.name) + '</b><span class="chip ' + (paid ? 'c-delivered' : 'c-new') + '">' + (paid ? 'Paid' : 'Unpaid') + '</span></div>' +
        '<div class="row small"><span>' + p.days + ' days booked · ' + p.n + ' lunches had</span><b>' + rs(p.amt) + '</b></div>' +
        '<div class="pills">' + (b && b.screenshot_path ? '<button class="btn ghost" data-act="billshotview" data-id="' + id + '">' + (S.shotUrls['b' + id] ? 'Hide screenshot' : 'View screenshot') + '</button>' : '') +
        '<button class="btn ' + (paid ? 'ghost' : 'ok') + '" data-act="billpaid" data-id="' + id + '" data-v="' + (paid ? '0' : '1') + '">' + (paid ? 'Mark unpaid' : 'Mark paid') + '</button></div>' +
        (S.shotUrls['b' + id] ? '<img class="shot" alt="Bill payment screenshot" src="' + esc(S.shotUrls['b' + id]) + '">' : '') + '</div>'; }).join('') : '<div class="small muted">No lunch subscriptions this month.</div>';
    return html;
  }

  // ----- admin -----
  function adminItems() {
    return importPreview() + '<div class="card"><h2 style="margin:0">Upload menu from Excel</h2><div class="small muted">Columns: <b>Item</b>, <b>Price</b>, <b>Category</b>. An optional sheet named <b>Spots</b> with a <b>Spot</b> column sets the delivery spots. <b>Uploading replaces the whole menu</b>: items (and spots) not in the file are removed. You\'ll see a preview first.</div>' +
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
    staff: [['menu', 'Menu'], ['lunch', 'Subscription'], ['orders', 'My orders']],
    vendor: [['queue', 'Orders'], ['kitchen', 'Kitchen'], ['delivery', 'Delivery'], ['vlunch', 'Subscribers'], ['money', 'Money'], ['vmenu', 'Menu']],
    admin: [['items', 'Items'], ['spots', 'Spots'], ['settings', 'Settings'], ['people', 'People']]
  };
  function render() {
    if (!S.session) { app.innerHTML = viewLogin(); return; }
    if (!S.profile) { app.innerHTML = '<div class="center muted">Loading…</div>'; return; }
    if (!S.profile.name) { app.innerHTML = viewName(); return; }
    const tabs = TABS[S.mode];
    if (!S.tab || (!tabs.some((t) => t[0] === S.tab) && S.tab !== 'cart')) S.tab = tabs[0][0];
    const V = { menu: staffMenu, cart: staffCart, orders: staffOrders, queue: vendorQueue, kitchen: vendorKitchen, delivery: vendorDelivery, vmenu: vendorMenu, today: vendorToday, lunch: staffLunch, vlunch: vendorLunch, money: vendorMoney, items: adminItems, spots: adminSpots, settings: adminSettings, people: adminPeople };
    const y = window.scrollY;
    app.innerHTML = header(S.mode === 'vendor') + '<main class="main">' + V[S.tab]() + '</main>' + (S.tab === 'cart' ? '' : tabbar(tabs)) +
      (S.anim ? '<div class="anim-overlay" data-act="closeanim" role="status">' + animBlock(S.anim.kind, true) + (S.anim.token ? '<div class="token" style="margin-top:4px">Token #' + S.anim.token + '</div>' : '') + '</div>' : '');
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
      const cap = (x) => x.trim().replace(/\s+/g, ' ').replace(/(^|\s|-)\S/g, (c) => c.toUpperCase());
      const f = cap(document.getElementById('fn').value || ''), l = cap(document.getElementById('ln').value || '');
      const err = document.getElementById('nmerr');
      if (f.length < 2 || l.length < 1) { err.textContent = !f ? 'Enter your first name.' : 'Enter your last name too, so the canteen can tell people apart.'; (f.length < 2 ? document.getElementById('fn') : document.getElementById('ln')).focus(); return; }
      const n = f + ' ' + l;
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
      S.busy = true; render();
      try {
        let path = null;
        if (S.pay === 'upi' && S.shotFile) {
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
        S.tab = 'orders'; await loadOrders();
        showAnim('placed', data.token);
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
    sound() { S.alertsWanted = true; localStorage.setItem('fs_alerts', 'on'); startAlerts(); render(); },
    soundoff() { S.alertsWanted = false; S.sound = false; localStorage.setItem('fs_alerts', 'off'); clearInterval(remindT); if (window.speechSynthesis) speechSynthesis.cancel(); toast('Sound alerts off'); render(); },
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
    deliver(d) { return setOrder(d.id, d.v === '1' ? { status: 'delivered', paid: true, paid_at: new Date().toISOString() } : { status: 'delivered' }).then(loadExtra).then(render); },
    async paid2(d) { const { error } = await sb.from('orders').update({ paid: true, paid_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', d.id); if (error) return fail(error); toast('Marked paid'); await loadOrders(); await loadExtra(); render(); },
    async viewshot2(d) {
      if (S.shotUrls[d.id]) { delete S.shotUrls[d.id]; return render(); }
      const o = byId(S.unpaid, d.id); if (!o || !o.screenshot_path) return toast('No screenshot');
      const { data, error } = await sb.storage.from('screenshots').createSignedUrl(o.screenshot_path, 600);
      if (error) return fail(error); S.shotUrls[d.id] = data.signedUrl; render();
    },
    async billshotview(d) {
      const k = 'b' + d.id; if (S.shotUrls[k]) { delete S.shotUrls[k]; return render(); }
      const b = S.bills.find((x) => x.user_id === d.id); if (!b || !b.screenshot_path) return toast('No screenshot');
      const { data, error } = await sb.storage.from('screenshots').createSignedUrl(b.screenshot_path, 600);
      if (error) return fail(error); S.shotUrls[k] = data.signedUrl; render();
    },
    async billpaid(d) {
      const { error } = await sb.rpc('set_bill_paid', { p_user: d.id, p_month: S.billMonth || monthOf(today()), p_paid: d.v === '1' });
      if (error) return fail(error); toast(d.v === '1' ? 'Bill marked paid' : 'Bill marked unpaid'); await loadExtra(); render();
    },
    subedit() { S.subEdit = true; S.lunchSel = null; S.lunchMonth = monthOf(today()); render(); },
    subdone() { S.subEdit = false; S.lunchSel = null; render(); },
    lweekdays() { const m = S.lunchMonth, t = today(); for (let d = 1; d <= daysIn(m); d++) { const ds = dayStr(m, d), wd = new Date(ds + 'T00:00:00Z').getUTCDay(); if (ds > t && wd !== 0 && wd !== 6) S.lunchSel.add(ds); } render(); },
    lclear() { Array.from(S.lunchSel).forEach((x) => { if (x > today()) S.lunchSel.delete(x); }); render(); },
    async lcancel(d) {
      if (!confirmSafe('Cancel lunch on ' + niceDate(d.v) + '?')) return;
      const m = monthOf(d.v), t = today(), spot = (S.lunchDays.find((x) => x.day === d.v) || {}).spot || S.spot;
      const keep = S.lunchDays.filter((x) => monthOf(x.day) === m && x.day > t && x.day !== d.v).map((x) => x.day);
      const { error } = await sb.rpc('set_lunch_days', { p_month: m, p_days: keep, p_spot: spot });
      if (error) return fail(error); await loadExtra(); toast('Lunch on ' + niceDate(d.v) + ' cancelled'); render();
    },
    async subcancel() {
      if (!confirmSafe('Cancel all upcoming lunch days?')) return;
      const t = today(), spot = (S.lunchDays.find((x) => x.day > t) || {}).spot || S.spot;
      const months = Array.from(new Set(S.lunchDays.filter((x) => x.day > t).map((x) => monthOf(x.day))));
      for (const m of months) { const { error } = await sb.rpc('set_lunch_days', { p_month: m, p_days: [], p_spot: spot }); if (error) return fail(error); }
      S.subEdit = false; S.lunchSel = null; await loadExtra(); toast('Subscription cancelled. Past lunches stay on your bill.'); render();
    },
    lday(d) { if (S.lunchSel.has(d.v)) S.lunchSel.delete(d.v); else S.lunchSel.add(d.v); render(); },
    lmonth(d) { S.lunchMonth = addMonths(S.lunchMonth, Number(d.v)); S.lunchSel = null; render(); },
    async savelunch() {
      const t = today(), m = S.lunchMonth;
      if (!S.lunchSpot) return toast('Choose where to deliver lunch');
      const days = Array.from(S.lunchSel).filter((x) => x > t && monthOf(x) === m);
      const { error } = await sb.rpc('set_lunch_days', { p_month: m, p_days: days, p_spot: S.lunchSpot });
      if (error) return fail(error);
      S.lunchSel = null; S.subEdit = false; await loadExtra(); toast('Lunch days saved'); render();
    },
    async lunchorder() {
      if (!S.lunchDish) return toast('Choose a dish');
      S.busy = true; render();
      const { data, error } = await sb.rpc('place_lunch_order', { p_item: S.lunchDish, p_note: '' });
      S.busy = false;
      if (error) { render(); return fail(error); }
      await loadOrders(); await loadExtra(); showAnim('placed', data.token);
    },
    closeanim() { S.anim = null; render(); },
    qview(d) { S.qview = d.v; render(); },
    async accday(d) { S.accDate = addDays(S.accDate || today(), Number(d.v)); if (S.accDate > today()) S.accDate = today(); S.shotUrls = {}; await loadExtra(); render(); },
    async viewshot3(d) {
      if (S.shotUrls[d.id]) { delete S.shotUrls[d.id]; return render(); }
      const o = byId(S.accOrders, d.id) || byId(S.orders, d.id); if (!o || !o.screenshot_path) return toast('No screenshot');
      const { data, error } = await sb.storage.from('screenshots').createSignedUrl(o.screenshot_path, 600);
      if (error) return fail(error); S.shotUrls[d.id] = data.signedUrl; render();
    },
    dayxl() {
      if (!window.XLSX) return toast('Excel tool still loading, try again');
      const ad = S.accDate || today(), a = dayAccounts(S.accOrders);
      if (!S.accOrders.length) return toast('No orders on this day');
      const rows = S.accOrders.map((o) => ({ Token: o.token, Time: timeOf(o.created_at), Name: o.customer_name, Items: itemsText(o.items), Amount: o.total,
        Payment: payLabel(o), Paid: o.pay === 'monthly' ? 'Monthly bill' : (o.paid ? 'Yes' : 'No'), Status: o.status === 'delivered' ? 'Delivered' : STATUS[o.status], Spot: o.spot, Note: o.note || '' }));
      const summary = [['Total sales (delivered)', a.sales], ['Cash received', a.cash[1]], ['UPI received', a.upi[1]], ['Unpaid', a.unpaid[1]], ['Monthly lunch', a.monthly[1]], ['Not delivered', a.open[1]], ['Orders placed', a.placed], ['Rejected/cancelled', a.dead]].map((r) => ({ Item: r[0], Value: r[1] }));
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(summary), 'Summary');
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.json_to_sheet(rows), 'Transactions');
      window.XLSX.writeFile(wb, 'Foodsters-' + ad + '.xlsx');
    },
    async vadditem() {
      const name = document.getElementById('vni').value.trim(), price = parseInt(document.getElementById('vnp').value, 10), cat = document.getElementById('vnc').value.trim();
      if (!name) return toast('Enter the item name');
      if (isNaN(price) || price < 0) return toast('Enter the price');
      const { data, error } = await sb.rpc('vendor_add_item', { p_name: name, p_price: price, p_category: cat });
      if (error) return fail(error);
      await loadCommon(); if (S.pick) S.pick.add(Number(data));
      toast(name + ' added to today\'s menu'); render();
    },
    impapply() { return applyImport(); },
    impcancel() { S.imp = null; render(); },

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
        Payment: payLabel(o), Paid: o.pay === 'monthly' ? 'Monthly bill' : (o.paid ? 'Yes' : 'No'), Lunch: o.is_lunch ? 'Yes' : '', Spot: o.spot,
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

  // Excel upload REPLACES the menu (and spots, if the file has a Spots sheet). Shows a preview first.
  async function importExcel(file) {
    if (!window.XLSX) return toast('Excel reader still loading, try again');
    try {
      const wb = window.XLSX.read(await file.arrayBuffer());
      const find = (n) => wb.SheetNames.find((x) => x.trim().toLowerCase() === n);
      const norm = (row) => { const o = {}; Object.keys(row).forEach((k) => { o[k.trim().toLowerCase()] = row[k]; }); return o; };
      const rows = window.XLSX.utils.sheet_to_json(wb.Sheets[find('menu') || wb.SheetNames[0]]).map(norm);
      const items = [], seen = new Set(); let skipped = 0;
      rows.forEach((r) => {
        const name = String(r.item || r.name || '').trim(), price = parseInt(String(r.price == null ? '' : r.price).replace(/[^\d]/g, ''), 10);
        const category = String(r.category || 'Other').trim() || 'Other';
        if (!name || isNaN(price) || seen.has(name.toLowerCase())) { skipped++; return; }
        seen.add(name.toLowerCase()); items.push({ name, price, category });
      });
      if (!items.length) return toast('No items found. The sheet needs Item and Price columns.');
      const sp = find('spots');
      let spots = null;
      if (sp) {
        const ss = new Set();
        spots = window.XLSX.utils.sheet_to_json(wb.Sheets[sp]).map(norm).map((r) => String(r.spot || r.name || '').trim())
          .filter((n) => n && !ss.has(n.toLowerCase()) && ss.add(n.toLowerCase()));
      }
      const keepNames = new Set(items.map((i) => i.name.toLowerCase()));
      const removeItems = S.menu.filter((m) => !keepNames.has(m.name.trim().toLowerCase()));
      const removeSpots = spots ? S.spots.filter((x) => !spots.some((n) => n.toLowerCase() === x.name.toLowerCase())) : [];
      S.imp = { file: file.name, items, spots, removeItems, removeSpots, skipped };
      render(); window.scrollTo(0, 0);
    } catch (e) { fail(e); }
  }
  async function applyImport() {
    const imp = S.imp; if (!imp) return;
    S.busy = true; render();
    try {
      const existing = {}; S.menu.forEach((m) => { existing[m.name.trim().toLowerCase()] = m; });
      const inserts = [];
      for (let i = 0; i < imp.items.length; i++) {
        const it = imp.items[i], ex = existing[it.name.toLowerCase()];
        if (ex) { const { error } = await sb.from('menu_items').update({ name: it.name, price: it.price, category: it.category, active: true, sort: i }).eq('id', ex.id); if (error) throw error; }
        else inserts.push({ name: it.name, price: it.price, category: it.category, sort: i });
      }
      if (inserts.length) { const { error } = await sb.from('menu_items').insert(inserts); if (error) throw error; }
      if (imp.removeItems.length) { const { error } = await sb.from('menu_items').delete().in('id', imp.removeItems.map((m) => m.id)); if (error) throw error; }
      if (imp.spots) {
        const have = {}; S.spots.forEach((x) => { have[x.name.toLowerCase()] = x; });
        for (let i = 0; i < imp.spots.length; i++) {
          const n = imp.spots[i], ex = have[n.toLowerCase()];
          if (ex) { const { error } = await sb.from('spots').update({ name: n, sort: i }).eq('id', ex.id); if (error) throw error; }
          else { const { error } = await sb.from('spots').insert({ name: n, sort: i }); if (error) throw error; }
        }
        if (imp.removeSpots.length) { const { error } = await sb.from('spots').delete().in('id', imp.removeSpots.map((x) => x.id)); if (error) throw error; }
      }
      toast('Menu replaced: ' + imp.items.length + ' items' + (imp.spots ? ', ' + imp.spots.length + ' spots' : ''));
      S.imp = null;
      await loadCommon();
    } catch (e) { fail(e); }
    S.busy = false; render();
  }
  function importPreview() {
    const imp = S.imp; if (!imp) return '';
    const newCount = imp.items.filter((i) => !S.menu.some((m) => m.name.trim().toLowerCase() === i.name.toLowerCase())).length;
    return '<div class="card new-order"><div class="bold" style="font-size:17px">Replace the menu with ' + esc(imp.file) + '?</div>' +
      '<div class="small"><b>Items:</b> ' + imp.items.length + ' in the file (' + newCount + ' new, ' + (imp.items.length - newCount) + ' updated)' + (imp.removeItems.length ? '. <b style="color:var(--bad)">' + imp.removeItems.length + ' old item' + (imp.removeItems.length > 1 ? 's' : '') + ' will be removed:</b> ' + esc(imp.removeItems.map((m) => m.name).join(', ')) : '. Nothing will be removed.') + '</div>' +
      '<div class="small"><b>Spots:</b> ' + (imp.spots ? imp.spots.length + ' in the file' + (imp.removeSpots.length ? '. <b style="color:var(--bad)">Removed:</b> ' + esc(imp.removeSpots.map((x) => x.name).join(', ')) : '. Nothing will be removed.') : 'no Spots sheet in the file, so spots stay as they are.') + '</div>' +
      (imp.skipped ? '<div class="small muted">' + imp.skipped + ' row' + (imp.skipped > 1 ? 's' : '') + ' skipped (blank, no price, or repeated).</div>' : '') +
      '<div class="small muted">New items start switched off; the vendor turns them on in Today\'s menu. Past orders and bills are not affected.</div>' +
      '<div class="pills"><button class="btn ghost" data-act="impcancel">Cancel</button><button class="btn primary" data-act="impapply"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Replacing…' : 'Replace menu') + '</button></div></div>';
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    const fn = A[el.dataset.act]; if (fn) Promise.resolve(fn(el.dataset)).catch(fail);
  });
  function autoAlerts() {
    if (S.sound || !S.alertsWanted || !S.profile || S.mode === 'staff') return;
    startAlerts(); render();
  }
  document.addEventListener('pointerdown', autoAlerts, true);
  document.addEventListener('keydown', autoAlerts, true);
  document.addEventListener('input', (e) => { const k = e.target.dataset && e.target.dataset.input; if (k) S[k] = e.target.value; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.anim) { S.anim = null; render(); return; }
    if (e.key !== 'Enter' || !e.target.id) return;
    const m = { em: 'login', otp: 'verify', fn: 'savename', ln: 'savename', ns: 'addspot' }[e.target.id]; if (m) A[m]();
  });
  document.addEventListener('change', async (e) => {
    const k = e.target.dataset && e.target.dataset.change; if (!k) return;
    const v = e.target.value;
    if (k === 'pick') { const id = Number(e.target.dataset.id); if (!S.pick) S.pick = new Set(); if (e.target.checked) S.pick.add(id); else S.pick.delete(id); render(); }
    else if (k === 'spot') { S.spot = v; localStorage.setItem('fs_spot', v); }
    else if (k === 'lspot') { S.lunchSpot = v; }
    else if (k === 'accdate') { S.accDate = v && v <= today() ? v : today(); S.shotUrls = {}; try { await loadExtra(); } catch (er) { fail(er); } render(); }
    else if (k === 'dish') { S.lunchDish = Number(v); }
    else if (k === 'billmonth') { S.billMonth = v || null; S.shotUrls = {}; try { await loadExtra(); } catch (er) { fail(er); } render(); }
    else if (k === 'latershot' || k === 'billshot') {
      const f = e.target.files[0], id = e.target.dataset.id; e.target.value = ''; if (!f) return;
      try {
        toast('Uploading…');
        const path = await uploadShot(f);
        const r = k === 'latershot' ? await sb.rpc('attach_payment', { p_order: Number(id), p_path: path }) : await sb.rpc('pay_monthly_bill', { p_month: id, p_path: path });
        if (r.error) throw r.error;
        await loadOrders(); await loadExtra(); toast('Payment screenshot sent. Thank you!'); render();
      } catch (er) { fail(er); }
    }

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
