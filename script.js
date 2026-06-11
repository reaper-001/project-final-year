// DOM Element Selectors
const img = document.getElementById("imagePreview");
const video = document.getElementById("videoFeed");
const canvas = document.getElementById("canvas");
const result = document.getElementById("result");
const nameLink = document.getElementById('name');
const audioNode = document.getElementById('systemAudio');

let videoInterval = null;
let modelsLoaded = false;
let emotionChart = null;

// Initialize Chart.js Instance
function initializeChart() {
  const ctx = document.getElementById('emotionChart').getContext('2d');
  emotionChart = new Chart(ctx, {
    type: 'bar', // Displays metrics cleanly side-by-side
    data: {
      labels: ['Neutral', 'Happy', 'Sad', 'Angry', 'Surprised'],
      datasets: [{
        label: 'Live Emotion Spectrum (%)',
        data: [0, 0, 0, 0, 0],
        backgroundColor: [
          'rgba(148, 163, 184, 0.6)', // Neutral - Slate
          'rgba(16, 185, 129, 0.6)',  // Happy - Green
          'rgba(59, 130, 246, 0.6)',  // Sad - Blue
          'rgba(244, 63, 94, 0.6)',   // Angry - Red
          'rgba(234, 179, 8, 0.6)'    // Surprised - Yellow
        ],
        borderColor: ['#94a3b8', '#10b981', '#3b82f6', '#f43f5e', '#eab308'],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, max: 100, grid: { color: '#334155' } },
        x: { grid: { display: false } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

// Handles physical interface updates based on emotions
function executeEnvironmentalReaction(topEmotion) {
  // Reset previous environmental styles
  document.body.className = "";

  if (topEmotion === "happy") {
    document.body.classList.add("theme-happy");
    audioNode.playbackRate = 1.2; // Speed up the audio tracker track
    if (audioNode.paused) audioNode.play();
  } else if (topEmotion === "sad") {
    document.body.classList.add("theme-sad");
    audioNode.playbackRate = 0.8; // Slow down track to a somber pace
    if (audioNode.paused) audioNode.play();
  } else if (topEmotion === "angry") {
    document.body.classList.add("theme-angry");
    audioNode.playbackRate = 1.5; // High urgency tempo shifts
    if (audioNode.paused) audioNode.play();
  } else {
    // Default/Neutral handling
    audioNode.playbackRate = 1.0;
  }
}

// Core Biometric Inference Pipeline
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
    let resultHTML = "";

    completeDetections.forEach((detection, idx) => {
      const { age, gender, genderProbability, expressions } = detection;
      
      const sortedExpressions = Object.entries(expressions).sort((a, b) => b[1] - a[1]);
      const topEmotion = sortedExpressions[0][0];
      const topConfidence = (sortedExpressions[0][1] * 100).toFixed(1);

      // Trigger structural environment and media shifts based on dominant emotion
      if (idx === 0) {
        executeEnvironmentalReaction(topEmotion);
        
        // Update Chart values dynamically
        if (emotionChart) {
          emotionChart.data.datasets[0].data = [
            (expressions.neutral * 100).toFixed(1),
            (expressions.happy * 100).toFixed(1),
            (expressions.sad * 100).toFixed(1),
            (expressions.dominant || expressions.angry * 100).toFixed(1),
            (expressions.surprised * 100).toFixed(1)
          ];
          emotionChart.update('none'); // Instant rendering sweep
        }
      }

      resultHTML += `
        <div style="margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px dashed #334155;">
          <strong>Target Sub-Node #${idx + 1}</strong><br>
          Sex Class: ${gender.toUpperCase()} (${Math.round(genderProbability * 100)}%)<br>
          Age Factor: ${Math.round(age)} Years Old<br>
          Dominant Emotion: ${topEmotion.toUpperCase()} (${topConfidence}%)
        </div>`;
    });
    result.innerHTML = resultHTML;
  } else {
    result.innerText = "> Status: Operational... Searching frame boundaries.";
  }
}

// Media Upload Event Handler
document.getElementById("uploadBtn").addEventListener("change", function () {
  const file = this.files[0];
  if (!file) return;
  
  stopWebcam();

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

// Webcam Stream Initialization Handler
document.getElementById("startCamBtn").onclick = async () => {
  if (!modelsLoaded) return;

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
      result.innerText = "> Error: Camera feed allocation blocked.";
    });
};

async function detectVideo() {
  const displaySize = { width: 640, height: 480 };
  faceapi.matchDimensions(canvas, displaySize);

  if (videoInterval) clearInterval(videoInterval);

  videoInterval = setInterval(async () => {
    if (video.paused || video.ended) return;
    await executeBiometricsPipeline(video, displaySize);
  }, 100);
}

function stopWebcam() {
  if (videoInterval) { clearInterval(videoInterval); videoInterval = null; }
  if (video.srcObject) {
    video.srcObject.getTracks().forEach(track => track.stop());
    video.srcObject = null;
  }
  audioNode.pause();
  audioNode.currentTime = 0;
  document.body.className = "";
  clearCanvas();
}

document.getElementById("stopCamBtn").onclick = () => {
  stopWebcam();
  result.innerText = "> Sensors offline. Execution loops terminated.";
};

nameLink.addEventListener('click', function(e) {
  e.preventDefault();
  stopWebcam();
  img.style.display = "none";
  img.src = "";
  document.getElementById("uploadBtn").value = "";
  result.innerText = "> Workspace flushed back to default boot configuration.";
});

async function loadModels() {
  result.innerText = "> Mapping neural assets into memory... stand by.";
  try {
    const MODEL_URL = './models';
    
    await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
    await faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL);
    
    modelsLoaded = true;
    initializeChart(); // Render data structure layout upon validation pass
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