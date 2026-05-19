// ═══════════════════════════════════════
//  FlyGe v2 — script.js
// ═══════════════════════════════════════

// ─── AIRLINE LOGOS ───────────────────
var AIRLINE_LOGOS = {
  'Turkish Airlines': '🇹🇷',
  'Emirates':         '🇦🇪',
  'Air France':       '🇫🇷',
  'British Airways':  '🇬🇧',
  'Lufthansa':        '🇩🇪',
  'Wizz Air':         '🟣',
  'KLM':              '🇳🇱',
  'Pegasus Airlines': '🐎',
  'Vueling':          '🟡',
  'flydubai':         '✈'
};

// ─── API URL ──────────────────────────
var API_URL = 'https://6a0cceab769682b8ee756f38.mockapi.io/tickets';

// ─── TICKETS (ბაზიდან ჩამოიტვირთება) ─
var TICKETS = [];

function getCat(t) {
  var cat = [];
  var price = parseInt(t.price);
  if (price < 150) cat.push('cheap');
  if (t.stops === 'პირდაპირი') cat.push('direct');
  var asia = ['ისტანბული','დუბაი'];
  var europe = ['პარიზი','ლონდონი','ბერლინი','რომი','ამსტერდამი','ბარსელონა'];
  if (asia.indexOf(t.to) !== -1) cat.push('asia');
  if (europe.indexOf(t.to) !== -1) cat.push('europe');
  return cat;
}

function loadTickets() {
  fetch(API_URL)
    .then(function(res){ return res.json(); })
    .then(function(data){
      TICKETS = data.map(function(t){
        return {
          id:       parseInt(t.id),
          from:     t.from,
          fromCode: t.fromCode,
          to:       t.to,
          toCode:   t.toCode,
          duration: t.duration,
          price:    parseInt(t.price),
          airline:  t.airline,
          flightNum:t.flightNum,
          date:     t.date,
          stops:    t.stops,
          baggage:  t.baggage,
          meal:     t.meal,
          seat:     t.seat,
          cat:      getCat(t),
          featured: parseInt(t.id) === 1
        };
      });
      searchResults = TICKETS.slice();
      renderGrid('homeGrid', TICKETS);
      var badge = document.getElementById('dbBadge');
      if (badge) badge.textContent = '💾 ბაზა: ' + TICKETS.length + ' ბილეთი';
    })
    .catch(function(err){
      console.error('API შეცდომა:', err);
      var badge = document.getElementById('dbBadge');
      if (badge) badge.textContent = '⚠ ბაზა მიუწვდომელია';
    });
}

// ─── localStorage ────────────────────
var DB_KEYS = { users:'flyge_users', bookings:'flyge_bookings', session:'flyge_session' };
var DEFAULT_USERS = [
  { name:'ნინო ბერიძე',        email:'nino@test.ge',   pass:'123456' },
  { name:'გიორგი კვარაცხელია', email:'giorgi@test.ge', pass:'123456' }
];

function dbGet(k)    { try { return JSON.parse(localStorage.getItem(k)); } catch(e) { return null; } }
function dbSet(k,v)  { try { localStorage.setItem(k,JSON.stringify(v)); return true; } catch(e) { return false; } }

function initDB() {
  if (!dbGet(DB_KEYS.users))    dbSet(DB_KEYS.users,    DEFAULT_USERS);
  if (!dbGet(DB_KEYS.bookings)) dbSet(DB_KEYS.bookings, {});
  updateBadge();
}
function getUsers()             { return dbGet(DB_KEYS.users) || DEFAULT_USERS; }
function saveUsers(u)           { dbSet(DB_KEYS.users, u); }
function getBookings(email)     { return (dbGet(DB_KEYS.bookings)||{})[email] || []; }
function saveBookings(em, list) { var a=dbGet(DB_KEYS.bookings)||{}; a[em]=list; dbSet(DB_KEYS.bookings,a); }
function getSession()           { return dbGet(DB_KEYS.session); }
function saveSession(em)        { dbSet(DB_KEYS.session, em); }
function clearSession()         { localStorage.removeItem(DB_KEYS.session); }

function updateBadge() {
  var users  = getUsers();
  var allB   = dbGet(DB_KEYS.bookings) || {};
  var total  = Object.values(allB).reduce(function(a,v){return a+v.length;},0);
  var badge  = document.getElementById('dbBadge');
  if (badge) badge.textContent = '💾 მომხ.: '+users.length+' · ჯავშ.: '+total;
}

// ─── STATE ────────────────────────────
var currentUser   = null;
var currentTicket = null;
var prevPage      = 'home';
var searchResults = TICKETS.slice();
var pax = { adults:1, children:0, infants:0 };
var bookingPassenger = {};

// ─── PAGE ROUTER ──────────────────────
function showPage(name) {
  document.querySelectorAll('.page').forEach(function(p){ p.classList.remove('active'); });
  document.querySelectorAll('.nav-links a').forEach(function(a){ a.classList.remove('active'); });
  document.getElementById('page-'+name).classList.add('active');
  var nav = document.getElementById('nav-'+name);
  if (nav) nav.classList.add('active');
  window.scrollTo(0,0);
  if (name==='mybookings') renderMyBookings();
  if (name==='tickets')    renderGrid('ticketGrid', searchResults);
}
function goBack() { showPage(prevPage); }

// ─── MOBILE MENU ──────────────────────
function toggleMobileMenu() {
  document.getElementById('navLinks').classList.toggle('open');
  document.getElementById('mobileMenuOverlay').classList.toggle('open');
}
function closeMobileMenu() {
  document.getElementById('navLinks').classList.remove('open');
  document.getElementById('mobileMenuOverlay').classList.remove('open');
}

// ─── PASSENGER PICKER ─────────────────
function togglePaxDropdown() {
  document.getElementById('paxDropdown').classList.toggle('open');
}
function closePaxDropdown() {
  document.getElementById('paxDropdown').classList.remove('open');
  updatePaxLabel();
}
function changePax(type, delta) {
  pax[type] = Math.max(0, pax[type]+delta);
  if (pax.adults < 1) pax.adults = 1;
  document.getElementById('adultsCount').textContent   = pax.adults;
  document.getElementById('childrenCount').textContent = pax.children;
  document.getElementById('infantsCount').textContent  = pax.infants;
  updatePaxLabel();
}
function updatePaxLabel() {
  var total = pax.adults + pax.children + pax.infants;
  var label = pax.adults + ' მოზრდილი';
  if (pax.children) label += ', ' + pax.children + ' ბავშვი';
  if (pax.infants)  label += ', ' + pax.infants  + ' ჩვილი';
  document.getElementById('paxLabel').textContent = label;
}
document.addEventListener('click', function(e) {
  var picker = document.getElementById('paxPicker');
  var dropdown = document.getElementById('paxDropdown');
  if (picker && dropdown && !picker.contains(e.target) && !dropdown.contains(e.target)) {
    dropdown.classList.remove('open');
  }
});

// ─── TICKET CARD HTML ─────────────────
function cardHTML(t) {
  var logo = AIRLINE_LOGOS[t.airline] || '✈';
  return '<div class="ticket'+(t.featured?' featured':'')+'" onclick="openDetail('+t.id+')">'
    +'<div class="airline-logo">'+logo+'</div>'
    +'<div>'
      +'<div class="city-name">'+t.from+'</div>'
      +'<div class="city-code">'+t.fromCode+' · '+t.date+'</div>'
    +'</div>'
    +'<div class="route-line">'
      +'<div class="route-arrow">──✈──</div>'
      +'<div class="route-duration">'+t.duration+'</div>'
      +'<div class="route-duration">'+t.airline+'</div>'
    +'</div>'
    +'<div>'
      +'<div class="city-name">'+t.to+'</div>'
      +'<div class="city-code">'+t.toCode+'</div>'
      +'<span class="tag'+(t.stops==='პირდაპირი'?' direct':'')+'">'+(t.stops==='პირდაპირი'?'✈ ':'⟳ ')+t.stops+'</span>'
    +'</div>'
    +'<div class="price-box">'
      +'<div class="price">₾'+t.price+'</div>'
      +'<div class="price-sub">1 პირი</div>'
      +'<div style="margin-top:.5rem"><button class="btn btn-ghost" style="font-size:.72rem;padding:.28rem .75rem">დეტალები →</button></div>'
    +'</div>'
    +'</div>';
}

function renderGrid(gridId, data) {
  var g = document.getElementById(gridId);
  if (!data || !data.length) {
    g.innerHTML = '<div class="no-results"><div>🔍</div><p>ბილეთი ვერ მოიძებნა</p><br>'
      +'<button class="btn btn-outline" onclick="showPage(\'home\')">← მთავარი</button></div>';
    return;
  }
  g.innerHTML = data.map(cardHTML).join('');
}

// ─── HOME FILTERS ─────────────────────
function filterHome(f, el) {
  document.querySelectorAll('#homeFilters .filter-btn').forEach(function(b){b.classList.remove('active');});
  el.classList.add('active');
  renderGrid('homeGrid', f==='all' ? TICKETS : TICKETS.filter(function(t){return t.cat.includes(f);}));
}

// ─── SEARCH ───────────────────────────
function doSearch() {
  var from = document.getElementById('fromCity').value;
  var to   = document.getElementById('toCity').value;
  var date = document.getElementById('depDate').value;

  var results = TICKETS.filter(function(t) {
    var fromOk = !from || t.from === from;
    var toOk   = !to   || t.to   === to;
    return fromOk && toOk;
  });

  searchResults = results;
  var paxTotal = pax.adults + pax.children + pax.infants;
  var paxStr   = paxTotal + ' მგზავრი';

  document.getElementById('searchTitle').textContent    = to ? from+' → '+to : from+' — ყველა მიმართულება';
  document.getElementById('searchSubtitle').textContent = results.length+' ბილეთი · '+paxStr+(date?' · '+date:'');

  document.querySelectorAll('#ticketFilters .filter-btn').forEach(function(b){b.classList.remove('active');});
  document.querySelector('#ticketFilters .filter-btn').classList.add('active');

  prevPage = 'home';
  renderGrid('ticketGrid', results);
  showPage('tickets');
}

function filterTicketPage(f, el) {
  document.querySelectorAll('#ticketFilters .filter-btn').forEach(function(b){b.classList.remove('active');});
  el.classList.add('active');
  renderGrid('ticketGrid', f==='all' ? searchResults : searchResults.filter(function(t){return t.cat.includes(f);}));
}

// ─── TICKET DETAIL ────────────────────
function openDetail(id) {
  if (!currentUser) { openModal('login'); showNotify('⚠ ჯავშნისთვის შეხვიდეთ ანგარიშში'); return; }
  var t = TICKETS.find(function(x){return x.id===id;});
  currentTicket = t;
  prevPage = document.querySelector('.page.active').id.replace('page-','');

  var logo = AIRLINE_LOGOS[t.airline] || '✈';
  var paxTotal = pax.adults + pax.children + pax.infants;
  var totalPrice = t.price * paxTotal;

  document.getElementById('detailCard').innerHTML =
    '<div class="detail-hero">'
      +'<div class="detail-header">'
        +'<div class="detail-route">'
          +'<div>'
            +'<div class="detail-city">'+t.from+'</div>'
            +'<div class="detail-code">'+t.fromCode+'</div>'
          +'</div>'
          +'<div class="detail-arrow">'
            +'<div class="detail-arrow-icon">'+logo+'</div>'
            +'<div class="detail-dur">'+t.duration+'</div>'
          +'</div>'
          +'<div style="text-align:right">'
            +'<div class="detail-city">'+t.to+'</div>'
            +'<div class="detail-code">'+t.toCode+'</div>'
          +'</div>'
        +'</div>'
        +'<div class="detail-chips">'
          +'<span class="chip">📅 <strong>'+t.date+'</strong></span>'
          +'<span class="chip">✈ <strong>'+t.airline+'</strong></span>'
          +'<span class="chip">🔢 <strong>'+t.flightNum+'</strong></span>'
          +'<span class="chip '+(t.stops==='პირდაპირი'?'tag direct':'tag')+'">'+(t.stops==='პირდაპირი'?'✅ ':'⟳ ')+'<strong>'+t.stops+'</strong></span>'
          +'<span class="chip">👤 <strong>'+paxTotal+' მგზავრი</strong></span>'
        +'</div>'
      +'</div>'
      +'<div class="detail-body">'
        +'<div class="detail-features">'
          +'<div class="feat-item"><div class="feat-icon">🧳</div><div class="feat-label">ბარგი</div><div class="feat-val">'+t.baggage+'</div></div>'
          +'<div class="feat-item"><div class="feat-icon">🍽</div><div class="feat-label">კვება</div><div class="feat-val">'+t.meal+'</div></div>'
          +'<div class="feat-item"><div class="feat-icon">💺</div><div class="feat-label">კლასი</div><div class="feat-val">'+t.seat+'</div></div>'
          +'<div class="feat-item"><div class="feat-icon">⏱</div><div class="feat-label">ხანგრძლივობა</div><div class="feat-val">'+t.duration+'</div></div>'
          +'<div class="feat-item"><div class="feat-icon">💳</div><div class="feat-label">ფასი / პირი</div><div class="feat-val">₾'+t.price+'</div></div>'
          +'<div class="feat-item"><div class="feat-icon">💰</div><div class="feat-label">სულ ('+paxTotal+' პირი)</div><div class="feat-val" style="color:var(--accent);font-size:1rem;font-weight:700">₾'+totalPrice+'</div></div>'
        +'</div>'
      +'</div>'
    +'</div>';

  document.getElementById('detailBookBtn').onclick = function(){ openBooking(id); };
  showPage('detail');
}

// ─── BOOKING ──────────────────────────
function openBooking(id) {
  var t = currentTicket;
  var parts = currentUser.name.split(' ');
  document.getElementById('bFirstName').value = parts[0]||'';
  document.getElementById('bLastName').value  = parts[1]||'';
  document.getElementById('bEmail').value     = currentUser.email;
  document.getElementById('bPassport').value  = '';
  document.getElementById('bPhone').value     = '';
  document.getElementById('bClass').value     = '0';
  document.getElementById('bookingError').style.display = 'none';

  document.getElementById('bookingInfoCard').innerHTML =
    '<div class="booking-header">'
      +'<div class="booking-route">'
        +'<div><div class="booking-city">'+t.from+'</div><div class="booking-code">'+t.fromCode+'</div></div>'
        +'<div class="booking-arrow">✈</div>'
        +'<div style="text-align:right"><div class="booking-city">'+t.to+'</div><div class="booking-code">'+t.toCode+'</div></div>'
      +'</div>'
      +'<div class="booking-meta">'
        +'<span>📅 '+t.date+'</span>'
        +'<span>⏱ '+t.duration+'</span>'
        +'<span>✈ '+t.airline+'</span>'
        +'<span>🔢 '+t.flightNum+'</span>'
      +'</div>'
    +'</div>';

  updatePriceSummary();
  showPage('booking');
}

function updatePriceSummary() {
  if (!currentTicket) return;
  var t      = currentTicket;
  var extra  = parseInt(document.getElementById('bClass').value)||0;
  var paxTot = pax.adults + pax.children + pax.infants;
  var base   = t.price * paxTot;
  var tax    = Math.round(base * 0.12);
  var total  = base + extra + tax;

  document.getElementById('priceSummary').innerHTML =
    '<div style="font-size:.9rem;font-weight:600;margin-bottom:.8rem">ფასის დეტალი</div>'
    +'<div class="price-row"><span>ბილეთი × '+paxTot+' მგზავრი</span><span>₾'+base+'</span></div>'
    +(extra?'<div class="price-row"><span>კლასის დამატება</span><span>+₾'+extra+'</span></div>':'')
    +'<div class="price-row"><span>გადასახადები (12%)</span><span>₾'+tax+'</span></div>'
    +'<div class="price-row"><span>სულ</span><span>₾'+total+'</span></div>';
}

function goToPayment() {
  var fn = document.getElementById('bFirstName').value.trim();
  var ln = document.getElementById('bLastName').value.trim();
  var em = document.getElementById('bEmail').value.trim();
  var pp = document.getElementById('bPassport').value.trim();
  var ph = document.getElementById('bPhone').value.trim();

  if (!fn||!ln||!em||!pp||!ph) {
    document.getElementById('bookingError').style.display = 'block';
    return;
  }
  document.getElementById('bookingError').style.display = 'none';

  bookingPassenger = { fn:fn, ln:ln, email:em, passport:pp, phone:ph,
    classVal: parseInt(document.getElementById('bClass').value)||0,
    classLabel: ['ეკონომი','ბიზნეს','პირველი'][document.getElementById('bClass').selectedIndex]
  };

  var t      = currentTicket;
  var paxTot = pax.adults + pax.children + pax.infants;
  var base   = t.price * paxTot;
  var tax    = Math.round(base * 0.12);
  var total  = base + bookingPassenger.classVal + tax;

  document.getElementById('paymentTotalBar').innerHTML =
    '<span>გადასახდელი თანხა</span><span>₾'+total+'</span>';

  switchPayMethod('card');
  showPage('payment');
}

// ─── PAYMENT ──────────────────────────
function switchPayMethod(m) {
  ['card','bog','tbc'].forEach(function(x){
    var el = document.getElementById('pm-'+x);
    if (el) el.classList.toggle('active', x===m);
  });
  document.getElementById('cardForm').style.display = m==='card' ? 'block' : 'none';
  document.getElementById('bogForm').style.display  = m==='bog'  ? 'block' : 'none';
  document.getElementById('tbcForm').style.display  = m==='tbc'  ? 'block' : 'none';
  document.getElementById('payError').style.display = 'none';
}

function formatCard(inp) {
  var v = inp.value.replace(/\D/g,'').substring(0,16);
  inp.value = v.replace(/(.{4})/g,'$1 ').trim();
}
function formatExp(inp) {
  var v = inp.value.replace(/\D/g,'').substring(0,4);
  if (v.length>=2) v = v.substring(0,2)+'/'+v.substring(2);
  inp.value = v;
}

function confirmPayment() {
  var method = document.querySelector('input[name="payMethod"]:checked').value;

  if (method==='card') {
    var num  = (document.getElementById('cardNum').value||'').replace(/\s/g,'');
    var exp  = document.getElementById('cardExp').value||'';
    var cvv  = document.getElementById('cardCvv').value||'';
    var name = (document.getElementById('cardName').value||'').trim();
    if (num.length<16 || exp.length<5 || cvv.length<3 || !name) {
      document.getElementById('payError').style.display = 'block';
      return;
    }
  }
  document.getElementById('payError').style.display = 'none';
  finalizeBooking();
}

function finalizeBooking() {
  var t      = currentTicket;
  var bp     = bookingPassenger;
  var paxTot = pax.adults + pax.children + pax.infants;
  var base   = t.price * paxTot;
  var tax    = Math.round(base * 0.12);
  var total  = base + bp.classVal + tax;
  var ref    = 'FG-'+Math.floor(100000+Math.random()*900000);

  var list = getBookings(currentUser.email);
  list.unshift({
    id: Date.now(), ref: ref,
    from: t.from, fromCode: t.fromCode,
    to: t.to, toCode: t.toCode,
    date: t.date, duration: t.duration,
    airline: t.airline, flightNum: t.flightNum, stops: t.stops,
    passenger: bp.fn+' '+bp.ln,
    email: bp.email, phone: bp.phone,
    passport: bp.passport,
    classLabel: bp.classLabel,
    pax: paxTot,
    total: total,
    bookedAt: new Date().toLocaleDateString('ka-GE')
  });
  saveBookings(currentUser.email, list);
  updateBadge();

  // store last booking for PDF
  window._lastBooking = list[0];

  document.getElementById('bookingRef').textContent = ref;
  showPage('success');
}

// ─── MY BOOKINGS ──────────────────────
function renderMyBookings() {
  var el = document.getElementById('myBookingsList');
  if (!currentUser) {
    el.innerHTML = '<div class="empty-state"><div>🔒</div>'
      +'<p style="margin-bottom:1.5rem">შეხვიდეთ ანგარიშში ჯავშნების სანახავად</p>'
      +'<button class="btn btn-primary" onclick="openModal(\'login\')">შესვლა</button></div>';
    return;
  }
  var bookings = getBookings(currentUser.email);
  if (!bookings.length) {
    el.innerHTML = '<div class="empty-state"><div>🎫</div>'
      +'<p style="margin-bottom:1.5rem">ჯერ არ გაქვთ ჯავშნები</p>'
      +'<button class="btn btn-primary" onclick="showPage(\'home\')">ბილეთების ძებნა →</button></div>';
    return;
  }
  el.innerHTML = '<div class="bookings-list">'
    +bookings.map(function(b){
      return '<div class="booking-item">'
        +'<div>'
          +'<div style="font-size:1rem;font-weight:600;margin-bottom:.3rem">'+b.from+' → '+b.to+'</div>'
          +'<div style="font-size:.8rem;color:var(--muted);margin-bottom:.2rem">'+b.date+' · '+b.duration+' · '+b.airline+' '+b.flightNum+'</div>'
          +'<div style="font-size:.8rem;color:var(--muted)">'+b.passenger+' · '+b.classLabel+' კლასი · '+b.pax+' მგზავრი</div>'
          +'<span class="booking-status">✓ დადასტურებული</span>'
        +'</div>'
        +'<div style="text-align:right">'
          +'<div style="font-size:1.2rem;font-weight:700;color:var(--accent)">₾'+b.total+'</div>'
          +'<div style="font-size:.72rem;color:var(--muted);margin-top:.2rem">'+b.ref+'</div>'
          +'<div style="font-size:.72rem;color:var(--muted)">'+b.bookedAt+'</div>'
          +'<div style="display:flex;gap:.4rem;margin-top:.7rem;justify-content:flex-end;flex-wrap:wrap">'
            +'<button class="btn btn-ghost" style="font-size:.72rem;padding:.25rem .6rem" onclick="downloadBookingPdf('+b.id+')">📄 PDF</button>'
            +'<button class="btn btn-danger" style="font-size:.72rem;padding:.25rem .6rem" onclick="cancelBooking('+b.id+')">გაუქმება</button>'
          +'</div>'
        +'</div>'
        +'</div>';
    }).join('')
    +'</div>';
}

function cancelBooking(id) {
  if (!confirm('დარწმუნებული ხართ, რომ გსურთ ჯავშნის გაუქმება?')) return;
  var list = getBookings(currentUser.email).filter(function(b){return b.id!==id;});
  saveBookings(currentUser.email, list);
  updateBadge();
  renderMyBookings();
  showNotify('✓ ჯავშანი გაუქმდა');
}

// ─── PDF ──────────────────────────────
function downloadTicket() {
  if (window._lastBooking) downloadBookingPdfData(window._lastBooking);
}

function downloadBookingPdf(id) {
  var b = getBookings(currentUser.email).find(function(x){return x.id===id;});
  if (b) downloadBookingPdfData(b);
}

function downloadBookingPdfData(b) {
  var html = '<!DOCTYPE html><html><head><meta charset="UTF-8">'
    +'<style>'
    +'body{font-family:Arial,sans-serif;padding:40px;color:#1a1f2e;background:#fff}'
    +'h1{color:#c87d1e;font-size:24px;margin-bottom:4px}h2{font-size:14px;color:#6b7280;margin-bottom:30px}'
    +'.route{display:flex;align-items:center;gap:20px;margin:20px 0;padding:20px;background:#f5f7fa;border-radius:10px}'
    +'.city{font-size:28px;font-weight:700}.arrow{font-size:24px;color:#2d74c4;flex:1;text-align:center}'
    +'.code{font-size:12px;color:#6b7280}'
    +'.info{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0}'
    +'.info-item{padding:12px;background:#f5f7fa;border-radius:8px}'
    +'.info-label{font-size:11px;color:#6b7280;margin-bottom:4px}'
    +'.info-val{font-size:14px;font-weight:600}'
    +'.ref{font-size:20px;font-weight:700;letter-spacing:4px;color:#c87d1e;text-align:center;padding:15px;border:2px dashed #c87d1e;border-radius:8px;margin:20px 0}'
    +'.total{font-size:20px;font-weight:700;color:#c87d1e;text-align:right}'
    +'.footer{margin-top:30px;padding-top:15px;border-top:1px solid #e2e6ef;font-size:11px;color:#6b7280;text-align:center}'
    +'</style></head><body>'
    +'<h1>✈ FlyGe</h1><h2>ავიაბილეთის დადასტურება</h2>'
    +'<div class="route">'
      +'<div><div class="city">'+b.from+'</div><div class="code">'+b.fromCode+'</div></div>'
      +'<div class="arrow">──✈──</div>'
      +'<div style="text-align:right"><div class="city">'+b.to+'</div><div class="code">'+b.toCode+'</div></div>'
    +'</div>'
    +'<div class="ref">'+b.ref+'</div>'
    +'<div class="info">'
      +'<div class="info-item"><div class="info-label">მგზავრი</div><div class="info-val">'+b.passenger+'</div></div>'
      +'<div class="info-item"><div class="info-label">პასპორტი</div><div class="info-val">'+b.passport+'</div></div>'
      +'<div class="info-item"><div class="info-label">გამგზავრება</div><div class="info-val">'+b.date+'</div></div>'
      +'<div class="info-item"><div class="info-label">რეისი</div><div class="info-val">'+b.airline+' '+b.flightNum+'</div></div>'
      +'<div class="info-item"><div class="info-label">ხანგრძლივობა</div><div class="info-val">'+b.duration+'</div></div>'
      +'<div class="info-item"><div class="info-label">კლასი</div><div class="info-val">'+b.classLabel+'</div></div>'
      +'<div class="info-item"><div class="info-label">მგზავრები</div><div class="info-val">'+b.pax+'</div></div>'
      +'<div class="info-item"><div class="info-label">ჩაჯავშვნის თარიღი</div><div class="info-val">'+b.bookedAt+'</div></div>'
    +'</div>'
    +'<div class="total">სულ გადახდილი: ₾'+b.total+'</div>'
    +'<div class="footer">FlyGe · info@flyge.ge · +995 32 200 00 00<br>ეს დოკუმენტი წარმოადგენს ჯავშნის დადასტურებას</div>'
    +'</body></html>';

  var blob = new Blob([html], {type:'text/html;charset=utf-8'});
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href   = url;
  a.download = 'FlyGe-'+b.ref+'.html';
  a.click();
  URL.revokeObjectURL(url);
  showNotify('📄 ბილეთი ჩამოიტვირთა!');
}

// ─── CONTACT ──────────────────────────
function sendContact() {
  var name  = document.getElementById('cName').value.trim();
  var email = document.getElementById('cEmail').value.trim();
  var msg   = document.getElementById('cMsg').value.trim();
  if (!name||!email||!msg) { showNotify('⚠ შეავსეთ ყველა ველი'); return; }
  document.getElementById('contactSuccess').style.display = 'block';
  document.getElementById('cName').value  = '';
  document.getElementById('cEmail').value = '';
  document.getElementById('cMsg').value   = '';
  setTimeout(function(){ document.getElementById('contactSuccess').style.display='none'; }, 4000);
}

// ─── AUTH ─────────────────────────────
function openModal(tab) {
  document.getElementById('modalOverlay').classList.add('open');
  switchTab(tab||'login');
}
function closeModal() { document.getElementById('modalOverlay').classList.remove('open'); }
function closeModalOutside(e) { if (e.target===document.getElementById('modalOverlay')) closeModal(); }

function switchTab(tab) {
  document.getElementById('loginForm').style.display    = tab==='login'    ? 'block' : 'none';
  document.getElementById('registerForm').style.display = tab==='register' ? 'block' : 'none';
  document.getElementById('tabLogin').classList.toggle('active', tab==='login');
  document.getElementById('tabReg').classList.toggle('active',   tab==='register');
  document.getElementById('authSuccessMsg').style.display = 'none';
  document.getElementById('loginError').style.display     = 'none';
  document.getElementById('regError').style.display       = 'none';
}

function doLogin() {
  var email = document.getElementById('loginEmail').value.trim();
  var pass  = document.getElementById('loginPass').value;
  var users = getUsers();
  var user  = users.find(function(u){return u.email===email && u.pass===pass;});
  if (!user) { document.getElementById('loginError').style.display='block'; return; }
  setUser(user);
  saveSession(user.email);
  closeModal();
  showNotify('👋 კეთილი იყოს, '+user.name.split(' ')[0]+'!');
}

function doRegister() {
  var name  = document.getElementById('regName').value.trim();
  var email = document.getElementById('regEmail').value.trim();
  var pass  = document.getElementById('regPass').value;
  var err   = document.getElementById('regError');
  var users = getUsers();

  if (!name||!email)       { err.textContent='შეავსეთ ყველა ველი';              err.style.display='block'; return; }
  if (pass.length<6)       { err.textContent='პაროლი მინ. 6 სიმბოლო';           err.style.display='block'; return; }
  if (!email.includes('@')){ err.textContent='ელ.ფოსტა არასწორია';              err.style.display='block'; return; }
  if (users.find(function(u){return u.email===email;})) {
    err.textContent='ეს ელ.ფოსტა უკვე გამოყენებულია'; err.style.display='block'; return;
  }

  users.push({ name:name, email:email, pass:pass });
  saveUsers(users);
  updateBadge();

  var s = document.getElementById('authSuccessMsg');
  s.textContent   = '✓ წარმატებული რეგისტრაცია! შეხვიდეთ.';
  s.style.display = 'block';
  setTimeout(function(){ switchTab('login'); }, 1400);
}

function setUser(u) {
  currentUser = u;
  document.getElementById('userPill').style.display  = 'flex';
  document.getElementById('loginBtn').style.display  = 'none';
  document.getElementById('regBtn').style.display    = 'none';
  document.getElementById('avatarInitial').textContent = u.name[0];
  document.getElementById('userName').textContent      = u.name.split(' ')[0];
}

function logout() {
  currentUser = null;
  clearSession();
  document.getElementById('userPill').style.display = 'none';
  document.getElementById('loginBtn').style.display = 'inline-flex';
  document.getElementById('regBtn').style.display   = 'inline-flex';
  showNotify('👋 გამოხვედით სისტემიდან');
}

// ─── NOTIFY ───────────────────────────
function showNotify(msg) {
  var old = document.getElementById('notifyEl');
  if (old) old.remove();
  var el = document.createElement('div');
  el.id = 'notifyEl'; el.className = 'notify'; el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(function(){ el.remove(); }, 3500);
}

// ─── STAT COUNTER ANIMATION ───────────
function animateStats() {
  document.querySelectorAll('.stat-num[data-target]').forEach(function(el) {
    var target = parseInt(el.getAttribute('data-target'));
    var prefix = el.getAttribute('data-prefix') || '';
    var start  = 0;
    var step   = Math.ceil(target / 40);
    var timer  = setInterval(function() {
      start += step;
      if (start >= target) { start = target; clearInterval(timer); }
      el.textContent = prefix + start + (prefix ? '' : '+');
    }, 30);
  });
}

// ─── INIT ─────────────────────────────
initDB();
document.getElementById('depDate').value = new Date().toISOString().split('T')[0];
loadTickets();
setTimeout(animateStats, 300);

// session restore
(function() {
  var email = getSession();
  if (!email) return;
  var user = getUsers().find(function(u){return u.email===email;});
  if (user) setUser(user);
})();