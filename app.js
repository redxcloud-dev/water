/* ===== CONFIG ===== */
const CIRC = 2 * Math.PI * 80;
const KEY = 'hydrocamel-v2';
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const BEVERAGES = {
  water:  { icon:'💧', label:'Water',  pct:1.00 },
  tea:    { icon:'🍵', label:'Tea',    pct:0.90 },
  coffee: { icon:'☕', label:'Coffee', pct:0.80 },
  juice:  { icon:'🧃', label:'Juice',  pct:0.85 }
};
const EXERCISES = [
  { icon:'🚶', label:'Walk',    add:250 },
  { icon:'🏃', label:'Run',     add:500 },
  { icon:'🏋️', label:'Gym',     add:500 },
  { icon:'🧘', label:'Yoga',    add:200 }
];

/* ===== DOM ===== */
const $ = id => document.getElementById(id);
const totalEl    = $('total');
const goalEl     = $('goalVal');
const msgEl      = $('msg');
const camelEl    = $('mascot');
const ringEl     = $('ringFill');
const streakEl   = $('streakNum');
const weekEl     = $('weekDots');
const logList    = $('logList');
const dateEl     = $('dateDisp');
const dateEl2    = $('dateDisp2');
const weatherEl  = $('weatherCard');

/* ===== DATE ===== */
function todayStr() { return new Date().toISOString().slice(0,10); }
function fmtDate(s) {
  const d = new Date(s+'T00:00:00');
  return d.toLocaleDateString('en-US',{weekday:'long', month:'short', day:'numeric'});
}
function fmtTime(t) {
  return new Date(t).toLocaleTimeString('en-US',{hour:'numeric', minute:'2-digit'});
}

/* ===== DATA ===== */
function defaults() {
  return { 
    today:0, date:todayStr(), streak:0, history:[], log:[], goal:2500, weather:null, weatherTs:0, healthExtra:0,
    conditions: {
      kidneyStones: false,
      uti: false,
      gout: false,
      skin: false,
      headaches: false,
      digestion: false,
      sick: false,
      cramps: false
    }
  };
}

function load() {
  // Migrate from old formats
  const old1 = localStorage.getItem('hydrocamel-total');
  if (old1 !== null) {
    const d = defaults(); d.today = Number(old1);
    localStorage.removeItem('hydrocamel-total');
    save(d); return d;
  }
  const old2 = localStorage.getItem('hydrocamel-data');
  if (old2 !== null) {
    const o = JSON.parse(old2);
    const d = defaults();
    d.today = Number(o.today) || 0; d.date = o.date || todayStr();
    d.streak = Number(o.streak) || 0; d.history = Array.isArray(o.history) ? o.history : [];
    localStorage.removeItem('hydrocamel-data');
    save(d); return d;
  }

  const raw = localStorage.getItem(KEY);
  if (!raw) { const d = defaults(); save(d); return d; }
  
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    data = defaults();
  }

  // Data Validation
  if (typeof data.today !== 'number') data.today = 0;
  if (typeof data.goal !== 'number') data.goal = 2500;
  if (typeof data.streak !== 'number') data.streak = 0;
  if (typeof data.date !== 'string') data.date = todayStr();
  if (typeof data.weatherTs !== 'number') data.weatherTs = 0;
  if (typeof data.healthExtra !== 'number') data.healthExtra = 0;
  if (!data.conditions) data.conditions = defaults().conditions;
  if (!Array.isArray(data.history)) data.history = [];
  if (!Array.isArray(data.log)) data.log = [];
  
  // Validate log entries
  data.log = data.log.filter(e => e && typeof e.ml === 'number' && typeof e.ts === 'number' && BEVERAGES[e.bev]);

  // New day? Archive + reset
  if (data.date !== todayStr()) {
    data.history.unshift({ date: data.date, amount: data.today });
    data.history = data.history.slice(0, 30);
    data.streak = data.today >= data.goal ? data.streak + 1 : 0;
    data.today = 0;
    data.log = [];
    data.date = todayStr();
    save(data);
  }
  return data;
}

function save(d) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch (e) {
    console.error('Failed to save data to localStorage:', e);
  }
}

let data = load();

/* ===== WEATHER ===== */
async function fetchWeather() {
  // Cache for 30min
  if (data.weather && Date.now() - data.weatherTs < 1800000) {
    renderWeather(data.weather);
    return;
  }
  if (!navigator.geolocation) return;
  
  navigator.geolocation.getCurrentPosition(async pos => {
    try {
      const lat = pos.coords.latitude, lon = pos.coords.longitude;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Weather API returned ' + res.status);
      const json = await res.json();
      if (!json.current) throw new Error('Invalid weather data');
      const w = {
        temp: json.current.temperature_2m,
        humidity: json.current.relative_humidity_2m,
        code: json.current.weather_code
      };
      data.weather = w;
      data.weatherTs = Date.now();
      save(data);
      renderWeather(w);
    } catch(e) { 
      console.warn('Weather fetch failed', e); 
      weatherEl.style.display = 'none';
    }
  }, (err) => {
    console.warn('Geolocation failed or denied', err);
    weatherEl.style.display = 'none';
  }, { timeout: 10000 });
}

function weatherIcon(code) {
  if (code <= 1) return '☀️';
  if (code <= 3) return '⛅';
  if (code <= 48) return '☁️';
  if (code <= 67) return '🌧️';
  if (code <= 77) return '❄️';
  if (code <= 82) return '🌦️';
  return '⛈️';
}

function weatherAdjust(w) {
  if (!w) return 0;
  let extra = 0;
  if (w.temp > 35) extra += 750;
  else if (w.temp > 30) extra += 500;
  else if (w.temp > 25) extra += 250;
  if (w.humidity < 30) extra += 250;
  return extra;
}

function renderWeather(w) {
  if (!w) { weatherEl.style.display = 'none'; return; }
  weatherEl.style.display = '';
  const adj = weatherAdjust(w);
  weatherEl.innerHTML = `
    <div class="weather-card">
      <div class="weather-icon">${weatherIcon(w.code)}</div>
      <div class="weather-info">
        <div class="temp">${Math.round(w.temp)}°C · ${w.humidity}% humidity</div>
        <div class="detail">Based on your local weather</div>
      </div>
      ${adj ? `<div class="weather-adjust">+${adj} ml<span>recommended</span></div>` : '<div class="weather-adjust" style="color:var(--green)">Normal<span>conditions</span></div>'}
    </div>`;
}

/* ===== HEALTH CONDITIONS ===== */
function conditionsAdjust(cond) {
  if (!cond) return 0;
  let extra = 0;
  if (cond.kidneyStones) extra += 1000;
  if (cond.uti) extra += 1000;
  if (cond.gout) extra += 1000;
  if (cond.skin) extra += 500;
  if (cond.headaches) extra += 500;
  if (cond.digestion) extra += 500;
  if (cond.sick) extra += 750;
  if (cond.cramps) extra += 500;
  return extra;
}

/* ===== EFFECTIVE GOAL ===== */
function effectiveGoal() {
  return (data.goal || 2500) + weatherAdjust(data.weather) + (data.healthExtra || 0) + conditionsAdjust(data.conditions);
}

/* ===== RENDER ===== */
function render() {
  dateEl.textContent = fmtDate(data.date);
  if (dateEl2) dateEl2.textContent = fmtDate(data.date);
  const eg = effectiveGoal();
  totalEl.textContent = data.today + ' ml';
  goalEl.textContent = eg;
  const pct = Math.min(data.today / eg, 1);
  ringEl.style.strokeDashoffset = CIRC * (1 - pct);

  if (data.today === 0) msgEl.textContent = 'Start hydrating! 💧';
  else if (data.today >= eg) msgEl.textContent = 'Goal achieved! 🎉';
  else if (pct > 0.7) msgEl.textContent = 'Almost there! 💪';
  else msgEl.textContent = 'Keep going! 🐫';

  const extraEl = $('goalExtra');
  if (extraEl) {
    const actExtra = data.healthExtra || 0;
    const condExtra = conditionsAdjust(data.conditions);
    const weaExtra = weatherAdjust(data.weather);
    const totalEx = actExtra + condExtra + weaExtra;
    
    if (totalEx > 0) {
      let parts = [];
      if (weaExtra > 0) parts.push(`${weaExtra}ml Heat`);
      if (actExtra > 0) parts.push(`${actExtra}ml Activity`);
      if (condExtra > 0) parts.push(`${condExtra}ml Health`);
      
      extraEl.textContent = `+${totalEx}ml: ` + parts.join(' · ');
      extraEl.style.display = '';
    } else {
      extraEl.style.display = 'none';
    }
  }

  streakEl.textContent = data.streak || 0;
  renderWeek();
  renderLog();
}

function renderWeek() {
  const today = new Date();
  let h = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0,10);
    const isToday = i === 0;
    const entry = data.history.find(x => x.date === ds);
    const eg = data.goal || 2500;
    const filled = entry ? entry.amount >= eg : (isToday && data.today >= eg);
    h += `<div class="day-col">
      <div class="day-dot${filled?' filled':''}${isToday?' today':''}"></div>
      <div class="day-lbl">${DAYS[d.getDay()]}</div>
    </div>`;
  }
  weekEl.innerHTML = h;
}

function renderLog() {
  if (!data.log || data.log.length === 0) {
    logList.innerHTML = '<div class="log-empty">No entries yet today</div>';
    return;
  }
  logList.innerHTML = data.log.slice().reverse().map(e => {
    const b = BEVERAGES[e.bev] || BEVERAGES.water;
    return `<div class="log-item">
      <span class="li-icon">${b.icon}</span>
      <div class="li-info"><span class="li-ml">${e.ml} ml</span><span class="li-type"> · ${b.label} (${Math.round(e.effective)} ml effective)</span></div>
      <span class="li-time">${fmtTime(e.ts)}</span>
    </div>`;
  }).join('');
}

/* ===== BEVERAGE SELECTION ===== */
let selectedBev = 'water';
function initBeverages() {
  document.querySelectorAll('.bev-pill').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.bev-pill').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      selectedBev = b.dataset.bev;
    });
  });
}

/* ===== QUICK ADD ===== */
function quickAdd(ml) {
  if (navigator.vibrate) {
    // Haptic feedback based on amount
    const pattern = ml > 500 ? [50, 50, 50] : 50;
    navigator.vibrate(pattern);
  }

  const bev = BEVERAGES[selectedBev];
  const effective = Math.round(ml * bev.pct);
  data.today += effective;
  if (!data.log) data.log = [];
  data.log.push({ ml, bev: selectedBev, effective, ts: Date.now() });
  save(data);
  react();
  render();
}

/* ===== EXERCISE ===== */
function logExercise(idx) {
  const ex = EXERCISES[idx];
  data.today = data.today; // no direct water add, but adjust goal display
  // Actually: exercise means you should drink MORE, so we add it as recommended
  // But per HydroHomies: just add the water amount directly
  quickAdd(ex.add);
}

/* ===== CAMEL REACTIONS ===== */
function react() {
  const eg = effectiveGoal();
  if (data.today >= eg) {
    camelEl.src = 'camel-celebrate.png';
    document.querySelector('.progress-wrap').classList.add('pop');
    setTimeout(() => {
      document.querySelector('.progress-wrap').classList.remove('pop');
    }, 1500);
  } else {
    camelEl.src = 'camel-drinking.png';
  }
  setTimeout(() => { camelEl.src = 'camel-normal.png'; }, 1200);
}

/* ===== TABS ===== */
function switchTab(name) {
  document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.tab-view[data-tab="${name}"]`).classList.add('active');
  document.querySelector(`.tab[data-tab="${name}"]`).classList.add('active');
}

/* ===== SETTINGS ===== */
function initSettings() {
  const goalInput = $('goalInput');
  goalInput.value = data.goal || 2500;
  goalInput.addEventListener('change', () => {
    data.goal = Math.max(500, Math.min(10000, Number(goalInput.value) || 2500));
    goalInput.value = data.goal;
    save(data);
    render();
  });

  $('resetBtn').addEventListener('click', () => {
    if (confirm('Reset today\'s progress?')) {
      data.today = 0;
      data.log = [];
      save(data);
      render();
    }
  });

  $('clearBtn').addEventListener('click', () => {
    if (confirm('Clear ALL data? This cannot be undone.')) {
      localStorage.removeItem(KEY);
      data = defaults();
      save(data);
      render();
      goalInput.value = data.goal;
    }
  });

  $('reminderBtn').addEventListener('click', () => {
    if ('Notification' in window) {
      Notification.requestPermission().then(p => {
        if (p === 'granted') {
          alert('Reminders enabled! You\'ll get a reminder every 2 hours during 8am-10pm.');
          scheduleReminders();
        }
      });
    } else {
      alert('Notifications not supported in this browser.');
    }
  });

  // Health Conditions
  const conditionKeys = ['kidneyStones', 'uti', 'gout', 'skin', 'headaches', 'digestion', 'sick', 'cramps'];
  conditionKeys.forEach(k => {
    const cb = $(`cond-${k}`);
    if (cb) {
      cb.checked = !!data.conditions[k];
      cb.addEventListener('change', () => {
        data.conditions[k] = cb.checked;
        save(data);
        render();
      });
    }
  });

  // Health Integrations
  const updateHealthUI = () => {
    const ab = $('appleHealthBtn');
    const gb = $('googleFitBtn');
    if(window.HealthPlugin.isConnected.apple) {
      ab.textContent = 'Connected'; ab.style.color = 'var(--green)'; ab.style.borderColor = 'var(--green)';
    } else {
      ab.textContent = 'Connect'; ab.style.color = 'var(--text)'; ab.style.borderColor = 'var(--sep)';
    }
    if(window.HealthPlugin.isConnected.google) {
      gb.textContent = 'Connected'; gb.style.color = 'var(--green)'; gb.style.borderColor = 'var(--green)';
    } else {
      gb.textContent = 'Connect'; gb.style.color = 'var(--text)'; gb.style.borderColor = 'var(--sep)';
    }
  };
  updateHealthUI();

  $('appleHealthBtn').addEventListener('click', async () => {
    if (window.HealthPlugin.isConnected.apple) {
      if(confirm('Disconnect Apple Health?')) window.HealthPlugin.disconnect('apple');
    } else {
      $('appleHealthBtn').textContent = 'Connecting...';
      await window.HealthPlugin.connect('apple');
      syncHealth();
    }
    updateHealthUI();
  });

  $('googleFitBtn').addEventListener('click', async () => {
    if (window.HealthPlugin.isConnected.google) {
      if(confirm('Disconnect Google Fit?')) window.HealthPlugin.disconnect('google');
    } else {
      $('googleFitBtn').textContent = 'Connecting...';
      await window.HealthPlugin.connect('google');
      syncHealth();
    }
    updateHealthUI();
  });
}

/* ===== SYNC HEALTH ===== */
async function syncHealth() {
  if (window.HealthPlugin.isConnected.apple || window.HealthPlugin.isConnected.google) {
    const activity = await window.HealthPlugin.getTodayActivity();
    const extra = window.HealthPlugin.calculateHydrationAdjustment(activity.calories);
    if (extra !== data.healthExtra) {
      data.healthExtra = extra;
      save(data);
      render();
    }
  }
}

/* ===== REMINDERS ===== */
function scheduleReminders() {
  setInterval(() => {
    const h = new Date().getHours();
    if (h >= 8 && h <= 22 && data.today < effectiveGoal()) {
      if (Notification.permission === 'granted') {
        new Notification('🐫 HydroCamel', {
          body: `You've had ${data.today}ml today. Keep hydrating!`,
          icon: 'camel-normal.png'
        });
      }
    }
  }, 7200000); // every 2 hours
}

/* ===== INIT ===== */
function init() {
  render();
  fetchWeather();
  syncHealth();
  initBeverages();
  initSettings();

  // Tab clicks
  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => switchTab(t.dataset.tab));
  });

  // Quick add buttons
  document.querySelectorAll('.q-btn').forEach(b => {
    b.addEventListener('click', () => quickAdd(Number(b.dataset.ml)));
  });

  // Exercise buttons
  document.querySelectorAll('.ex-btn').forEach((b, i) => {
    b.addEventListener('click', () => logExercise(i));
  });

  // Start reminders if already granted
  if ('Notification' in window && Notification.permission === 'granted') {
    scheduleReminders();
  }
}

document.addEventListener('DOMContentLoaded', init);

/* ===== SERVICE WORKER ===== */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
