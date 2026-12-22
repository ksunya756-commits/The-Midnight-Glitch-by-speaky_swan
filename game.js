const $ = selector => document.querySelector(selector);
const stage = $('#stage');
let voice = null;
const journal = $('#journal');
const fireworks = $('#fireworks');
// The clock strikes twelve at the first burst in fireworks.mp3.
const midnight = 4.25;
const bursts = [
  {time:midnight, x:.52, y:.23, hue:184},
  {time:5.87, x:.90, y:.37, hue:258},
  {time:7.30, x:.29, y:.17, hue:205},
  {time:8.56, x:.54, y:.39, hue:330},
  {time:9.46, x:.86, y:.20, hue:173}
];
let celebrationStart = 0;
const key = 'speaky.midnight.stadium.1';
const emptyCase = () => ({heard: [], answers: [], step: 0, page: 'brief'});
let state = emptyCase();
let saved = false;
let muted = false;
let context;
let captions = false;
let currentLine = null;
let advance;
try {
  const previous = JSON.parse(localStorage.getItem(key));
  if (previous && previous.step <= tasks.length && Array.isArray(previous.answers)) {
    state = previous;
    // A completed stadium save can continue directly at the tower.
    if (state.page === 'results' && state.step < tasks.length) state.page = 'task';
    saved = true;
  }
} catch {}
function save() {
  saved = true;
  try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
}
const icons = {
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  expand: '<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  book: '<path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 16q0-2 2-2h13M8 8h7m-7 4h5"/>',
  home: '<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
  next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  replay: '<path d="M4 4v6h6M4 10a8 8 0 1 1 1 7"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  play: '<path d="m7 4 12 8-12 8z" fill="currentColor"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
}
function button(label, action, style = 'primary') {
  return '<button class="' + style + '" data-action="' + action + '">' + label + '</button>';
}
function next(label, action) {
  return button(label + icon('next'), action);
}
function chime(notes) {
  if (muted || !window.AudioContext) return;
  context ||= new AudioContext();
  if (context.state === 'suspended') context.resume();
  notes.forEach((hz,i) => {
    const tone = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + i * .095;
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(.055, start);
    gain.gain.exponentialRampToValueAtTime(.0001, start + .55);
    tone.connect(gain).connect(context.destination);
    tone.start(start);
    tone.stop(start + .56);
  });
}
function stopMedia() {
  clearTimeout(advance);
  advance = null;
  if (celebrationStart) {
    fireworks.pause();
    celebrationStart = 0;
  }
  const signal = $('#signal');
  if (signal) signal.pause();
  if (voice) {
    voice.onended = null;
    voice.onerror = null;
    voice.pause();
    voice.remove();
    voice = null;
  }
  currentLine = null;
}
function frame(page) {
  stopMedia();
  document.body.dataset.page = page;
  $('#nav').innerHTML = page === 'home' ? '' :
    '<button class="icon" aria-label="Home" data-action="home">' + icon('home') + '</button>' +
    button(icon('book') + 'Case notes', 'journal', 'glass');
  window.scrollTo(0,0);
}
function home() {
  frame('home');
  stage.innerHTML = `<section class="cover">
    <h1><small>THE</small>MIDNIGHT<span data-title="GLITCH">GLITCH</span></h1>
    <p>The clock has stopped. Find out why.</p>
    ${next(saved ? state.page === 'results' ? 'View results' : 'Continue investigation' : 'Start investigation','resume')}
    ${saved ? button('New investigation','reset','link') : ''}
  </section>`;
}
function brief() {
  frame('brief');
  stage.innerHTML = `<article class="dark brief">
    <div class="tag">31 DEC &nbsp; / &nbsp; 23:48</div><h2>12 minutes to midnight</h2>
    <p>The town clock has stopped. Two minutes earlier, a camera caught someone leaving Winter Stadium with a blue case.</p>
    <p>Find out who they were and what was inside. Maya saw them from the west gate.</p>
    ${next('Meet Maya','meet')}
  </article>`;
}
function talk() {
  frame('talk');
  stage.innerHTML = `<div class="actor">
    <div class="name">Maya <small>Stadium volunteer</small></div>
    <div class="subtitles" hidden></div></div>
    <article class="dark interview"><div class="tag">WINTER STADIUM</div>
    <h2>Interview Maya</h2><p>Ask both questions. Listen for a time, a place and an object.</p>
    <div id="questions"></div>
    <div class="controls">${button(icon('replay')+'Replay','repeat','glass')}${button('Captions','cc','glass')}</div>
    <div id="ready"></div></article>`;
  updateInterview();
  speak('hello');
}
function updateInterview() {
  $('#questions').innerHTML = interview.map((item,i) => button(
    icon(state.heard.includes(i) ? 'check':'play') + item.question,'ask'+i,'ask')).join('');
  $('#ready').innerHTML = state.heard.length === 2 ? next('Check the evidence','start') : '';
}
function subtitles() {
  const area = $('.subtitles');
  if (!area || !currentLine) return;
  area.textContent = currentLine.line;
  area.hidden = !(captions || muted);
  $('[data-action="cc"]').setAttribute('aria-pressed',String(!area.hidden));
}
function speak(id) {
  stopMedia();
  const greeting = id === 'hello';
  currentLine = greeting ? { id, recording:'hello', line:'Hi, I’m Maya. You’re looking for the person in the silver jacket, right? Ask me anything.' } : { ...interview[id], id };
  subtitles();
  const record = currentLine;
  const finish = () => {
    if (record !== currentLine) return;
    if (!greeting && !state.heard.includes(id)) {
      state.heard.push(id);
      save();
      updateInterview();
    }
  };
  // Keep the lip sync and the voice on one timeline. Older browsers can use the MP3.
  function playLine(video) {
    const player = document.createElement(video ? 'video' : 'audio');
    voice = player;
    player.muted = muted;
    player.playsInline = true;
    player.onended = finish;
    const fallback = () => {
      if (voice !== player) return;
      player.onerror = null;
      player.pause();
      player.remove();
      voice = null;
      if (video) return playLine(false);
      captions = true;
      subtitles();
      finish();
    };
    player.onerror = fallback;
    player.src = 'assets/' + record.recording + (video ? '.mp4' : '.mp3');
    $('#world').append(player);
    player.play().catch(fallback);
  }
  playLine(true);
}
function reading(source) {
  const doc = evidence[source];
  return `<article class="paper ${source}"><div class="tag">${doc.date}</div><h2>${doc.title}</h2>
    ${doc.paragraphs.map(p => '<p>' + p.replace(/^(\d\d:\d\d · \w+) — /,'<b>$1</b>') + '</p>').join('')}</article>`;
}
function sourcePanel(source) {
  if (evidence[source]) return reading(source);
  if (source === 'camera') return `<article class="footage"><div class="feed">
    <video src="assets/gate.mp4" poster="assets/camera.png" muted playsinline autoplay></video>
    <span class="time">23:46</span><span class="cam">CAM 02</span></div>
    ${button(icon('replay') + 'Replay','video','glass')}</article>`;
  if (source === 'interview') return `<div class="actor"><div class="name">Maya</div>
    <div class="controls">${button(icon('replay')+'Interview','back','glass')}</div></div>`;
  return '<article class="dark notes"><div class="tag">WINTER STADIUM</div><h2>Case notes</h2>' + notes() + '</article>';
}
function notes() {
  const unlocked = [state.step >= 2,state.step >= 5,state.step >= 9,state.step >= 14];
  const collected = clues.filter((_,i)=>unlocked[i]);
  if (state.step > firstPuzzle) collected.push('The code for the blue case was ' + caseCode + '.');
  return collected.map(c=>'<p>'+icon('check')+c+'</p>').join('') || '<p>Complete the witness questions to collect your first clue.</p>';
}
function puzzleMedia(source) {
  const lock = source === 'lock';
  const media = lock ? `<div class="feed">
    <video id="signal" playsinline preload="auto" poster="assets/lock.jpg" src="assets/lock.mp4" aria-label="Case display"></video>
    </div>` : `<div class="dispatch">
      <div class="portrait"></div>
      <div><div class="tag">23:59 &nbsp; / &nbsp; VOICE MESSAGE</div><h2>Maya</h2></div>
    </div>
    <audio id="signal" preload="auto" src="assets/radio.mp3"></audio>
    <div class="saved-code">Case code <b>${caseCode}</b></div>`;
  return `<article class="dark transmission">
    ${media}
    <progress id="elapsed" aria-label="Playback position" value="0" max="1"></progress>
    <div class="controls">
      ${button(icon('play') + (lock ? 'Watch' : 'Listen'),'signal','glass')}
      ${button(icon('replay') + 'Replay','rewind','glass')}
      ${lock ? '' : button('Captions','transcript','glass')}
    </div>
    <p id="transcript" hidden>${lock ? 'Gloves 7 · Sledge 9 · Scarf 2 · Trophy 5 · Jacket 4' : radioMessage}</p>
  </article>`;
}
function puzzle(item) {
  stage.innerHTML = puzzleMedia(item.source) + `<article class="quiz puzzle">
    <div class="tag">Clock Tower &nbsp; / &nbsp; ${item.title}</div>
    <h2>${item.question}</h2><p>${item.instruction}</p>
    <div class="entry"><output id="sequence" aria-live="polite"></output>
      ${button('Undo','undo','undo')}</div>
    <div class="pad">${[...item.keys].map(digit => button(digit,'digit'+digit,'digit')).join('')}</div>
    ${button(item.submit,'submit','primary')}
    <div id="feedback" aria-live="polite"></div></article>`;
  const signal = $('#signal');
  signal.muted = muted;
  signal.ontimeupdate = () => {
    if (signal.duration && signal.isConnected) $('#elapsed').value = signal.currentTime / signal.duration;
  };
  signal.onplay = () => { $('[data-action="signal"]').textContent = 'Pause'; };
  signal.onpause = () => {
    if (signal.isConnected) $('[data-action="signal"]').textContent = signal.ended ? 'Play' : 'Resume';
  };
  signal.onerror = () => { if (signal.isConnected) $('#transcript').hidden = false; };
  syncTranscript();
  updatePad();
}
function syncTranscript() {
  const toggle = $('[data-action="transcript"]');
  if (!toggle) return;
  $('#transcript').hidden = !(captions || muted || $('#signal').error);
  toggle.setAttribute('aria-pressed',String(!$('#transcript').hidden));
}
function playSignal(restart) {
  const signal = $('#signal');
  if (!restart && !signal.paused) return signal.pause();
  if (restart || signal.ended) signal.currentTime = 0;
  signal.play().catch(() => {
    if (signal.isConnected && signal.error) $('#transcript').hidden = false;
  });
}
function updatePad() {
  const value = state.draft || '';
  $('#sequence').textContent = value.padEnd(3,'–').split('').join(' ');
  $('[data-action="undo"]').disabled = !value.length;
  $('[data-action="submit"]').disabled = value.length !== 3;
  document.querySelectorAll('.digit').forEach(el => { el.disabled = value.length === 3; });
  const item = tasks[state.step];
  if (state.answers[state.step] !== undefined) {
    $('#feedback').innerHTML = '<p>Try again. ' + item.reason + '</p>';
  }
}
function editSequence(digit) {
  const value = state.draft || '';
  if (digit && value.length >= 3) return;
  state.draft = digit ? value + digit : value.slice(0,-1);
  save();
  updatePad();
  if ($('#signal').paused) chime([digit ? 540 + Number(digit)*35 : 330]);
}
function submitSequence() {
  const item = tasks[state.step];
  if (state.draft?.length !== 3) return;
  // Keep the first attempt for the teacher, even after a successful retry.
  state.answers[state.step] ??= state.draft;
  const solved = state.draft === item.correct;
  state.draft = '';
  $('#signal').pause();
  if (solved) {
    if (item.source === 'lock') chime([523,659,784]);
    nextTask();
  } else {
    save();
    chime([330,247]);
    updatePad();
  }
}
function task() {
  const item = tasks[state.step];
  if (!item) return go('results');
  frame(item.source);
  if (item.keys) return puzzle(item);
  stage.innerHTML = sourcePanel(item.source) + `<article class="quiz">
    <div class="progress"><i style="width:${100 * state.step/tasks.length}%"></i></div>
    <div class="tag">${item.title} &nbsp; / &nbsp; ${item.index+1} of ${item.size}</div>
    <h2>${item.question}</h2>
    ${item.options.map((answer,i) => button('<span>'+ 'ABC'[i] + '</span>' + answer,'pick'+i,'option')).join('')}
    <div id="feedback" aria-live="polite"></div></article>`;
  if (state.answers[state.step] !== undefined) feedback(false);
}
function feedback(automatic) {
  const item = tasks[state.step];
  const choice = state.answers[state.step];
  const right = choice === item.correct;
  document.querySelectorAll('.option').forEach((el,i) => {
    el.disabled = true;
    if (i === item.correct) el.classList.add('correct');
    else if (i === choice) el.classList.add('incorrect');
  });
  const label = state.step === firstPuzzle - 1 ? 'Enter the tower' : 'Continue';
  $('#feedback').innerHTML = right && automatic ? '<strong>Correct!</strong>' :
    '<p>' + item.reason + '</p>' + next(label,'next');
  if (automatic) {
    chime(right ? [659,988] : [330,247]);
    if (right) advance = setTimeout(nextTask,1050);
  }
}
function nextTask() {
  clearTimeout(advance);
  state.step++;
  go(state.step === tasks.length ? 'results':'task');
}
function results() {
  frame('results');
  $('#tower').style.setProperty('--restart', midnight + 's');
  celebrationStart = performance.now();
  fireworks.currentTime = 0;
  fireworks.muted = muted;
  fireworks.play().catch(() => {
    // Keep the visual celebration running when audio playback is unavailable.
  });
  const errors = tasks.filter((t,i) => t.correct !== state.answers[i]);
  stage.innerHTML = `<article class="dark results"><div class="tag">CLOCK TOWER &nbsp; / &nbsp; CASE CLOSED</div>
    <h2>${tasks.length-errors.length} / ${tasks.length} correct</h2>
    <p>The case is open and the clock is ticking again. Just in time for New Year!</p>
    <div class="speaking"><b>Tell your partner</b><br>Why did the jacket fool the witnesses? Use a clue from Maya and a clue from the chat.</div>
    ${errors.length ? button('Review mistakes ('+errors.length+')','review','glass') : ''}
    ${button('Play again','reset','primary')}</article>`;
}
function go(page) {
  state.page = page;
  save();
  ({brief,talk,task,results})[page]();
}
function modal(action) {
  if (advance) {
    clearTimeout(advance);
    if ($('#feedback') && state.answers[state.step] !== undefined) feedback(false);
  }
  let content = '<h2>Case notes</h2>' + notes();
  if (action === 'reset') content = '<h2>Start again?</h2><p>This will clear your saved answers for this case.</p>' + button('Start again','clear');
  if (action === 'review') content = '<h2>Review mistakes</h2>' + tasks.map((t,i) =>
    t.correct === state.answers[i] ? '' : '<section><b>' + t.question + '</b><p class="wrong">' +
    (t.keys ? Number(state.answers[i]) : t.options[state.answers[i]]) + '</p><strong>' +
    (t.keys ? t.correct : t.options[t.correct]) + '</strong><p>' + t.reason + '</p></section>').join('');
  journal.innerHTML = '<div class="notes">' + content + '</div>' + button('Close','close','glass');
  journal.showModal();
  journal.scrollTop = 0;
}
const actions = {
  resume: () => {
    if (state.page !== 'results') chime([440,660,880]);
    go(state.page);
  },
  home, meet: () => go('talk'), back: () => go('talk'), start: () => go('task'),
  repeat: () => speak(currentLine.id),
  signal: () => playSignal(false),
  rewind: () => playSignal(true),
  transcript: () => { captions = !captions; syncTranscript(); },
  undo: () => editSequence(''),
  submit: submitSequence,
  cc: () => { captions = !captions; subtitles(); },
  video: () => { const clip = $('.feed video'); clip.currentTime = 0; clip.play().catch(()=>{}); },
  next: nextTask, close: () => journal.close(),
  clear: () => { journal.close(); state = emptyCase(); go('brief'); }
};
document.addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  if (action.startsWith('digit')) return editSequence(action.at(-1));
  if (action.startsWith('ask')) return speak(Number(action.at(-1)));
  if (action.startsWith('pick')) {
    if (state.answers[state.step] !== undefined) return;
    state.answers.push(Number(action.at(-1)));
    save();
    feedback(true);
  } else if (actions[action]) actions[action]();
  else modal(action);
});
$('#sound').innerHTML = icon('sound');
$('#sound').onclick = () => {
  muted = !muted;
  fireworks.muted = muted;
  if (voice) voice.muted = muted;
  if ($('#signal')) $('#signal').muted = muted;
  syncTranscript();
  $('#sound').innerHTML = icon(muted ? 'mute':'sound');
  $('#sound').title = muted ? 'Unmute':'Mute';
  $('#sound').setAttribute('aria-label',$('#sound').title);
  subtitles();
};
$('#screen').innerHTML = icon('expand');
$('#screen').hidden = !document.fullscreenEnabled;
$('#screen').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
home();

const canvas = $('#weather');
const paint = canvas.getContext('2d');
const flakes = Array.from({length:145},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.9+.45}));
function drawFireworks(elapsed) {
  const narrow = innerWidth <= 760;
  const size = Math.min(innerWidth,innerHeight);
  paint.save();
  paint.globalCompositeOperation = 'lighter';
  for (const [index,burst] of bursts.entries()) {
    const age = elapsed - burst.time;
    if (age < -.93 || age > 1.85) continue;
    const x = innerWidth * (narrow ? [.23,.85,.39,.16,.82][index] : burst.x);
    const y = narrow ? 78 + innerHeight * burst.y * .48 : innerHeight * burst.y;
    const radius = size * (narrow ? .18 : .15);
    if (age < 0) {
      const rise = -age / .93;
      paint.fillStyle = 'rgba(190,246,255,.8)';
      paint.fillRect(x - rise * 14,y + rise * rise * radius * 2,2,6);
      continue;
    }
    const expansion = 1 - Math.exp(-age * 3);
    for (let i=0;i<96;i++) {
      const angle = i * 2.4;
      const distance = radius * (.66 + .33 * Math.sin(i*17)) * expansion;
      const sparkX = x + Math.cos(angle) * distance;
      const sparkY = y + Math.sin(angle) * distance + age * age * size * .044;
      const alpha = (1 - age / 1.85) * (.8 + .2 * Math.cos(i + age*18));
      paint.fillStyle = `hsla(${burst.hue + i%24},100%,77%,${alpha})`;
      paint.fillRect(sparkX,sparkY,2.4,2.4);
    }
  }
  paint.restore();
}
function snow(time) {
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  paint.clearRect(0,0,canvas.width,canvas.height);
  for (const flake of flakes) {
    const x = flake.x*innerWidth + Math.sin(time*.0006+flake.y*40)*22;
    const y = (flake.y*innerHeight + time*.022*flake.r) % innerHeight;
    paint.fillStyle = 'rgba(230,249,255,' + (.18+flake.r*.18) + ')';
    paint.beginPath();
    paint.arc(x,y,flake.r,0,Math.PI*2);
    paint.fill();
  }
  if (celebrationStart) drawFireworks((time - celebrationStart) / 1000);
  requestAnimationFrame(snow);
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(snow);
