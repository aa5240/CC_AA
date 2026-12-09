/*
  Passes Teachable Machine image-classification confidence to a p5 shader.
*/

let myShader;
let classifier;
let video;
let classLabels = [];
let modelImageSize = 96;
let label = "";
let confidenceScore = 0;
let statusMessage = "Loading model...";
let isClassifying = false;
let classificationFailed = false;
let statusElement;
let faceLandmarkDetector;
let faceLandmarks = [];
let isDetectingFace = false;
let faceOutlineStatus = "Loading face landmarks...";
let faceDetectionFailed = false;

const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109
];
const LEFT_EYE = [
  263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466
];
const RIGHT_EYE = [
  33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246
];
const LIPS = [
  61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 308, 324, 318, 402, 317,
  14, 87, 178, 88, 95, 78
];

function preload() {
  myShader = loadShader("shaders/myShader.vert", "shaders/myShader.frag");
}

async function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  statusElement = document.getElementById("classification-status");

  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  await Promise.all([loadClassifier(), loadFaceLandmarkModel()]);
}

async function loadClassifier() {
  try {
    const metadataResponse = await fetch("./metadata.json");
    if (!metadataResponse.ok) {
      throw new Error(`Metadata request failed with status ${metadataResponse.status}`);
    }

    const metadata = await metadataResponse.json();
    classifier = await tf.loadLayersModel("./model.json");

    const inputShape = classifier.inputs[0].shape;
    const outputShape = classifier.outputs[0].shape;
    if (
      !metadata.grayscale ||
      inputShape[1] !== metadata.imageSize ||
      inputShape[2] !== metadata.imageSize ||
      inputShape[3] !== 1 ||
      outputShape[1] !== metadata.labels.length
    ) {
      throw new Error("Model input/output shapes do not match metadata.json.");
    }

    classLabels = metadata.labels;
    modelImageSize = metadata.imageSize;
    statusMessage = "Waiting for webcam...";
  } catch (error) {
    statusMessage = "Model failed to load; check the browser console.";
    console.error("Could not load the Teachable Machine model:", error);
  }
}

async function loadFaceLandmarkModel() {
  const detector = new FaceMesh({
    locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
  });
  detector.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  detector.onResults(results => {
    faceLandmarks = results.multiFaceLandmarks.length
      ? results.multiFaceLandmarks[0]
      : [];
    isDetectingFace = false;
  });

  try {
    await detector.initialize();
    faceLandmarkDetector = detector;
    faceOutlineStatus = "Face outline active";
  } catch (error) {
    faceDetectionFailed = true;
    faceOutlineStatus = "Face outline failed; check the browser console.";
    console.error("Could not load the face landmark model:", error);
  }
}

function draw() {
  background(0);

  if (
    classifier &&
    !classificationFailed &&
    video.elt.readyState >= 2 &&
    video.elt.videoWidth > 0
  ) {
    classifyFrame();
  }

  if (
    faceLandmarkDetector &&
    !isDetectingFace &&
    !faceDetectionFailed &&
    video.elt.readyState >= 2 &&
    video.elt.videoWidth > 0
  ) {
    isDetectingFace = true;
    faceLandmarkDetector.send({ image: video.elt }).catch(error => {
      faceDetectionFailed = true;
      faceOutlineStatus = "Face outline failed; check the browser console.";
      isDetectingFace = false;
      console.error("Face landmark detection failed:", error);
    });
  }

  shader(myShader);
  myShader.setUniform("u_time", millis() * 0.001);
  myShader.setUniform("u_confidence", confidenceScore);

  fill(255);
  noStroke();
  rect(-width / 2, -height / 2, width, height);

  resetShader();
  drawFaceOutline();

  const displayText = label
    ? `${label}: ${(confidenceScore * 100).toFixed(1)}% | ${faceOutlineStatus}`
    : `${statusMessage} | ${faceOutlineStatus}`;
  if (statusElement && statusElement.textContent !== displayText) {
    statusElement.textContent = displayText;
  }
}

function drawFaceOutline() {
  if (faceLandmarks.length === 0 || video.elt.videoWidth === 0) return;

  const scale = Math.min(
    width / video.elt.videoWidth,
    height / video.elt.videoHeight
  );
  const displayedWidth = video.elt.videoWidth * scale;
  const displayedHeight = video.elt.videoHeight * scale;

  strokeWeight(2);
  noFill();
  stroke(0, 255, 255);
  drawLandmarkPath(FACE_OVAL, displayedWidth, displayedHeight);
  stroke(255);
  drawLandmarkPath(LEFT_EYE, displayedWidth, displayedHeight);
  drawLandmarkPath(RIGHT_EYE, displayedWidth, displayedHeight);
  stroke(255, 120, 200);
  drawLandmarkPath(LIPS, displayedWidth, displayedHeight);
}

function drawLandmarkPath(indices, displayedWidth, displayedHeight) {
  beginShape();
  for (const index of indices) {
    const point = faceLandmarks[index];
    if (!point) continue;

    vertex(
      point.x * displayedWidth - displayedWidth / 2,
      point.y * displayedHeight - displayedHeight / 2
    );
  }
  endShape(CLOSE);
}

async function classifyFrame() {
  if (isClassifying) return;
  isClassifying = true;

  let input;
  let prediction;
  try {
    input = tf.tidy(() => {
      const pixels = tf.browser.fromPixels(video.elt).toFloat();
      const red = pixels.slice([0, 0, 0], [-1, -1, 1]);
      const green = pixels.slice([0, 0, 1], [-1, -1, 1]);
      const blue = pixels.slice([0, 0, 2], [-1, -1, 1]);
      const grayscale = red.mul(0.299).add(green.mul(0.587)).add(blue.mul(0.114));
      const resized = tf.image.resizeBilinear(grayscale, [modelImageSize, modelImageSize]);
      return resized.div(127.5).sub(1).expandDims(0);
    });

    prediction = classifier.predict(input);
    const scores = await prediction.data();
    let bestIndex = 0;
    for (let i = 1; i < scores.length; i++) {
      if (scores[i] > scores[bestIndex]) bestIndex = i;
    }

    label = classLabels[bestIndex];
    confidenceScore = scores[bestIndex];
    statusMessage = "";
  } catch (error) {
    classificationFailed = true;
    statusMessage = "Classification failed; check the browser console.";
    console.error("Image classification failed:", error);
  } finally {
    if (prediction) prediction.dispose();
    if (input) input.dispose();
    isClassifying = false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
