/*
  Interactive Performative Instrument: FaceMesh + HandPose + WEBGL + Audio
  p5.js v2 - Global Mode (async / await)
*/

// --- Global Variables ---
let video;
let faceMesh;
let handPoseModel;
let faces = [];
let hands = [];

// Video texture collection & background switcher state
let videos = [];
let backgroundVideoIndex = -1;
let nextBackgroundSwitch = 0;
const BACKGROUND_SWITCH_INTERVAL = 3000; // Switches background every 3 seconds

// Audio Synthesis Variables
let osc;
let delay;
let isAudioStarted = false;
let scaleNotes = [220, 261.63, 293.66, 329.63, 392.00, 440, 523.25, 587.33]; // A-minor pentatonic frequencies (Hz)

// Model Tracking Options
let faceOptions = { maxFaces: 1, refineLandmarks: false, flipped: false };
let handOptions = { maxHands: 2, flipped: false };

// --- Asynchronous Setup (p5.js v2) ---
async function setup() {
  // 1. Create full-window WEBGL canvas
  let sketchCanvas = createCanvas(windowWidth, windowHeight, WEBGL);
  sketchCanvas.elt.style.position = 'fixed';
  sketchCanvas.elt.style.top = '0';
  sketchCanvas.elt.style.left = '0';
  sketchCanvas.elt.style.zIndex = '1';
  document.body.style.margin = '0';
  document.body.style.background = 'transparent';

  // 2. Access webcam video feed
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // 3. Load Machine Learning models using await
  faceMesh = await ml5.faceMesh(faceOptions);
  faceMesh.detectStart(video, gotFaces);

  handPoseModel = await ml5.handPose(handOptions);
  handPoseModel.detectStart(video, gotHands);

  // 4. Set up audio synth & delay effect
  osc = new p5.Oscillator(440, 'sine');
  delay = new p5.Delay();
  osc.disconnect();
  osc.connect(delay);
}

// --- Tracking Callbacks ---
function gotFaces(results) {
  faces = results;
}

function gotHands(results) {
  hands = results;
}

// --- Helper Functions ---
function setRandomBackgroundVideo() {
  if (videos.length === 0) return;

  let nextIndex = floor(random(videos.length));
  while (videos.length > 1 && nextIndex === backgroundVideoIndex) {
    nextIndex = floor(random(videos.length));
  }

  if (backgroundVideoIndex >= 0 && videos[backgroundVideoIndex]) {
    videos[backgroundVideoIndex].elt.style.display = 'none';
  }

  backgroundVideoIndex = nextIndex;
  let bgEl = videos[backgroundVideoIndex].elt;
  bgEl.style.position = 'fixed';
  bgEl.style.top = '0';
  bgEl.style.left = '0';
  bgEl.style.width = '100vw';
  bgEl.style.height = '100vh';
  bgEl.style.objectFit = 'cover';
  bgEl.style.zIndex = '0';
  bgEl.style.pointerEvents = 'none';
  bgEl.style.display = 'block';
}

function getRegionVideo(index) {
  if (videos.length === 0) return video; // Fallback to live webcam capture
  return videos[index % videos.length];
}

// --- Main Draw Loop ---
function draw() {
  clear();

  // Video background switcher timer
  if (videos.length > 0 && millis() >= nextBackgroundSwitch) {
    setRandomBackgroundVideo();
    nextBackgroundSwitch = millis() + BACKGROUND_SWITCH_INTERVAL;
  }

  // Lighting setup for 3D boxes
  directionalLight(255, 255, 255, 0.5, 1, -1);
  ambientLight(100);

  let mouthDistance = 10;

  // --- 1. FaceMesh Detection & Audio Modulation ---
  if (faces.length > 0 && faces.keypoints) {
    let face = faces;
    let upperLip = face.keypoints[1];
    let lowerLip = face.keypoints[2];

    if (upperLip && lowerLip) {
      mouthDistance = dist(upperLip.x, upperLip.y, lowerLip.x, lowerLip.y);

      // Map mouth distance to scale note index
      let noteIndex = floor(map(mouthDistance, 5, 75, 0, scaleNotes.length - 1, true));
      let targetFreq = scaleNotes[noteIndex];

      if (isAudioStarted) {
        osc.freq(targetFreq, 0.05);
        let feedbackVal = map(mouthDistance, 5, 75, 0.1, 0.65, true);
        delay.feedback(feedbackVal);
      }
    }

    // Render 3D boxes on facial keypoints
    for (let j = 0; j < face.keypoints.length; j += 2) {
      let keypoint = face.keypoints[j];
      let activeTex = getRegionVideo(j);

      // Center tracking coordinates in WEBGL coordinate space
      let faceX = map(keypoint.x, 0, 640, -width / 2, width / 2);
      let faceY = map(keypoint.y, 0, 480, -height / 2, height / 2);
      let faceZ = keypoint.z || 0;

      push();
      translate(faceX, faceY, faceZ);
      let cubeSize = map(mouthDistance, 5, 75, 16, 28, true);
      texture(activeTex);
      noStroke();
      box(cubeSize);
      pop();
    }
  }

  // --- 2. HandPose Detection & 3D Tracking ---
  for (let handIndex = 0; handIndex < hands.length; handIndex++) {
    let hand = hands[handIndex];
    for (let j = 0; j < hand.keypoints.length; j++) {
      let keypoint = hand.keypoints[j];

      let handX = map(keypoint.x, 0, 640, -width / 2, width / 2);
      let handY = map(keypoint.y, 0, 480, -height / 2, height / 2);

      push();
      translate(handX, handY, keypoint.z || 0);
      if (videos.length > 0) {
        texture(videos[(j + handIndex * 7) % videos.length]);
      } else {
        texture(video);
      }
      noStroke();
      box(12);
      pop();
    }
  }
}

// --- Browser Interactivity & Resizing ---
function mousePressed() {
  if (!isAudioStarted) {
    userStartAudio();
    osc.start();
    isAudioStarted = true;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}