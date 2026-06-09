// ==========================================================================
// SYSTEM CORE INPUT HOOKS & SELECTIONS
// ==========================================================================
const img = document.getElementById("imagePreview");
const video = document.getElementById("videoFeed");
const canvas = document.getElementById("canvas");
const result = document.getElementById("result");
const nameLink = document.getElementById('name');
const envNode = document.getElementById("envNode");

let videoInterval = null;
let modelsLoaded = false;

// ==========================================================================
// DATA ACCURACY LAYER (ROLLING TIME-SERIES BUFFERS FOR FILTERING JITTER)
// ==========================================================================
let emotionHistoryBuffer = []; 
const MAX_BUFFER_SIZE = 15; // Aggregates parameters across ~1.5 to 2 seconds of tracking

let ageHistoryBuffer = [];
let genderHistoryBuffer = { MALE: 0, FEMALE: 0, UNKNOWN: 0 };


// ==========================================================================
// FEATURE 5: CHART.JS INTERACTION DRIVER
// ==========================================================================
let emotionChartInstance = null;

function initChartMetrics() {
  const ctx = document.getElementById('emotionChart').getContext('2d');
  emotionChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['NEUTRAL', 'HAPPY', 'SAD', 'ANGRY', 'FEARFUL', 'DISGUSTED', 'SURPRISED'],
      datasets: [{
        label: 'EMOTIONAL PROFILE SPECTRA (%)',
        data: [0, 0, 0, 0, 0, 0, 0],
        backgroundColor: 'rgba(6, 182, 212, 0.25)',
        borderColor: '#06b6d4',
        borderWidth: 1.5,
        borderRadius: 4
      }]
    },
    options: {
      indexAxis: 'y', 
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { enabled: true }
      },
      scales: {
        x: {
          min: 0,
          max: 100,
          grid: { color: '#334155' },
          ticks: { color: '#94a3b8', font: { family: 'monospace', size: 9 } }
        },
        y: {
          grid: { display: false },
          ticks: { color: '#f8fafc', font: { family: 'monospace', size: 9, weight: 'bold' } }
        }
      }
    }
  });
}

function updateChartData(expressions) {
  if (!emotionChartInstance) return;
  const targetLabels = ['neutral', 'happy', 'sad', 'angry', 'fearful', 'disgusted', 'surprised'];
  
  const updatedDataset = targetLabels.map(label => {
    return expressions ? Math.round((expressions[label] || 0) * 100) : 0;
  });

  emotionChartInstance.data.datasets[0].data = updatedDataset;
  emotionChartInstance.update('none'); // Fast performance drawing pipeline bypasses execution lag
}


// ==========================================================================
// FEATURE 6: WEB AUDIO COGNITIVE SYNTH ENGINE
// ==========================================================================
let audioCtx = null;
let ambientOsc = null;
let pulseOsc = null;
let pulseGain = null;
let targetInFrame = false;
let criticalThreatDetected = false;

function initAudioCore() {
  if (audioCtx) return; 
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    // Low Frequency Engine Ambient Ground Layer
    ambientOsc = audioCtx.createOscillator();
    const ambientGain = audioCtx.createGain();
    ambientOsc.type = 'sine';
    ambientOsc.frequency.setValueAtTime(61.74, audioCtx.currentTime); // Deep B1 Sub-Bass hum
    ambientGain.gain.setValueAtTime(0.02, audioCtx.currentTime);     
    ambientOsc.connect(ambientGain);
    ambientGain.connect(audioCtx.destination);
    ambientOsc.start();

    // High Frequency Acoustic Tracking Sonar Radar
    pulseOsc = audioCtx.createOscillator();
    pulseGain = audioCtx.createGain();
    pulseOsc.type = 'triangle';
    pulseOsc.frequency.setValueAtTime(329.63, audioCtx.currentTime); // Base warning E4 note
    pulseGain.gain.setValueAtTime(0, audioCtx.currentTime);          
    pulseOsc.connect(pulseGain);
    pulseGain.connect(audioCtx.destination);
    pulseOsc.start();

    setInterval(triggerSonarPing, 550);
  } catch (error) {
    console.warn("Native audio ecosystem blocked by host container security policies.", error);
  }
}

function triggerSonarPing() {
  if (!audioCtx || audioCtx.state === 'suspended' || !targetInFrame) return;
  
  const currentTime = audioCtx.currentTime;
  
  if (criticalThreatDetected) {
    // Sharp tactical threat alert tone (Fires if stabilized primary metric matches angry/fearful/surprised)
    pulseOsc.frequency.setValueAtTime(659.25, currentTime); // Shift to high E5 alarm pitch
    pulseGain.gain.setValueAtTime(0.05, currentTime);
    pulseGain.gain.exponentialRampToValueAtTime(0.001, currentTime + 0.25);
  } else {
    // Stable rhythmic tracking diagnostic blip
    pulseOsc.frequency.setValueAtTime(329.63, currentTime); 
    pulseGain.gain.setValueAtTime(0.03, currentTime);
    pulseGain.gain.exponentialRampToValueAtTime(0.001, currentTime + 0.12);
  }
}


// ==========================================================================
// FEATURE 3: ASYNC GEOLOCATION & GEOSPATIAL WEATHER LOOKUP
// ==========================================================================
function loadEnvironmentalTelemetry() {
  if (!navigator.geolocation) {
    envNode.innerText = "📡 NODE LOC: SYSTEM FAULT // GEO-LOGIC REJECTED BY ARCHITECTURE.";
    return;
  }
  
  envNode.innerText = "📡 NODE LOC: ACQUIRING GEOSPATIAL MAP COORDINATES...";
  
  navigator.geolocation.getCurrentPosition(async (position) => {
    const lat = position.coords.latitude.toFixed(4);
    const lon = position.coords.longitude.toFixed(4);
    
    envNode.innerHTML = `📡 NODE LOC: LAT: <span style="color: var(--accent-teal);">${lat}</span> | LON: <span style="color: var(--accent-teal);">${lon}</span> // EXTRACTING CLOUD SPECTRUM...`;
    
    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
      const payload = await response.json();
      
      if (payload && payload.current_weather) {
        const temperature = payload.current_weather.temperature;
        const windspeed = payload.current_weather.windspeed;
        envNode.innerHTML = `📡 NODE LOC: LAT: <span style="color: var(--accent-teal);">${lat}</span> | LON: <span style="color: var(--accent-teal);">${lon}</span> | OPERATIONAL TEMP: <span style="color: var(--matte-green);">${temperature}°C</span> | WIND VECTOR: <span style="color: var(--text-muted);">${windspeed} km/h</span> // NETWORKS SECURE`;
      }
    } catch (err) {
      envNode.innerHTML = `📡 NODE LOC: LAT: <span style="color: var(--accent-teal);">${lat}</span> | LON: <span style="color: var(--accent-teal);">${lon}</span> | <span style="color: var(--matte-red);">CLOUD RESOLUTION TIMEOUT</span>`;
    }
  }, (err) => {
    envNode.innerHTML = `📡 NODE LOC: <span style="color: var(--text-muted);">LAT: ANON | LON: ANON</span> | REJECTION STATUS: <span style="color: var(--matte-red);">HARDWARE STREAM DENIED</span>`;
  });
}


// ==========================================================================
// MATHEMATICAL BUFFER CALCULATIONS (REDUCING SHIFT FLUCTUATIONS)
// ==========================================================================
function calculateRollingExpressionAverage() {
  const average = { neutral: 0, happy: 0, sad: 0, angry: 0, fearful: 0, disgusted: 0, surprised: 0 };
  if (emotionHistoryBuffer.length === 0) return average;

  emotionHistoryBuffer.forEach(frame => {
    Object.keys(average).forEach(key => {
      average[key] += (frame[key] || 0);
    });
  });

  Object.keys(average).forEach(key => {
    average[key] = average[key] / emotionHistoryBuffer.length;
  });

  return average;
}

function calculateRollingAgeAverage() {
  if (ageHistoryBuffer.length === 0) return 0;
  const sum = ageHistoryBuffer.reduce((a, b) => a + b, 0);
  return Math.round(sum / ageHistoryBuffer.length);
}

function calculateDominantGender() {
  return Object.keys(genderHistoryBuffer).reduce((a, b) => genderHistoryBuffer[a] > genderHistoryBuffer[b] ? a : b);
}

function resetSmoothingBuffers() {
  emotionHistoryBuffer = [];
  ageHistoryBuffer = [];
  genderHistoryBuffer = { MALE: 0, FEMALE: 0, UNKNOWN: 0 };
}


// ==========================================================================
// CORE BIOMETRIC COMPUTING GRID W/ INTEGRATED AVERAGING
// ==========================================================================
async function executeBiometricsPipeline(inputSource, displaySize) {
  if (!modelsLoaded) return;

  const completeDetections = await faceapi.detectAllFaces(inputSource)
    .withFaceLandmarks()
    .withFaceExpressions()
    .withAgeAndGender();

  clearCanvas();

  const resizedResults = faceapi.resizeResults(completeDetections, displaySize);
  faceapi.draw.drawDetections(canvas, resizedResults);
  faceapi.draw.drawFaceLandmarks(canvas, resizedResults);

  if (completeDetections.length > 0) {
    targetInFrame = true; 
    let resultHTML = "";
    
    const primaryFace = completeDetections[0];

    // Push active frames to the historical metrics queue arrays
    if (primaryFace.expressions) {
      emotionHistoryBuffer.push(primaryFace.expressions);
      if (emotionHistoryBuffer.length > MAX_BUFFER_SIZE) emotionHistoryBuffer.shift();
    }
    if (primaryFace.age) {
      ageHistoryBuffer.push(primaryFace.age);
      if (ageHistoryBuffer.length > MAX_BUFFER_SIZE) ageHistoryBuffer.shift();
    }
    if (primaryFace.gender) {
      const gKey = primaryFace.gender.toUpperCase();
      genderHistoryBuffer[gKey] = (genderHistoryBuffer[gKey] || 0) + 1;
    }

    // Pull calculations from smoothed rolling parameters
    const averagedExpressions = calculateRollingExpressionAverage();
    const averagedAge = calculateRollingAgeAverage();
    const dominantGender = calculateDominantGender();

    const sortedAverages = Object.entries(averagedExpressions).sort((a, b) => b[1] - a[1]);
    const topEmo = sortedAverages[0][0].toUpperCase();
    const topConf = (sortedAverages[0][1] * 100).toFixed(1);

    // Update charts dynamically using smoothed data structures
    updateChartData(averagedExpressions);
    criticalThreatDetected = (topEmo === 'ANGRY' || topEmo === 'FEARFUL' || topEmo === 'SURPRISED');

    resultHTML += `
      <div class="target-card">
        <div class="target-title">[STABILIZED SUBJECT FOCUS]</div>
        <div class="metric-line"><span>STABILIZED CLASS:</span> <span class="val-highlight">${dominantGender}</span></div>
        <div class="metric-line"><span>SMOOTHED AGE MAP:</span> <span class="val-highlight">${averagedAge} Years</span></div>
        <div class="metric-line"><span>STABILIZED EXPRESSION:</span> <span class="val-highlight" style="color: ${criticalThreatDetected ? 'var(--matte-red)' : '#06b6d4'};">${topEmo} (${topConf}%)</span></div>
      </div>`;
    result.innerHTML = resultHTML;
  } else {
    targetInFrame = false;
    criticalThreatDetected = false;
    updateChartData(null); 
    result.innerText = "> SENSORS ACTIVE: Scanning environment coordinates...";
  }
}


// ==========================================================================
// FEATURE 4: AUDIT GENERATOR BUTTON (FREEZE MATRIX ANALYSIS)
// ==========================================================================
document.getElementById("generateResultBtn").onclick = () => {
  if (emotionHistoryBuffer.length === 0) {
    result.innerHTML = `<div style="color: var(--matte-red); font-family: monospace;">> EXCEPTION: NO RUNNING BIOMETRICS RECORDED YET.</div>`;
    return;
  }

  // Freeze input streams to pull an isolated data audit
  stopWebcam();

  const finalExpressions = calculateRollingExpressionAverage();
  const finalAge = calculateRollingAgeAverage();
  const finalGender = calculateDominantGender();

  let metricsBreakdown = `
    <div class="target-card" style="border-left-color: var(--matte-green); background-color: #020617;">
      <div class="target-title" style="color: var(--matte-green);">🔒 CONSOLIDATED BIOMETRIC AUDIT REPORT</div>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin: 4px 0 12px 0;">Calculated density: ${emotionHistoryBuffer.length} data packets.</p>
      <div class="metric-line"><span>FINAL BIOLOGICAL SEX:</span> <span class="val-highlight">${finalGender}</span></div>
      <div class="metric-line"><span>FINAL STABILIZED AGE:</span> <span class="val-highlight">${finalAge} Years Old</span></div>
      <hr style="border-color: var(--matte-border); margin: 10px 0;">
  `;

  Object.entries(finalExpressions).forEach(([emotion, value]) => {
    const percentage = (value * 100).toFixed(1);
    metricsBreakdown += `
      <div class="metric-line" style="font-size: 0.8rem;">
        <span style="text-transform: uppercase;">${emotion}:</span>
        <span class="val-highlight">${percentage}%</span>
      </div>`;
  });

  metricsBreakdown += `</div><div style="font-size:0.75rem; color:var(--text-muted); text-align:center; margin-top:10px;">> Sensors safely frozen. Press "Launch Sensors" to recalculate matrix.</div>`;
  
  result.innerHTML = metricsBreakdown;
  updateChartData(finalExpressions); 
};


// ==========================================================================
// STREAM CONTROLS & EVENT ROUTINES
// ==========================================================================
document.getElementById("uploadBtn").addEventListener("change", function () {
  const file = this.files[0];
  if (!file) return;
  stopWebcam();
  resetSmoothingBuffers();

  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

  img.src = URL.createObjectURL(file);
  img.style.display = "block";
  video.style.display = "none";
  clearCanvas();

  img.onload = async () => {
    const displaySize = { width: img.clientWidth, height: img.clientHeight };
    faceapi.matchDimensions(canvas, displaySize);
    await executeBiometricsPipeline(img, displaySize);
  };
});

document.getElementById("startCamBtn").onclick = async () => {
  if (!modelsLoaded) return;
  resetSmoothingBuffers();
  
  if (!audioCtx) initAudioCore();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

  img.style.display = "none";
  video.style.display = "block";
  clearCanvas();

  navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
    .then(stream => {
      video.srcObject = stream;
      video.onloadedmetadata = () => {
        video.play();
        detectVideo();
      };
    })
    .catch(err => {
      console.error(err);
      result.innerText = "> SYSTEM CRITICAL: Media channel blocked.";
    });
};

async function detectVideo() {
  const displaySize = { width: 640, height: 480 };
  faceapi.matchDimensions(canvas, displaySize);

  if (videoInterval) clearInterval(videoInterval);

  videoInterval = setInterval(async () => {
    if (video.paused || video.ended) return;
    await executeBiometricsPipeline(video, displaySize);
  }, 120); 
}

function stopWebcam() {
  targetInFrame = false;
  criticalThreatDetected = false;
  if (videoInterval) { clearInterval(videoInterval); videoInterval = null; }
  if (video.srcObject) {
    video.srcObject.getTracks().forEach(track => track.stop());
    video.srcObject = null;
  }
  clearCanvas();
}

document.getElementById("stopCamBtn").onclick = () => {
  stopWebcam();
  resetSmoothingBuffers();
  updateChartData(null);
  if (audioCtx && audioCtx.state === 'running') audioCtx.suspend();
  result.innerText = "> SENSOR INTERACTION OVERPOLLED: System offline.";
};

nameLink.addEventListener('click', function(event) {
  event.preventDefault(); 
  stopWebcam();
  resetSmoothingBuffers();
  img.style.display = "none";
  img.src = "";
  document.getElementById("uploadBtn").value = "";
  updateChartData(null);
  result.innerHTML = "> CONFIG: Engine metrics cleared. Cold boot state achieved.";
});


// ==========================================================================
// INITIALIZATION ASYNC CORE MODEL WEIGHT LOADING Manifests
// ==========================================================================
async function loadModels() {
  result.innerText = "> Mapping neural assets into memory... stand by.";
  try {
    // Explicitly targets the relative folder in your workspace
    const MODEL_URL = './models'; 
    
    await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
    await faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL);
    
    modelsLoaded = true;
    result.innerText = "> All networks active. Workspace ready.";
  } catch (error) {
    result.innerText = "> Initialization Fault: Asset location mismatch within ./models subdirectory.";
    console.error(error);
  }
}

function clearCanvas() {
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
}

loadModels();