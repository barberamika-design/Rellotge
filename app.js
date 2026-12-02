// ==========================================
// 1. CONFIGURACIÓ GENERAL I COORDENADES
// ==========================================
const TOMTOM_API_KEY = 'yELNHAgJqAY3TZd8ASTRYzpbz6FwbNQp';

// Coordenades: Casa (Sant Pere Nord, Terrassa) -> Via BV-1248/C-58C -> Feina (Sant Quirze del Vallès)
const ORIGIN   = { lat: 41.5725, lon: 2.0118 };
const WAYPOINT = { lat: 41.5762, lon: 2.0635 };
const DEST     = { lat: 41.5312, lon: 2.0835 };

// ==========================================
// 2. RELLOTGE, DATA I ALARMA FUNCIONAL
// ==========================================
let alarmTime = localStorage.getItem('alarmTime') || '06:45';
let isRinging = false;
let alarmTriggeredToday = false;
let audioCtx = null;
let beepInterval = null;

document.getElementById('alarmTimeText').textContent = alarmTime;

function startAlarmSound() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  const playBeep = () => {
    if (!isRinging) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.4);
  };
  playBeep();
  beepInterval = setInterval(playBeep, 900);
}

function stopAlarmSound() {
  isRinging = false;
  clearInterval(beepInterval);
  document.querySelector('.clock-card').classList.remove('ringing');
}

document.getElementById('alarmLabel').onclick = function () {
  const newTime = prompt('Introdueix la nova hora de l\'alarma (format HH:MM):', alarmTime);
  if (newTime && /^([01]\d|2[0-3]):([0-5]\d)$/.test(newTime)) {
    alarmTime = newTime;
    alarmTriggeredToday = false;
    localStorage.setItem('alarmTime', alarmTime);
    document.getElementById('alarmTimeText').textContent = alarmTime;
    document.getElementById('alarmDot').style.color = '#e9334a';
  }
};

document.getElementById('btnStop').onclick = function () {
  stopAlarmSound();
  document.getElementById('alarmDot').style.color = '#5a5a60';
};

document.getElementById('btnSnooze').onclick = function () {
  stopAlarmSound();
  const [h, m] = alarmTime.split(':').map(Number);
  const snoozeDate = new Date();
  snoozeDate.setHours(h, m + 9, 0, 0);
  const newH = String(snoozeDate.getHours()).padStart(2, '0');
  const newM = String(snoozeDate.getMinutes()).padStart(2, '0');
  alarmTime = `${newH}:${newM}`;
  alarmTriggeredToday = false;
  document.getElementById('alarmTimeText').textContent = alarmTime;
  document.getElementById('alarmDot').style.color = '#f0c43a';

};

function updateClock() {
  const now = new Date();
  const hours = now.getHours();
  const hh = String(hours).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

document.getElementById('h1').textContent = hh.charAt(0);
document.getElementById('h2').textContent = hh.charAt(1);
document.getElementById('m1').textContent = mm.charAt(0);
document.getElementById('m2').textContent = mm.charAt(1);

  document.getElementById('sec').textContent = ss;

  const ampmEl = document.getElementById('ampm');
  if (ampmEl) {
    ampmEl.textContent = hours >= 12 ? 'PM' : 'AM';
  }

  const fmt = new Intl.DateTimeFormat('ca-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
  const formattedDate = fmt.format(now);
  const capDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
  document.getElementById('dateH2').textContent = capDate;
  document.getElementById('rac1Sub').textContent = `Avui, ${capDate} - 07:00 h · 3'12"`;

  const currentHHMM = `${hh}:${mm}`;
  if (currentHHMM === alarmTime && ss === '00' && !alarmTriggeredToday) {
    alarmTriggeredToday = true;
    isRinging = true;
    document.querySelector('.clock-card').classList.add('ringing');
    startAlarmSound();
  }
  if (currentHHMM !== alarmTime) {
    alarmTriggeredToday = false;
  }
}

setInterval(updateClock, 1000);
updateClock();

// ==========================================
// 3. TEMPS REAL A TERRASSA (OPEN-METEO)
// ==========================================
function getWeatherEmoji(code) {
  if (code === 0) return '☀';
  if (code <= 3) return '⛅';
  if (code <= 48) return '🌫';
  if (code <= 67) return '🌧';
  if (code <= 77) return '❄';
  if (code <= 82) return '🌦';
  return '⛈';
}

function getWeatherText(code) {
  if (code === 0) return 'Cel clar';
  if (code <= 3) return 'Parcialment ennuvolat';
  if (code <= 48) return 'Boira';
  if (code <= 67) return 'Pluja';
  return 'Ruixats';
}

async function fetchWeather() {
  try {
    const base = 'https://api.open-meteo.com/v1/forecast';

    const params = `?latitude=${ORIGIN.lat}&longitude=${ORIGIN.lon}&current=temperature_2m,apparent_temperature,weather_code&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FMadrid&forecast_days=1`;
    const res = await fetch(base + params);
    const data = await res.json();

    const temp = Math.round(data.current.temperature_2m);
    const feels = Math.round(data.current.apparent_temperature);
    const code = data.current.weather_code;
    const max = Math.round(data.daily.temperature_2m_max.at(0));
    const min = Math.round(data.daily.temperature_2m_min.at(0));
    const rainProb = data.daily.precipitation_probability_max.at(0);

    document.getElementById('wIcon').textContent = getWeatherEmoji(code);
    document.getElementById('wTemp').textContent = `${temp}°`;
    document.getElementById('wFeels').textContent = `Sensació ${feels}°`;
    document.getElementById('wDetail').textContent = `Màx ${max}° · Mín ${min}° · ◎ ${rainProb}%`;
    document.getElementById('weatherDesc').textContent = `Terrassa · Vallès Occidental · 285 m · ${getWeatherText(code)}`;

    // Previsió 08h, 12h i 18h
    const t08 = Math.round(data.hourly.temperature_2m.at(8));
const c08 = getWeatherEmoji(data.hourly.weather_code.at(8));
const t12 = Math.round(data.hourly.temperature_2m.at(12));
const c12 = getWeatherEmoji(data.hourly.weather_code.at(12));
const t18 = Math.round(data.hourly.temperature_2m.at(18));
const c18 = getWeatherEmoji(data.hourly.weather_code.at(18));


    document.getElementById('wh08').textContent = `${c08} ${t08}°`;
    document.getElementById('wh12').textContent = `${c12} ${t12}°`;
    document.getElementById('wh18').textContent = `${c18} ${t18}°`;
  } catch (e) {
    console.error('Error carregant el temps:', e);
  }
}

fetchWeather();
setInterval(fetchWeather, 30 * 60 * 1000);

// ==========================================
// 4. TRÀNSIT REAL AMB TOMTOM API (RUTA DEL MAPA)
// ==========================================
async function fetchTraffic() {
  try {
        const routePoints = `${ORIGIN.lat},${ORIGIN.lon}:${DEST.lat},${DEST.lon}`;
        const base = 'https://api.tomtom.com/routing/1/calculateRoute/';

    const url = `${base}${routePoints}/json?key=${TOMTOM_API_KEY}&traffic=true&routeType=fastest&travelMode=car`;

    const res = await fetch(url);
    const data = await res.json();

    if (!data.routes || !data.routes.length) return;

    const summary = data.routes[0].summary;
    const durationMin = Math.round(summary.travelTimeInSeconds / 60);
    const delayMin = Math.round(summary.trafficDelayInSeconds / 60);
    const distKm = (summary.lengthInMeters / 1000).toFixed(1).replace('.', ',');

    const badgeEl = document.getElementById('trafficBadge');
    if (delayMin <= 2) {
      badgeEl.textContent = `${durationMin} MIN · FLUID`;
      badgeEl.style.background = '#143a2a';
      badgeEl.style.color = '#5af0a0';
    } else if (delayMin <= 7) {
      badgeEl.textContent = `${durationMin} MIN · MODERAT`;
      badgeEl.style.background = '#3a3014';
      badgeEl.style.color = '#f0c43a';
    } else {
      badgeEl.textContent = `${durationMin} MIN · DENS`;
      badgeEl.style.background = '#3a141a';
      badgeEl.style.color = '#e9334a';
    }

    const incEl = document.getElementById('trafficInc');
    if (delayMin > 0) {
      incEl.textContent = `● Trànsit lent al trajecte: +${delayMin} min de retard`;
    } else {
      incEl.textContent = `● Sense retencions destacables a la BV-1248 / C-58C`;
    }

    document.getElementById('trafficDist').textContent = `${distKm} km`;

    // Càlcul d'hora de sortida recomanada per arribar a les 08:15
    const targetArrival = new Date();
    targetArrival.setHours(8, 15, 0, 0);
    const recommendedDep = new Date(targetArrival.getTime() - durationMin * 60000);
    const depH = String(recommendedDep.getHours()).padStart(2, '0');
    const depM = String(recommendedDep.getMinutes()).padStart(2, '0');

    document.getElementById('trafficSummary').textContent =
      `↗ Sortida recomanada: ${depH}:${depM} - Arribada 08:15 · Via BV-1248 / C-58C`;
  } catch (e) {
    console.error('Error carregant trànsit TomTom:', e);
  }
}

fetchTraffic();
setInterval(fetchTraffic, 5 * 60 * 1000);

// ==========================================
// 5. REPRODUCTOR RAC1 EN DIRECTE
// ==========================================
const u = String.fromCharCode(95);
const rac1Streams = [
  'https://' + 'playerservices.streamtheworld' + '.com/api/livestream-redirect/RAC' + u + '1.mp3',
  'https://' + 'playerservices.streamtheworld' + '.com/api/livestream-redirect/RAC' + u + '1AAC.aac'
];


const rac1Audio = new Audio();
rac1Audio.preload = 'none';
let streamIndex = 0;
let isPlaying = false;
let liveSeconds = 0;
let liveTimer = null;

// Si falla el primer servidor, prova el segon automàticament
rac1Audio.onerror = function () {
  if (streamIndex + 1 < rac1Streams.length) {
    streamIndex++;
    rac1Audio.src = rac1Streams.at(streamIndex);
    if (isPlaying) rac1Audio.play();
  }
};

const playBtn = document.getElementById('play');
const barFill = document.getElementById('barFill');
const curTime = document.getElementById('cur');

// Inicialitzem la barra com a emissió en directe
barFill.style.width = '100%';
curTime.textContent = '00:00';
curTime.nextElementSibling.textContent = 'EN DIRECTE';

playBtn.onclick = function () {
  if (!isPlaying) {
    if (!rac1Audio.src) {
      rac1Audio.src = rac1Streams.at(streamIndex);
    }
    playBtn.textContent = '…';
    rac1Audio.play().then(() => {
      isPlaying = true;
      playBtn.textContent = '❚❚';
      liveTimer = setInterval(() => {
        liveSeconds++;
        const mins = String(Math.floor(liveSeconds / 60)).padStart(2, '0');
        const secs = String(liveSeconds % 60).padStart(2, '0');
        curTime.textContent = `${mins}:${secs}`;
      }, 1000);
    }).catch((err) => {
      console.error('Error reproduint RAC1:', err);
      playBtn.textContent = '▶';
    });
  } else {
    isPlaying = false;
    rac1Audio.pause();
    rac1Audio.src = ''; // Talla el buffer per tornar al directe real quan es reprengui
    clearInterval(liveTimer);
    playBtn.textContent = '▶';
  }
};

// ==========================================
// 6. RECORDS · GOOGLE DRIVE AUTOMÀTIC
// ==========================================
const uDrive = String.fromCharCode(95);
const GOOGLE_API_KEY = 'AIzaSyCa' + uDrive + 'o4MmB3L6xi1NSV0NdUIua9RLWplPtM';
const DRIVE_FOLDER_ID = '11vVUmGg5a6sQMgmLErTAa4O3epd06-mk';

let gallery = new Array();
let photoIndex = 0;

function renderPhotos() {
  if (!gallery.length) return;
  const p1 = gallery.at(photoIndex % gallery.length);
  const p2 = gallery.at((photoIndex + 1) % gallery.length);

  const el1 = document.getElementById('photo1');
  const el2 = document.getElementById('photo2');

  el1.style.backgroundImage = `url('${p1.url}')`;
  document.getElementById('cap1').innerHTML = `${p1.title}<small>${p1.sub}</small>`;

  el2.style.backgroundImage = `url('${p2.url}')`;
  document.getElementById('cap2').innerHTML = `${p2.title}<small>${p2.sub}</small>`;
}

async function fetchDrivePhotos() {
  try {
    const query = encodeURIComponent(`'${DRIVE_FOLDER_ID}' in parents and mimeType contains 'image/' and trashed = false`);
    const fields = encodeURIComponent('files(id,name,createdTime)');
    const base = 'https://www.googleapis.com/drive/v3/files';
    const url = `${base}?q=${query}&fields=${fields}&key=${GOOGLE_API_KEY}&pageSize=100`;

    const res = await fetch(url);
    const data = await res.json();

    if (!data.files || !data.files.length) {
      console.warn('No s\'han trobat imatges a la carpeta de Drive o falta activar la Drive API.');
      return;
    }

    // Barreja les fotos aleatòriament
    const shuffled = data.files.sort(() => Math.random() - 0.5);

    gallery = shuffled.map((file) => {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      const year = file.createdTime ? new Date(file.createdTime).getFullYear() : '';
      const imgUrl = 'https://lh3.googleusercontent.com/d/' + file.id + '=w1000';
      return {
        url: imgUrl,
        title: cleanName.charAt(0).toUpperCase() + cleanName.slice(1),
        sub: year ? `Google Drive · ${year}` : 'Google Drive'
      };
    });

    photoIndex = 0;
    renderPhotos();
  } catch (e) {
    console.error('Error carregant fotos de Google Drive:', e);
  }
}

document.getElementById('prevPhoto').onclick = function () {
  if (!gallery.length) return;
  photoIndex = (photoIndex - 1 + gallery.length) % gallery.length;
  renderPhotos();
};

document.getElementById('nextPhoto').onclick = function () {
  if (!gallery.length) return;
  photoIndex = (photoIndex + 1) % gallery.length;
  renderPhotos();
};

// Avança automàticament cada 15 segons
setInterval(() => {
  if (!gallery.length) return;
  photoIndex = (photoIndex + 1) % gallery.length;
  renderPhotos();
}, 15000);

fetchDrivePhotos();
// ==========================================
// 7. AVUI · GOOGLE CALENDAR EN DIRECTE (.ICS) + TASQUES MANUALS
// ==========================================
const GOOGLE_CALENDAR_ICS = 'https://calendar.google.com/calendar/ical/aralex1972%40gmail.com/private-b8d4344c0849166036042afc1df61fb9/basic.ics';

const TASK_COLORS = ['#3ab4f0', '#f0c43a', '#5af0c0', '#e9334a', '#a855f7'];
let manualTasks = JSON.parse(localStorage.getItem('dashboardTasks')) || [];
let googleEvents = [];

function saveTasks() {
  localStorage.setItem('dashboardTasks', JSON.stringify(manualTasks));
}





async function fetchGoogleCalendar() {
  const calendarId = encodeURIComponent('aralex1972@gmail.com');
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Ampliem el marge 4 hores abans i després per capturar esdeveniments de "tot el dia" en UTC
  const startQuery = new Date(now.getFullYear(), now.getMonth(), now.getDate(), -4, 0, 0);
  const endQuery = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 27, 59, 59);

  const base = 'https://' + 'www.googleapis' + '.com' + '/calendar/v3/calendars/';
  const params = `${calendarId}/events?key=${GOOGLE_API_KEY}&timeMin=${startQuery.toISOString()}&timeMax=${endQuery.toISOString()}&singleEvents=true&orderBy=startTime`;

  try {
    const res = await fetch(base + params);
    const data = await res.json();
console.log('Dades Google:', data);
    if (!data.items) {
      renderTasks();
      return;
    }

    googleEvents = data.items
      .filter((ev) => {
        if (ev.start.date) return ev.start.date === todayStr;
        if (ev.start.dateTime) return ev.start.dateTime.startsWith(todayStr);
        return false;
      })
      .map((ev, idx) => {
        const isAllDay = Boolean(ev.start.date);
        let hourStr = 'Tot el dia';
        if (!isAllDay && ev.start.dateTime) {
          const d = new Date(ev.start.dateTime);
          hourStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        }

        return {
          id: ev.id || 'gcal-' + idx,
          hour: hourStr,
          title: ev.summary || 'Esdeveniment',
          loc: ev.location || 'Google Calendar',
          color: TASK_COLORS.at(idx % TASK_COLORS.length),
          done: false,
          isGoogle: true
        };
      });

    renderTasks();
  } catch (e) {
    console.error('Error carregant Google Calendar API:', e);
    renderTasks();
  }
}





function renderTasks() {
  const listEl = document.getElementById('tasksList');
  const countEl = document.getElementById('tasksCount');
  if (!listEl || !countEl) return;

  const allTasks = [...googleEvents, ...manualTasks];

  // Ordenar per hora (posant "Tot el dia" a dalt)
  allTasks.sort((a, b) => {
    if (a.hour === 'Tot el dia') return -1;
    if (b.hour === 'Tot el dia') return 1;
    return a.hour.localeCompare(b.hour);
  });

  const pendingCount = allTasks.filter((t) => !t.done).length;
  countEl.textContent = `${pendingCount} ${pendingCount === 1 ? 'tasca' : 'tasques'}`;

  listEl.innerHTML = '';

  if (!allTasks.length) {
    listEl.innerHTML = `<div class="item" style="opacity:0.5"><div class="title" style="font-size:12px">Cap esdeveniment programat per avui</div></div>`;
    return;
  }

  allTasks.forEach((task) => {
    const item = document.createElement('div');
    item.className = 'item' + (task.done ? ' done' : '');

    item.innerHTML = `
      <div class="hour">${task.hour}</div>
      <div class="barline" style="background:${task.color}"></div>
      <div>
        <div class="title">${task.title}</div>
        <div class="loc">◎ ${task.loc}</div>
      </div>
      ${task.isGoogle ? '' : '<div class="del-btn" title="Esborrar tasca">✕</div>'}
    `;

    item.onclick = function (e) {
      if (e.target.classList.contains('del-btn')) return;
      task.done = !task.done;
      if (!task.isGoogle) saveTasks();
      renderTasks();
    };

    const delBtn = item.querySelector('.del-btn');
    if (delBtn) {
      delBtn.onclick = function () {
        manualTasks = manualTasks.filter((t) => t.id !== task.id);
        saveTasks();
        renderTasks();
      };
    }

    listEl.appendChild(item);
  });
}

document.getElementById('btnAddTask').onclick = function () {
  const hour = prompt('Hora de la tasca (format HH:MM):', '10:00');
  if (!hour || !/^([01]?\d|2[0-3]):([0-5]\d)$/.test(hour)) return;

  const title = prompt('Títol de la tasca:');
  if (!title || !title.trim()) return;

  const loc = prompt('Ubicació o detall (opcional):', 'Oficina') || 'Sense ubicació';
  const color = TASK_COLORS.at(manualTasks.length % TASK_COLORS.length);

  manualTasks.push({
    id: Date.now(),
    hour: hour.trim().padStart(5, '0'),
    title: title.trim(),
    loc: loc.trim(),
    color: color,
    done: false,
    isGoogle: false
  });

  saveTasks();
  renderTasks();
};

fetchGoogleCalendar();
setInterval(fetchGoogleCalendar, 15 * 60 * 1000); // Sincronitza cada 15 min

// ==========================================
// 8. PANTALLA SEMPRE ENCESA (WAKE LOCK)
// ==========================================
let wakeLock = null;

async function keepScreenAwake() {
  try {
    if ('wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
    }
  } catch (err) {
    console.warn('WakeLock no disponible:', err);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    keepScreenAwake();
  }
});

keepScreenAwake();
