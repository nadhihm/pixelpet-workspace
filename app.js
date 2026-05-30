/* ==========================================================================
   PIXELPET WORKSPACE - CORE JAVASCRIPT ENGINE
   State Tamagotchi, Audio Synthesizer, Timer Strict Mode, & Notepad Draggable
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // 1. STATE MANAGEMENT & LOCAL STORAGE
  // ==========================================
  const state = {
    // Coins carrot currency
    carrotCoins: parseInt(localStorage.getItem('pixelpet_carrot_coins')) || 0,
    
    // Pomodoro Timer
    timerSeconds: 25 * 60,
    timerMaxSeconds: 25 * 60,
    timerInterval: null,
    timerRunning: false,
    timerMode: 'work', // 'work', 'short', 'long'
    strictMode: false,
    
    // Pixel Pet
    activePet: localStorage.getItem('pixelpet_active_pet') || 'bunny',
    petHunger: parseInt(localStorage.getItem('pixelpet_hunger')) || 85,
    petLove: parseInt(localStorage.getItem('pixelpet_love')) || 75,
    petEnergy: parseInt(localStorage.getItem('pixelpet_energy')) || 90,
    petState: 'idle', // 'idle', 'eating', 'sleeping', 'crying'
    
    // Active UI Theme
    activeTheme: localStorage.getItem('pixelpet_theme') || 'theme-lofi',
    
    // Panels Positions
    panels: {}
  };

  // Web Audio Context for synthesizer
  let audioCtx = null;
  
  // Synthesizer Audio Nodes
  let noiseNode = null; // for rain
  let rainGain = null;
  let fireplaceNode = null; // for crackle
  let fireplaceGain = null;
  let windOsc = null; // for wind
  let windGain = null;

  // Lofi Music elements
  const lofiAudioStream = document.getElementById('audio-lofi-beats');
  let lofiPlaying = false;

  // ==========================================
  // 2. DOM ELEMENTS SELECTORS
  // ==========================================
  const carrotCoinCount = document.getElementById('carrot-coin-count');
  const strictModeBadge = document.getElementById('strict-mode-badge');
  const themeLampGlow = document.getElementById('theme-lamp-glow');
  const deskSandbox = document.getElementById('desk-sandbox-canvas');
  
  // Timer Elements
  const clockMinutes = document.getElementById('clock-minutes');
  const clockSeconds = document.getElementById('clock-seconds');
  const btnTimerToggle = document.getElementById('btn-timer-toggle');
  const btnTimerReset = document.getElementById('btn-timer-reset');
  const strictModeCheckbox = document.getElementById('strict-mode-checkbox');
  const timerProgressRing = document.getElementById('timer-progress-ring');
  
  // Pet Elements
  const petSvgContainer = document.getElementById('active-pet-svg-container');
  const petBubbleBalloon = document.getElementById('pet-bubble-balloon');
  const petParticles = document.getElementById('pet-particles');
  const barHunger = document.getElementById('bar-hunger');
  const barLove = document.getElementById('bar-love');
  const barEnergy = document.getElementById('bar-energy');
  const valHunger = document.getElementById('val-hunger');
  const valLove = document.getElementById('val-love');
  const valEnergy = document.getElementById('val-energy');
  const btnPetFeed = document.getElementById('btn-pet-feed');
  const btnPetTouch = document.getElementById('btn-pet-touch');
  const btnPetSleep = document.getElementById('btn-pet-sleep');
  
  // Audio Mixer Elements
  const btnLofiPlay = document.getElementById('btn-lofi-play');
  const lofiTrackName = document.getElementById('lofi-track-name');
  const sliderLofiVolume = document.getElementById('slider-lofi-volume');
  const sliderRainVolume = document.getElementById('slider-rain-volume');
  const sliderFireVolume = document.getElementById('slider-fire-volume');
  const sliderWindVolume = document.getElementById('slider-wind-volume');
  
  // Settings & Themes Elements
  const petHatchButtons = document.querySelectorAll('.pet-hatch-btn');
  const themeButtons = document.querySelectorAll('.theme-btn');
  
  // Dock Actions & Notes elements
  const btnAddNote = document.getElementById('btn-add-note');
  const btnDeployWorkspace = document.getElementById('btn-deploy-workspace');
  const stickyNotesLayer = document.getElementById('sticky-notes-layer');

  // ==========================================
  // 3. PERSISTENCE HELPERS
  // ==========================================
  const saveState = () => {
    localStorage.setItem('pixelpet_carrot_coins', state.carrotCoins);
    localStorage.setItem('pixelpet_active_pet', state.activePet);
    localStorage.setItem('pixelpet_hunger', state.petHunger);
    localStorage.setItem('pixelpet_love', state.petLove);
    localStorage.setItem('pixelpet_energy', state.petEnergy);
    localStorage.setItem('pixelpet_theme', state.activeTheme);
  };

  const updateCarrotDisplay = () => {
    carrotCoinCount.textContent = state.carrotCoins;
    saveState();
  };

  // ==========================================
  // 4. WEB AUDIO SYNTHESIZER (Nature sound effects)
  // ==========================================
  const initAudioCtx = () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  };

  // Dynamic Audio alarm synth (for Timer and Strict Lock warnings)
  const playAlertSynth = (type = 'success') => {
    initAudioCtx();
    if (!audioCtx) return;
    
    const now = audioCtx.currentTime;
    
    if (type === 'success') {
      // Warm upbeat ding beep (success Pomodoro reward)
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc1.frequency.setValueAtTime(523.25, now); // C5
      osc1.frequency.setValueAtTime(659.25, now + 0.1); // E5
      osc1.frequency.setValueAtTime(783.99, now + 0.2); // G5
      
      osc2.frequency.setValueAtTime(1046.50, now + 0.2); // C6
      
      osc1.type = 'triangle';
      osc2.type = 'sine';
      
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      
      osc1.start(now);
      osc2.start(now + 0.2);
      osc1.stop(now + 0.5);
      osc2.stop(now + 0.5);
    } 
    else if (type === 'alarm') {
      // Piercing Y2K classic glitch beep (Strict Lock failure warning)
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.type = 'sawtooth';
      
      // Rapid pulse frequency sweep
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.linearRampToValueAtTime(300, now + 0.15);
      osc.frequency.setValueAtTime(1200, now + 0.15);
      osc.frequency.linearRampToValueAtTime(300, now + 0.3);
      
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.35);
      
      osc.start(now);
      osc.stop(now + 0.35);
    }
  };

  // 4.1 SYNTHESIZE RAIN SOUNDS
  const startRainSynth = () => {
    initAudioCtx();
    if (!audioCtx) return;
    
    // Create Rain Audio Node buffer
    const bufferSize = audioCtx.sampleRate * 2;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1; // White noise
    }
    
    noiseNode = audioCtx.createBufferSource();
    noiseNode.buffer = noiseBuffer;
    noiseNode.loop = true;
    
    // Lowpass filter for muffled cozy rain rintik rintik
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, audioCtx.currentTime);
    
    rainGain = audioCtx.createGain();
    rainGain.gain.setValueAtTime(0, audioCtx.currentTime); // start silent
    
    noiseNode.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(audioCtx.destination);
    
    noiseNode.start(0);
  };

  // 4.2 SYNTHESIZE FIREPLACE CRACKLES
  const startFireplaceSynth = () => {
    initAudioCtx();
    if (!audioCtx) return;
    
    // Pink noise buffer (for steady warm fireplace hum)
    const bufferSize = audioCtx.sampleRate * 2;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    let b0, b1, b2, b3, b4, b5, b6;
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0;
    
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Pink noise filtering approximation
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      output[i] *= 0.11; // normalise
      b6 = white * 0.115926;
    }
    
    fireplaceNode = audioCtx.createBufferSource();
    fireplaceNode.buffer = noiseBuffer;
    fireplaceNode.loop = true;
    
    // Lowpass cozy fireplace hum
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, audioCtx.currentTime);
    
    fireplaceGain = audioCtx.createGain();
    fireplaceGain.gain.setValueAtTime(0, audioCtx.currentTime);
    
    fireplaceNode.connect(filter);
    filter.connect(fireplaceGain);
    fireplaceGain.connect(audioCtx.destination);
    
    fireplaceNode.start(0);

    // Periodic quick high crackle sparks
    setInterval(() => {
      if (state.timerRunning || parseFloat(sliderFireVolume.value) > 0) {
        triggerCrackleSpark();
      }
    }, 450);
  };

  const triggerCrackleSpark = () => {
    const vol = parseFloat(sliderFireVolume.value);
    if (vol <= 0 || !audioCtx) return;
    
    // Randomize crackle chance to make it sound natural and organic
    if (Math.random() > 0.45) return;
    
    const now = audioCtx.currentTime;
    
    // Click synthesizer
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(20 + Math.random() * 80, now); // low wood crackle pop
    
    // Extremely quick fade
    gain.gain.setValueAtTime(0.01 * vol * (0.5 + Math.random() * 0.5), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.01 + Math.random() * 0.02);
    
    osc.start(now);
    osc.stop(now + 0.03);
  };

  // 4.3 SYNTHESIZE NIGHT GUSTY WIND
  const startWindSynth = () => {
    initAudioCtx();
    if (!audioCtx) return;
    
    // Create oscillator for sweeping whistling wind
    windOsc = audioCtx.createOscillator();
    windOsc.type = 'sine';
    windOsc.frequency.setValueAtTime(110, audioCtx.currentTime); // very low bass base
    
    windGain = audioCtx.createGain();
    windGain.gain.setValueAtTime(0, audioCtx.currentTime);
    
    // Whistle Biquad Bandpass filter to make it sound airy
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(3.0, audioCtx.currentTime);
    filter.frequency.setValueAtTime(250, audioCtx.currentTime);
    
    // Pink noise buffer source for wind texture
    const bufferSize = audioCtx.sampleRate * 2;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    
    // Connect nodes
    noise.connect(filter);
    filter.connect(windGain);
    windGain.connect(audioCtx.destination);
    
    noise.start(0);
    
    // Periodically sweep the wind bandpass center frequency to simulate gusts
    setInterval(() => {
      const vol = parseFloat(sliderWindVolume.value);
      if (vol <= 0 || !audioCtx) return;
      
      const now = audioCtx.currentTime;
      const targetFreq = 180 + Math.random() * 450; // gusting whistling frequencies
      const duration = 2.0 + Math.random() * 3.0; // gust duration
      
      filter.frequency.exponentialRampToValueAtTime(targetFreq, now + duration);
    }, 3000);
  };

  // Initialize synth systems
  const startAllSynths = () => {
    try {
      startRainSynth();
      startFireplaceSynth();
      startWindSynth();
    } catch (e) {
      console.warn("Synth system failed to start:", e);
    }
  };

  // ==========================================
  // 5. LOFI PLAYER INTERFACING
  // ==========================================
  btnLofiPlay.addEventListener('click', () => {
    initAudioCtx();
    if (!lofiPlaying) {
      lofiAudioStream.play().then(() => {
        lofiPlaying = true;
        btnLofiPlay.innerHTML = '<i class="fa-solid fa-pause"></i>';
        btnLofiPlay.style.background = 'var(--secondary)';
        btnLofiPlay.style.boxShadow = '0 0 15px var(--secondary)';
        lofiTrackName.textContent = 'Cozy Lofi Chill Beat Loop';
        // Match slider volume
        lofiAudioStream.volume = parseFloat(sliderLofiVolume.value);
      }).catch(err => {
        console.error("Lofi play error:", err);
      });
    } else {
      lofiAudioStream.pause();
      lofiPlaying = false;
      btnLofiPlay.innerHTML = '<i class="fa-solid fa-play"></i>';
      btnLofiPlay.style.background = 'var(--primary)';
      btnLofiPlay.style.boxShadow = '0 4px 10px rgba(var(--primary-rgb), 0.3)';
      lofiTrackName.textContent = 'Chill Lofi Beats Loop (Paused)';
    }
  });

  sliderLofiVolume.addEventListener('input', (e) => {
    lofiAudioStream.volume = parseFloat(e.target.value);
  });

  // Ambient Sounds Volume sliders mapping
  sliderRainVolume.addEventListener('input', (e) => {
    initAudioCtx();
    const val = parseFloat(e.target.value);
    
    // Auto-activate rain drops visual when rain slider is turned on!
    const rainWindowEffect = document.getElementById('rain-window-effect');
    if (val > 0) {
      rainWindowEffect.classList.add('active');
    } else {
      rainWindowEffect.classList.remove('active');
    }
    
    if (rainGain) {
      rainGain.gain.linearRampToValueAtTime(val * 0.45, audioCtx.currentTime + 0.1);
    }
  });

  sliderFireVolume.addEventListener('input', (e) => {
    initAudioCtx();
    const val = parseFloat(e.target.value);
    if (fireplaceGain) {
      fireplaceGain.gain.linearRampToValueAtTime(val * 0.35, audioCtx.currentTime + 0.1);
    }
  });

  sliderWindVolume.addEventListener('input', (e) => {
    initAudioCtx();
    const val = parseFloat(e.target.value);
    if (windGain) {
      windGain.gain.linearRampToValueAtTime(val * 0.25, audioCtx.currentTime + 0.1);
    }
  });

  // ==========================================
  // 6. POMODORO TIMER SYSTEM
  // ==========================================
  const updateTimerDisplay = () => {
    const min = Math.floor(state.timerSeconds / 60);
    const sec = state.timerSeconds % 60;
    
    clockMinutes.textContent = String(min).padStart(2, '0');
    clockSeconds.textContent = String(sec).padStart(2, '0');
    
    // Circular Progress Ring calculation
    // Max radius 96, Circumference = 2 * Math.PI * 96 = 603.18
    const maxOffset = 603.18;
    const progress = state.timerSeconds / state.timerMaxSeconds;
    timerProgressRing.style.strokeDasharray = `${maxOffset}`;
    timerProgressRing.style.strokeDashoffset = `${maxOffset - (progress * maxOffset)}`;
  };

  const toggleTimer = () => {
    initAudioCtx();
    if (state.timerRunning) {
      // Pause
      clearInterval(state.timerInterval);
      state.timerRunning = false;
      btnTimerToggle.innerHTML = '<i class="fa-solid fa-play"></i> START';
      btnTimerToggle.classList.add('pulse-btn');
      playBeepSynth(440, 0.1);
    } else {
      // Start
      state.timerRunning = true;
      btnTimerToggle.innerHTML = '<i class="fa-solid fa-pause"></i> PAUSE';
      btnTimerToggle.classList.remove('pulse-btn');
      playBeepSynth(660, 0.1);
      
      state.timerInterval = setInterval(() => {
        if (state.timerSeconds > 0) {
          state.timerSeconds--;
          
          // Gradually drain pet status bar metrics over timer cycles to emulate active companion gameplay
          if (state.timerSeconds % 120 === 0) {
            adjustPetMetric('hunger', -1);
            adjustPetMetric('energy', -0.5);
            adjustPetMetric('love', -0.3);
          }
          
          updateTimerDisplay();
        } else {
          // Timer Selesai!
          handleTimerCompletion();
        }
      }, 1000);
    }
  };

  const resetTimer = () => {
    clearInterval(state.timerInterval);
    state.timerRunning = false;
    
    let minutes = 25;
    if (state.timerMode === 'short') minutes = 5;
    else if (state.timerMode === 'long') minutes = 15;
    
    state.timerSeconds = minutes * 60;
    state.timerMaxSeconds = minutes * 60;
    
    btnTimerToggle.innerHTML = '<i class="fa-solid fa-play"></i> START';
    btnTimerToggle.classList.add('pulse-btn');
    
    updateTimerDisplay();
    playBeepSynth(520, 0.1);
  };

  const handleTimerCompletion = () => {
    clearInterval(state.timerInterval);
    state.timerRunning = false;
    btnTimerToggle.innerHTML = '<i class="fa-solid fa-play"></i> START';
    btnTimerToggle.classList.add('pulse-btn');
    
    playAlertSynth('success');
    
    if (state.timerMode === 'work') {
      // Reward koin wortel!
      state.carrotCoins += 5;
      updateCarrotDisplay();
      
      triggerHeartsAnimation();
      
      // Let pet congratulate user
      triggerPetBubble("Hebat! Sesi fokus selesai. Ini 🥕5 Wortel untukmu!");
      adjustPetMetric('love', 10);
      adjustPetMetric('energy', -15);
      
      // Switch to short break automatically
      switchTimerMode('short');
    } else {
      // Break over, switch to work
      triggerPetBubble("Ayo kembali belajar biar aku tetap sehat! 🥕");
      switchTimerMode('work');
    }
  };

  const switchTimerMode = (mode) => {
    state.timerMode = mode;
    document.querySelectorAll('.mode-select-btn').forEach(btn => {
      if (btn.dataset.mode === mode) btn.classList.add('active');
      else btn.classList.remove('active');
    });
    resetTimer();
  };

  const playBeepSynth = (freq, duration) => {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + duration);
  };

  // ==========================================
  // 7. STRICT FOCUS LOCK (anti-distraction logic!)
  // ==========================================
  
  strictModeCheckbox.addEventListener('change', (e) => {
    state.strictMode = e.target.checked;
    
    if (state.strictMode) {
      strictModeBadge.classList.remove('hidden');
      playBeepSynth(700, 0.15);
      
      // Cozy alert warning bubble
      triggerPetBubble("Hati-hati! Strict Mode aktif. Jangan tinggalkan aku ya! 🐰🔒");
    } else {
      strictModeBadge.classList.add('hidden');
      playBeepSynth(400, 0.1);
    }
  });

  // Listen to Page Visibility API
  document.addEventListener('visibilitychange', () => {
    // If strict mode is ON, timer is running, and user leaves work tab
    if (document.visibilityState === 'hidden' && state.strictMode && state.timerRunning && state.timerMode === 'work') {
      
      // PUNISH USER DRAMATICALLY!
      // 1. Pause timer
      clearInterval(state.timerInterval);
      state.timerRunning = false;
      btnTimerToggle.innerHTML = '<i class="fa-solid fa-play"></i> START';
      btnTimerToggle.classList.add('pulse-btn');
      
      // 2. Play warning alarm screech
      playAlertSynth('alarm');
      
      // 3. Deduct coins penalty
      const coinLoss = 5;
      state.carrotCoins = Math.max(0, state.carrotCoins - coinLoss);
      updateCarrotDisplay();
      
      // 4. Force pet to CRY animation
      setPetBehaviorState('crying');
      
      // 5. Trigger air teardrops
      triggerTeardropsAnimation(true);
      
      // 6. Show strict bubble notification
      triggerPetBubble(`Kamu ninggalin aku! Aku nangis nih... Wortelmu ilang 🥕${coinLoss}!`);
      
      // 7. Hurt pet love status
      adjustPetMetric('love', -20);
      adjustPetMetric('hunger', -5);
      
      console.warn("Strict Mode violation caught! Pet penalized.");
    }
  });

  // ==========================================
  // 8. INTERACTIVE PIXEL PET ENGINE (Tamagotchi)
  // ==========================================
  
  // Vector SVG Drawings databases for pets
  const petSVGs = {
    // 8.1 PIXEL BUNNY (🐰)
    bunny: {
      idle: `
        <svg viewBox="0 0 100 100" class="pet-idle">
          <!-- Ears -->
          <rect x="35" y="10" width="10" height="25" fill="#ffffff" stroke="#22222b" stroke-width="4"/>
          <rect x="38" y="15" width="4" height="15" fill="#ffb7c5"/>
          
          <rect x="55" y="10" width="10" height="25" fill="#ffffff" stroke="#22222b" stroke-width="4"/>
          <rect x="58" y="15" width="4" height="15" fill="#ffb7c5"/>
          
          <!-- Body -->
          <rect x="25" y="45" width="50" height="40" rx="10" fill="#ffffff" stroke="#22222b" stroke-width="4"/>
          
          <!-- Cheeks -->
          <circle cx="35" cy="65" r="5" fill="#ffb7c5" opacity="0.6"/>
          <circle cx="65" cy="65" r="5" fill="#ffb7c5" opacity="0.6"/>
          
          <!-- Eyes -->
          <rect x="38" y="52" width="4" height="8" fill="#12121e"/>
          <rect x="58" y="52" width="4" height="8" fill="#12121e"/>
          
          <!-- Nose & Mouth -->
          <polygon points="50,60 48,57 52,57" fill="#ff4d6d"/>
          <path d="M47 64 Q50 66 53 64" stroke="#22222b" stroke-width="2" fill="none"/>
          
          <!-- Cute feet -->
          <rect x="32" y="82" width="10" height="8" rx="2" fill="#ffffff" stroke="#22222b" stroke-width="3"/>
          <rect x="58" y="82" width="10" height="8" rx="2" fill="#ffffff" stroke="#22222b" stroke-width="3"/>
        </svg>
      `,
      eating: `
        <svg viewBox="0 0 100 100" class="pet-eating">
          <rect x="30" y="15" width="10" height="22" fill="#ffffff" stroke="#22222b" stroke-width="4" transform="rotate(-10)"/>
          <rect x="60" y="12" width="10" height="22" fill="#ffffff" stroke="#22222b" stroke-width="4" transform="rotate(10)"/>
          <rect x="25" y="45" width="50" height="40" rx="8" fill="#ffffff" stroke="#22222b" stroke-width="4"/>
          <rect x="38" y="54" width="4" height="4" fill="#12121e"/>
          <rect x="58" y="54" width="4" height="4" fill="#12121e"/>
          
          <!-- Cheeks -->
          <circle cx="35" cy="65" r="5" fill="#ffb7c5" opacity="0.6"/>
          <circle cx="65" cy="65" r="5" fill="#ffb7c5" opacity="0.6"/>
          
          <!-- Munching mouth -->
          <rect x="47" y="62" width="6" height="6" fill="#ff4d6d" rx="2"/>
          
          <!-- Little carrot food holding in mouth -->
          <polygon points="44,65 30,55 35,52" fill="#ff9f1c"/>
          <line x1="32" y1="53" x2="28" y2="48" stroke="#00ff87" stroke-width="3"/>
          
          <rect x="32" y="82" width="10" height="8" fill="#ffffff" stroke="#22222b" stroke-width="3"/>
          <rect x="58" y="82" width="10" height="8" fill="#ffffff" stroke="#22222b" stroke-width="3"/>
        </svg>
      `,
      sleeping: `
        <svg viewBox="0 0 100 100" class="pet-sleeping">
          <rect x="35" y="25" width="10" height="15" fill="#d0d5e2" stroke="#22222b" stroke-width="3"/>
          <rect x="55" y="25" width="10" height="15" fill="#d0d5e2" stroke="#22222b" stroke-width="3"/>
          <rect x="25" y="50" width="50" height="35" rx="12" fill="#d0d5e2" stroke="#22222b" stroke-width="4"/>
          
          <!-- Closed sleeping curved eyes -->
          <path d="M35 58 Q40 62 43 58" stroke="#12121e" stroke-width="3" fill="none"/>
          <path d="M57 58 Q62 62 65 58" stroke="#12121e" stroke-width="3" fill="none"/>
          
          <polygon points="50,65 48,63 52,63" fill="#ffb7c5"/>
          <rect x="32" y="82" width="10" height="6" fill="#d0d5e2" stroke="#22222b" stroke-width="3"/>
          <rect x="58" y="82" width="10" height="6" fill="#d0d5e2" stroke="#22222b" stroke-width="3"/>
        </svg>
      `,
      crying: `
        <svg viewBox="0 0 100 100" class="pet-crying">
          <rect x="25" y="15" width="10" height="25" fill="#ffffff" stroke="#22222b" stroke-width="4" transform="rotate(-30 35 10)"/>
          <rect x="65" y="15" width="10" height="25" fill="#ffffff" stroke="#22222b" stroke-width="4" transform="rotate(30 55 10)"/>
          <rect x="25" y="45" width="50" height="40" rx="10" fill="#ffffff" stroke="#22222b" stroke-width="4"/>
          
          <!-- Crying eyes (glitched lines) -->
          <path d="M34 55 L42 55 M38 52 L38 58" stroke="#3b82f6" stroke-width="3"/>
          <path d="M58 55 L66 55 M62 52 L62 58" stroke="#3b82f6" stroke-width="3"/>
          
          <!-- Wide crying mouth -->
          <rect x="45" y="62" width="10" height="12" fill="#ff0844" rx="4" stroke="#000" stroke-width="2"/>
          
          <rect x="32" y="82" width="10" height="8" rx="2" fill="#ffffff" stroke="#22222b" stroke-width="3"/>
          <rect x="58" y="82" width="10" height="8" rx="2" fill="#ffffff" stroke="#22222b" stroke-width="3"/>
        </svg>
      `
    },
    // 8.2 PIXEL DINO (🦖)
    dino: {
      idle: `
        <svg viewBox="0 0 100 100" class="pet-idle">
          <!-- Spikes -->
          <rect x="20" y="32" width="10" height="10" fill="#ff9f1c" stroke="#22222b" stroke-width="3" transform="rotate(45)"/>
          <rect x="15" y="52" width="10" height="10" fill="#ff9f1c" stroke="#22222b" stroke-width="3" transform="rotate(45)"/>
          
          <!-- Body & Tail -->
          <path d="M12 75 Q15 90 30 82" stroke="#22222b" stroke-width="8" fill="none"/>
          <rect x="25" y="40" width="48" height="42" rx="12" fill="#66bb6a" stroke="#22222b" stroke-width="4"/>
          
          <!-- Head/Muzzle -->
          <rect x="42" y="25" width="38" height="25" rx="8" fill="#66bb6a" stroke="#22222b" stroke-width="4"/>
          
          <!-- Eye -->
          <rect x="62" y="32" width="5" height="7" fill="#12121e"/>
          
          <!-- Cute Cheek -->
          <circle cx="53" cy="40" r="4" fill="#ff4d6d" opacity="0.6"/>
          
          <!-- Little smile -->
          <path d="M68 45 Q72 45 74 42" stroke="#22222b" stroke-width="3" fill="none"/>
          
          <!-- Hands & Feet -->
          <rect x="62" y="58" width="10" height="6" rx="2" fill="#66bb6a" stroke="#22222b" stroke-width="3"/>
          <rect x="35" y="80" width="10" height="8" rx="2" fill="#66bb6a" stroke="#22222b" stroke-width="3"/>
          <rect x="55" y="80" width="10" height="8" rx="2" fill="#66bb6a" stroke="#22222b" stroke-width="3"/>
        </svg>
      `,
      eating: `
        <svg viewBox="0 0 100 100" class="pet-eating">
          <rect x="20" y="32" width="10" height="10" fill="#ff9f1c" stroke="#22222b" stroke-width="3" transform="rotate(45)"/>
          <rect x="15" y="52" width="10" height="10" fill="#ff9f1c" stroke="#22222b" stroke-width="3" transform="rotate(45)"/>
          <rect x="25" y="40" width="48" height="42" rx="12" fill="#66bb6a" stroke="#22222b" stroke-width="4"/>
          
          <!-- Head/Muzzle with big open chomping jaw -->
          <rect x="42" y="20" width="38" height="20" rx="4" fill="#66bb6a" stroke="#22222b" stroke-width="4"/>
          <rect x="46" y="35" width="34" height="12" rx="2" fill="#66bb6a" stroke="#22222b" stroke-width="4"/>
          
          <!-- Eye -->
          <rect x="62" y="27" width="5" height="5" fill="#12121e"/>
          
          <!-- Meat food piece in jaw -->
          <rect x="64" y="32" width="22" height="10" rx="3" fill="#ff4d6d" stroke="#000" stroke-width="2"/>
          <circle cx="70" cy="37" r="2" fill="#fff"/>
          
          <rect x="62" y="58" width="10" height="6" fill="#66bb6a" stroke="#22222b" stroke-width="3"/>
          <rect x="35" y="80" width="10" height="8" fill="#66bb6a" stroke="#22222b" stroke-width="3"/>
          <rect x="55" y="80" width="10" height="8" fill="#66bb6a" stroke="#22222b" stroke-width="3"/>
        </svg>
      `,
      sleeping: `
        <svg viewBox="0 0 100 100" class="pet-sleeping">
          <rect x="25" y="45" width="48" height="37" rx="12" fill="#81c784" stroke="#22222b" stroke-width="4"/>
          <rect x="38" y="30" width="35" height="22" rx="8" fill="#81c784" stroke="#22222b" stroke-width="4"/>
          
          <!-- Sleeping curved eye -->
          <path d="M56 38 Q61 41 64 38" stroke="#12121e" stroke-width="3" fill="none"/>
          
          <rect x="35" y="80" width="10" height="6" fill="#81c784" stroke="#22222b" stroke-width="3"/>
          <rect x="55" y="80" width="10" height="6" fill="#81c784" stroke="#22222b" stroke-width="3"/>
        </svg>
      `,
      crying: `
        <svg viewBox="0 0 100 100" class="pet-crying">
          <rect x="18" y="30" width="10" height="10" fill="#ff0844" stroke="#22222b" stroke-width="3" transform="rotate(45)"/>
          <rect x="25" y="40" width="48" height="42" rx="12" fill="#66bb6a" stroke="#22222b" stroke-width="4"/>
          
          <!-- Head -->
          <rect x="42" y="23" width="38" height="25" rx="8" fill="#66bb6a" stroke="#22222b" stroke-width="4"/>
          
          <!-- Sad teary eyes -->
          <path d="M56 32 L62 32 M59 29 L59 35" stroke="#3b82f6" stroke-width="3"/>
          <path d="M70 32 L76 32 M73 29 L73 35" stroke="#3b82f6" stroke-width="3"/>
          
          <!-- Open howling mouth -->
          <circle cx="65" cy="42" r="6" fill="#ff0844" stroke="#000" stroke-width="2"/>
          
          <rect x="35" y="80" width="10" height="8" fill="#66bb6a" stroke="#22222b" stroke-width="3"/>
          <rect x="55" y="80" width="10" height="8" fill="#66bb6a" stroke="#22222b" stroke-width="3"/>
        </svg>
      `
    },
    // 8.3 PIXEL CAT (🐱)
    cat: {
      idle: `
        <svg viewBox="0 0 100 100" class="pet-idle">
          <!-- Ears -->
          <polygon points="30,40 18,12 42,32" fill="#2d2d34" stroke="#22222b" stroke-width="4"/>
          <polygon points="26,35 20,18 34,30" fill="#ffb7c5"/>
          
          <polygon points="70,40 82,12 58,32" fill="#2d2d34" stroke="#22222b" stroke-width="4"/>
          <polygon points="74,35 80,18 66,30" fill="#ffb7c5"/>
          
          <!-- Tail -->
          <path d="M22 75 Q8 62 14 50" stroke="#22222b" stroke-width="7" fill="none"/>
          <path d="M22 75 Q8 62 14 50" stroke="#2d2d34" stroke-width="4" fill="none"/>
          
          <!-- Body -->
          <rect x="25" y="32" width="50" height="50" rx="15" fill="#2d2d34" stroke="#22222b" stroke-width="4"/>
          
          <!-- Glowing Yellow Collar & Bell -->
          <rect x="30" y="70" width="40" height="6" fill="#ffeb3b" rx="2" stroke="#22222b" stroke-width="2"/>
          <circle cx="50" cy="76" r="5" fill="#ff9f1c" stroke="#22222b" stroke-width="2"/>
          
          <!-- Eyes -->
          <rect x="38" y="48" width="5" height="7" rx="1" fill="#00ff87"/>
          <rect x="58" y="48" width="5" height="7" rx="1" fill="#00ff87"/>
          
          <!-- Nose & Whiskers -->
          <polygon points="50,56 48,54 52,54" fill="#ffb7c5"/>
          <line x1="32" y1="56" x2="20" y2="53" stroke="#22222b" stroke-width="2"/>
          <line x1="32" y1="60" x2="20" y2="62" stroke="#22222b" stroke-width="2"/>
          <line x1="68" y1="56" x2="80" y2="53" stroke="#22222b" stroke-width="2"/>
          <line x1="68" y1="60" x2="80" y2="62" stroke="#22222b" stroke-width="2"/>
          
          <!-- Feet -->
          <rect x="32" y="80" width="10" height="8" rx="2" fill="#2d2d34" stroke="#22222b" stroke-width="3"/>
          <rect x="58" y="80" width="10" height="8" rx="2" fill="#2d2d34" stroke="#22222b" stroke-width="3"/>
        </svg>
      `,
      eating: `
        <svg viewBox="0 0 100 100" class="pet-eating">
          <polygon points="30,40 18,12 42,32" fill="#2d2d34" stroke="#22222b" stroke-width="4"/>
          <polygon points="70,40 82,12 58,32" fill="#2d2d34" stroke="#22222b" stroke-width="4"/>
          <rect x="25" y="32" width="50" height="50" rx="15" fill="#2d2d34" stroke="#22222b" stroke-width="4"/>
          
          <!-- Closed chewing eyes -->
          <path d="M36 50 Q40 54 44 50" stroke="#fff" stroke-width="3.5" fill="none"/>
          <path d="M56 50 Q60 54 64 50" stroke="#fff" stroke-width="3.5" fill="none"/>
          
          <!-- Eating fish in mouth -->
          <path d="M42 62 Q50 50 64 62 L66 58" stroke="#00f2fe" stroke-width="4" fill="none"/>
          <polygon points="36,62 30,58 30,66" fill="#00f2fe"/>
          
          <rect x="32" y="80" width="10" height="8" fill="#2d2d34" stroke="#22222b" stroke-width="3"/>
          <rect x="58" y="80" width="10" height="8" fill="#2d2d34" stroke="#22222b" stroke-width="3"/>
        </svg>
      `,
      sleeping: `
        <svg viewBox="0 0 100 100" class="pet-sleeping">
          <rect x="25" y="45" width="50" height="40" rx="15" fill="#1e1e24" stroke="#22222b" stroke-width="4"/>
          
          <!-- Closed sleeping eyes -->
          <path d="M36 60 Q40 64 44 60" stroke="#8e8eaf" stroke-width="3" fill="none"/>
          <path d="M56 60 Q60 64 64 60" stroke="#8e8eaf" stroke-width="3" fill="none"/>
          
          <polygon points="50,66 48,64 52,64" fill="#ffb7c5"/>
          <line x1="32" y1="65" x2="20" y2="62" stroke="#22222b" stroke-width="2"/>
          <line x1="68" y1="65" x2="80" y2="62" stroke="#22222b" stroke-width="2"/>
        </svg>
      `,
      crying: `
        <svg viewBox="0 0 100 100" class="pet-crying">
          <polygon points="28,42 14,16 38,36" fill="#2d2d34" stroke="#22222b" stroke-width="4"/>
          <polygon points="72,42 86,16 62,36" fill="#2d2d34" stroke="#22222b" stroke-width="4"/>
          
          <rect x="25" y="32" width="50" height="50" rx="15" fill="#2d2d34" stroke="#22222b" stroke-width="4"/>
          
          <!-- Crying eyes -->
          <path d="M35 52 L43 52 M39 49 L39 55" stroke="#3b82f6" stroke-width="3"/>
          <path d="M57 52 L65 52 M61 49 L61 55" stroke="#3b82f6" stroke-width="3"/>
          
          <!-- Cry howling cat mouth -->
          <rect x="46" y="60" width="8" height="10" rx="3" fill="#ff0844" stroke="#000" stroke-width="2"/>
          
          <rect x="32" y="80" width="10" height="8" rx="2" fill="#2d2d34" stroke="#22222b" stroke-width="3"/>
          <rect x="58" y="80" width="10" height="8" rx="2" fill="#2d2d34" stroke="#22222b" stroke-width="3"/>
        </svg>
      `
    }
  };

  // Render SVG content inside viewport
  const updatePetSVGDisplay = () => {
    const petType = state.activePet;
    const petAnimState = state.petState;
    
    // Inject respective SVG markup based on dynamic state
    petSvgContainer.innerHTML = petSVGs[petType][petAnimState];
    saveState();
  };

  // Adjust specific status bar metrics
  const adjustPetMetric = (type, amount) => {
    if (state.petState === 'sleeping' && type !== 'energy') {
      // While sleeping, hunger and happiness drain much slower!
      amount = amount * 0.15;
    }
    
    if (type === 'hunger') {
      state.petHunger = Math.max(0, Math.min(100, state.petHunger + amount));
      barHunger.style.width = `${state.petHunger}%`;
      valHunger.textContent = `${state.petHunger}%`;
    } 
    else if (type === 'love') {
      state.petLove = Math.max(0, Math.min(100, state.petLove + amount));
      barLove.style.width = `${state.petLove}%`;
      valLove.textContent = `${state.petLove}%`;
    } 
    else if (type === 'energy') {
      state.petEnergy = Math.max(0, Math.min(100, state.petEnergy + amount));
      barEnergy.style.width = `${state.petEnergy}%`;
      valEnergy.textContent = `${state.petEnergy}%`;
    }
    
    saveState();
  };

  // Trigger floating balloon bubble text above pet
  let bubbleTimeout = null;
  const triggerPetBubble = (text, duration = 4000) => {
    clearTimeout(bubbleTimeout);
    petBubbleBalloon.textContent = text;
    petBubbleBalloon.classList.remove('hidden');
    
    bubbleTimeout = setTimeout(() => {
      petBubbleBalloon.classList.add('hidden');
    }, duration);
  };

  const setPetBehaviorState = (newState) => {
    state.petState = newState;
    updatePetSVGDisplay();
  };

  // 8.4 FEED ACTION
  btnPetFeed.addEventListener('click', () => {
    initAudioCtx();
    if (state.petState === 'sleeping') {
      triggerPetBubble("Zzz... Aku lagi tidur, jangan dibangunin! 💤");
      return;
    }
    if (state.petState === 'crying') {
      triggerPetBubble("Aku lagi sedih gara-gara kamu ninggalin aku! 😭");
      return;
    }
    
    // Check carrot coin cost
    if (state.carrotCoins >= 1) {
      state.carrotCoins -= 1;
      updateCarrotDisplay();
      
      // Play chomp bite beep
      playBeepSynth(440, 0.08);
      setTimeout(() => playBeepSynth(560, 0.08), 100);
      
      setPetBehaviorState('eating');
      triggerPetBubble("Nyam nyam! Enak banget, makasih! 🥕😋");
      adjustPetMetric('hunger', 25);
      adjustPetMetric('love', 5);
      
      // Return to idle breathing after 2.5 seconds
      setTimeout(() => {
        if (state.petState === 'eating') {
          setPetBehaviorState('idle');
        }
      }, 2500);
    } else {
      triggerPetBubble("Koin wortelmu habis! Selesaikan sesi Pomodoro untuk cari koin! 🥕");
      playBeepSynth(280, 0.25);
    }
  });

  // 8.5 TOUCH/PET ACTION (with Hearts flying)
  btnPetTouch.addEventListener('click', () => {
    initAudioCtx();
    if (state.petState === 'sleeping') {
      triggerPetBubble("Zzz... Jangan diganggu, aku ngantuk! 💤");
      return;
    }
    
    // Play sweet bubble beep
    playBeepSynth(880, 0.06);
    setTimeout(() => playBeepSynth(1040, 0.08), 60);
    
    // Pet can recover from crying with cuddle!
    if (state.petState === 'crying') {
      setPetBehaviorState('idle');
      triggerTeardropsAnimation(false);
    }
    
    triggerPetBubble("Aww! Aku sayang kamu juga! ❤️");
    adjustPetMetric('love', 15);
    
    triggerHeartsAnimation();
  };

  // 8.6 SLEEP ACTION
  btnPetSleep.addEventListener('click', () => {
    initAudioCtx();
    
    if (state.petState === 'sleeping') {
      // Wake up pet
      setPetBehaviorState('idle');
      btnPetSleep.innerHTML = '<i class="fa-solid fa-moon"></i> Sleep 💤';
      triggerPetBubble("Hoammm... Aku bangun! Ayo mulai belajar lagi! ☀️");
      adjustPetMetric('energy', 10);
      
      // Stop ZZZ particles
      triggerSleepingParticles(false);
      playBeepSynth(660, 0.1);
    } else {
      // Sleep pet
      setPetBehaviorState('sleeping');
      btnPetSleep.innerHTML = '<i class="fa-solid fa-sun"></i> Wake Up';
      triggerPetBubble("Zzz... Selamat belajar, aku tidur dulu ya... 💤");
      
      // Trigger sleeping ZZZ particles
      triggerSleepingParticles(true);
      
      // Slowly restore energy periodic
      playBeepSynth(330, 0.2);
    }
  });

  // 8.7 PARTICLE SYSTEMS (hearts, zZZ, crying tears)
  
  const triggerHeartsAnimation = () => {
    const heartCount = 6;
    for (let i = 0; i < heartCount; i++) {
      const heart = document.createElement('div');
      heart.className = 'particle-heart';
      heart.innerHTML = '❤️';
      
      // Random coordinates and directions
      const dx = (Math.random() * 100 - 50) + 'px';
      const dy = -(50 + Math.random() * 80) + 'px';
      heart.style.setProperty('--dx', dx);
      heart.style.setProperty('--dy', dy);
      
      heart.style.left = '120px';
      heart.style.top = '70px';
      
      // Random delay
      heart.style.animationDelay = (Math.random() * 0.25) + 's';
      
      petParticles.appendChild(heart);
      
      // Remove particle from DOM
      setTimeout(() => heart.remove(), 1200);
    }
  };

  let sleepingInterval = null;
  const triggerSleepingParticles = (active) => {
    if (sleepingInterval) clearInterval(sleepingInterval);
    
    if (!active) return;
    
    sleepingInterval = setInterval(() => {
      if (state.petState !== 'sleeping') {
        clearInterval(sleepingInterval);
        return;
      }
      
      const zzz = document.createElement('div');
      zzz.className = 'particle-zzz';
      zzz.textContent = 'z';
      if (Math.random() > 0.5) zzz.textContent = 'Z';
      
      zzz.style.left = `${105 + Math.random() * 15}px`;
      zzz.style.top = '80px';
      
      petParticles.appendChild(zzz);
      setTimeout(() => zzz.remove(), 3000);
    }, 1200);
  };

  const triggerTeardropsAnimation = (active) => {
    // Clear previous tears
    const oldTears = petParticles.querySelectorAll('.particle-teardrop');
    oldTears.forEach(t => t.remove());
    
    if (!active) return;
    
    // Spawn left & right tear generators
    const tearLeft = document.createElement('div');
    tearLeft.className = 'particle-teardrop teardrop-left';
    
    const tearRight = document.createElement('div');
    tearRight.className = 'particle-teardrop teardrop-right';
    
    petParticles.appendChild(tearLeft);
    petParticles.appendChild(tearRight);
  };

  // Passive stats decay over time (Tamagotchi live loop)
  setInterval(() => {
    // Decay hunger & energy slowly
    adjustPetMetric('hunger', -0.5);
    
    if (state.petState === 'sleeping') {
      adjustPetMetric('energy', 2.0); // restore energy while sleeping
    } else {
      adjustPetMetric('energy', -0.3);
    }
    
    // If hunger or love hits critical zero, pet will cry!
    if ((state.petHunger <= 20 || state.petLove <= 20) && state.petState === 'idle') {
      setPetBehaviorState('crying');
      triggerTeardropsAnimation(true);
      triggerPetBubble("Aku kelaparan/kesepian! Tolong rawat aku... 😭💔");
    }
  }, 15000); // every 15 seconds

  // ==========================================
  // 9. THEME ENGINE SWITCHING
  // ==========================================
  const applyTheme = (themeName) => {
    // Reset body classes
    document.body.className = themeName;
    state.activeTheme = themeName;
    
    // Update theme selectors active highlight
    themeButtons.forEach(btn => {
      if (btn.dataset.theme === themeName) btn.classList.add('active');
      else btn.classList.remove('active');
    });

    // Update lamp glow colors dynamically
    if (themeName === 'theme-pink') {
      themeLampGlow.style.background = 'radial-gradient(circle, rgba(251, 111, 146, 0.25) 0%, rgba(0,0,0,0) 70%)';
    } else if (themeName === 'theme-cyber') {
      themeLampGlow.style.background = 'radial-gradient(circle, rgba(0, 255, 135, 0.2) 0%, rgba(0,0,0,0) 70%)';
    } else if (themeName === 'theme-matcha') {
      themeLampGlow.style.background = 'radial-gradient(circle, rgba(46, 125, 50, 0.15) 0%, rgba(0,0,0,0) 70%)';
    } else {
      themeLampGlow.style.background = ''; // Cozy Lofi default
    }
    
    saveState();
  };

  themeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      initAudioCtx();
      const theme = btn.dataset.theme;
      applyTheme(theme);
      playBeepSynth(700, 0.08);
    });
  });

  // Pet Selector Hatchery option bindings
  petHatchButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      initAudioCtx();
      const pet = btn.dataset.pet;
      state.activePet = pet;
      
      // Update hatchery panel active button
      petHatchButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      // Hatch animation sound
      playBeepSynth(520, 0.08);
      setTimeout(() => playBeepSynth(660, 0.08), 80);
      
      // Update SVG
      setPetBehaviorState('idle');
      triggerTeardropsAnimation(false);
      
      if (pet === 'bunny') triggerPetBubble("Halo! Aku Usagi si Kelinci Piksel, ayo fokus belajar! 🐰🥕");
      else if (pet === 'dino') triggerPetBubble("Rawrrr! Aku Rex si Dino Piksel, seneng nemenin kamu! 🦖🍖");
      else if (pet === 'cat') triggerPetBubble("Meow... Aku Neko si Kucing malas. Ngantuk nih... 🐱💤");
    });
  });

  // ==========================================
  // 10. DYNAMIC STICKY NOTES NOTEPAD
  // ==========================================
  
  // Note colors list
  const noteColors = ['neon-pink', 'neon-blue', 'neon-yellow'];
  
  const spawnNewStickyNote = (text = '', x = null, y = null, color = null) => {
    initAudioCtx();
    const note = document.createElement('div');
    
    // Choose random color if none specified
    const chosenColor = color || noteColors[Math.floor(Math.random() * noteColors.length)];
    note.className = `neon-sticky-note ${chosenColor}`;
    
    // Center positions or random slightly
    const pageX = x || (150 + Math.random() * 200);
    const pageY = y || (150 + Math.random() * 150);
    
    note.style.left = `${pageX}px`;
    note.style.top = `${pageY}px`;
    
    // Unique ID
    const noteId = `note-${Date.now()}-${Math.floor(Math.random() * 100)}`;
    note.id = noteId;
    
    note.dataset.x = pageX;
    note.dataset.y = pageY;
    note.dataset.color = chosenColor;

    // INJECT STICKY NOTE DOM MARKUP
    note.innerHTML = `
      <div class="note-drag-header">
        <span>MEMO NOTES</span>
        <button class="note-btn-delete" title="Hapus catatan"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <textarea class="note-textarea" placeholder="Tulis tugas belajar Anda di sini...">${text}</textarea>
    `;

    // DELETE EVENT
    note.querySelector('.note-btn-delete').addEventListener('click', (e) => {
      e.stopPropagation();
      note.remove();
      saveStickyNotesData();
      playBeepSynth(330, 0.1);
    });

    // Save notes text on typing
    const textarea = note.querySelector('.note-textarea');
    textarea.addEventListener('input', () => {
      saveStickyNotesData();
    });

    // DRAG INTERACTION FOR NOTES
    setupDraggablePanel(note, note.querySelector('.note-drag-header'));
    
    stickyNotesLayer.appendChild(note);
    saveStickyNotesData();
    
    playBeepSynth(800, 0.06);
  };

  const saveStickyNotesData = () => {
    const notesData = [];
    const notes = stickyNotesLayer.querySelectorAll('.neon-sticky-note');
    
    notes.forEach(note => {
      notesData.push({
        id: note.id,
        text: note.querySelector('.note-textarea').value,
        x: parseFloat(note.style.left),
        y: parseFloat(note.style.top),
        color: note.dataset.color
      });
    });
    
    localStorage.setItem('pixelpet_sticky_notes', JSON.stringify(notesData));
  };

  const loadStickyNotesData = () => {
    const saved = localStorage.getItem('pixelpet_sticky_notes');
    if (saved) {
      try {
        const notesData = JSON.parse(saved);
        notesData.forEach(data => {
          spawnNewStickyNote(data.text, data.x, data.y, data.color);
        });
      } catch (e) {
        console.error("Failed to parse sticky notes data:", e);
      }
    } else {
      // Spawn one welcome sticky note on first load
      spawnNewStickyNote("Selamat Datang di PixelPet Workspace! 🧸📝\n\n- Selesaikan timer 25 menit untuk koin 🥕!\n- Beri makan wortel peliharaanmu!\n- Aktifkan Strict Mode agar tetap fokus!", 140, 360, 'neon-blue');
    }
  };

  btnAddNote.addEventListener('click', () => {
    spawnNewStickyNote();
  });

  // ==========================================
  // 11. BULLETPROOF POINTER EVENTS DRAGGABLE PANELS
  // ==========================================
  
  const setupDraggablePanel = (panel, dragHandle) => {
    let isDragging = false;
    let startX = 0, startY = 0;
    let panelX = 0, panelY = 0;

    dragHandle.addEventListener('pointerdown', (e) => {
      initAudioCtx();
      
      isDragging = true;
      panel.classList.add('dragging');
      
      startX = e.clientX;
      startY = e.clientY;
      panelX = parseFloat(panel.style.left) || 0;
      panelY = parseFloat(panel.style.top) || 0;
      
      // Pull active panel to top
      const allPanels = document.querySelectorAll('.floating-panel, .neon-sticky-note');
      allPanels.forEach(p => p.style.zIndex = '10');
      panel.style.zIndex = '50';
      
      dragHandle.setPointerCapture(e.pointerId);
      e.stopPropagation();
    });

    dragHandle.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      
      let newX = panelX + dx;
      let newY = panelY + dy;
      
      // Bounded inside sandbox boundaries approximately
      const maxW = window.innerWidth - panel.offsetWidth - 20;
      const maxH = window.innerHeight - panel.offsetHeight - 20;
      
      newX = Math.max(10, Math.min(maxW, newX));
      newY = Math.max(80, Math.min(maxH, newY)); // bounded below header bar
      
      panel.style.left = `${newX}px`;
      panel.style.top = `${newY}px`;
      
      // Save panel position
      savePanelPosition(panel.id, newX, newY);
    });

    dragHandle.addEventListener('pointerup', (e) => {
      if (isDragging) {
        isDragging = false;
        panel.classList.remove('dragging');
        dragHandle.releasePointerCapture(e.pointerId);
        
        // Save sticky notes positions specifically if it's a note
        if (panel.classList.contains('neon-sticky-note')) {
          saveStickyNotesData();
        }
      }
    });
  };

  const savePanelPosition = (panelId, x, y) => {
    if (!panelId) return;
    state.panels[panelId] = { x, y };
    localStorage.setItem('pixelpet_panels_positions', JSON.stringify(state.panels));
  };

  const loadPanelsPositions = () => {
    const saved = localStorage.getItem('pixelpet_panels_positions');
    if (saved) {
      try {
        state.panels = JSON.parse(saved);
        Object.keys(state.panels).forEach(panelId => {
          const panel = document.getElementById(panelId);
          if (panel) {
            const pos = state.panels[panelId];
            
            // Adjust position in case user resized window
            const maxW = window.innerWidth - panel.offsetWidth - 20;
            const maxH = window.innerHeight - panel.offsetHeight - 20;
            const adjustedX = Math.max(10, Math.min(maxW, pos.x));
            const adjustedY = Math.max(80, Math.min(maxH, pos.y));
            
            panel.style.left = `${adjustedX}px`;
            panel.style.top = `${adjustedY}px`;
          }
        });
      } catch (e) {
        console.error("Failed to parse panels positions:", e);
      }
    }
  };

  // Initialize drag on floating widgets
  const initDraggableWidgets = () => {
    const widgets = [
      { p: document.getElementById('panel-pomodoro'), h: document.querySelector('#panel-pomodoro .panel-header') },
      { p: document.getElementById('panel-pet'), h: document.querySelector('#panel-pet .panel-header') },
      { p: document.getElementById('panel-audio'), h: document.querySelector('#panel-audio .panel-header') },
      { p: document.getElementById('panel-settings'), h: document.querySelector('#panel-settings .panel-header') }
    ];
    
    widgets.forEach(widget => {
      if (widget.p && widget.h) {
        setupDraggablePanel(widget.p, widget.h);
      }
    });
  };

  // ==========================================
  // 12. GITHUB DEPLOYMENT PANEL ROUTING
  // ==========================================
  btnDeployWorkspace.addEventListener('click', () => {
    initAudioCtx();
    playBeepSynth(600, 0.1);
    
    const userConfirm = confirm(
      'Apakah Anda ingin langsung mengunggah website ruang belajar "PixelPet Workspace" ini ke GitHub Anda agar bisa diakses online secara publik?'
    );
    
    if (userConfirm) {
      alert(
        'Deployment dimulai! Silakan sampaikan pesan "Deploy PixelPet ke GitHub" di chat asisten AI Anda untuk memulai proses upload otomatis secara instan!'
      );
    }
  });

  // ==========================================
  // 13. APP CORE INITIALIZER
  // ==========================================
  const initApp = () => {
    // 1. Theme
    applyTheme(state.activeTheme);
    
    // 2. Carrot coin wallet display
    updateCarrotDisplay();
    
    // 3. Render active pet SVG
    // Select correct pet selector hatchery highlight
    petHatchButtons.forEach(btn => {
      if (btn.dataset.pet === state.activePet) btn.classList.add('active');
      else btn.classList.remove('active');
    });
    setPetBehaviorState('idle');
    triggerPetBubble(`Hoam... Hai! Selamat datang kembali! Yuk fokus belajar lagi bareng aku! 🥕`);
    
    // Status Bars
    barHunger.style.width = `${state.petHunger}%`;
    valHunger.textContent = `${state.petHunger}%`;
    
    barLove.style.width = `${state.petLove}%`;
    valLove.textContent = `${state.petLove}%`;
    
    barEnergy.style.width = `${state.petEnergy}%`;
    valEnergy.textContent = `${state.petEnergy}%`;

    // 4. Initialise Pomodoro Flip-clock face
    updateTimerDisplay();
    
    // Bind Timer buttons
    btnTimerToggle.addEventListener('click', () => {
      toggleTimer();
    });
    
    btnTimerReset.addEventListener('click', () => {
      resetTimer();
    });

    document.querySelectorAll('.mode-select-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        initAudioCtx();
        switchTimerMode(btn.dataset.mode);
      });
    });

    // 5. Initialise Synthesizers and Draggables
    startAllSynths();
    initDraggableWidgets();
    
    // 6. Restore persisted notepad notes & panels coordinates
    loadStickyNotesData();
    
    // Let elements render then calculate position restore
    setTimeout(() => {
      loadPanelsPositions();
    }, 100);
  };

  // Launch everything
  initApp();
});
