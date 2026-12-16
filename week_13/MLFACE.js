/*
  Passes Teachable Machine image-classification confidence to a p5 shader.
*/

// The p5 shader used to animate the full-canvas visual.
let myShader;

// TensorFlow.js image classifier loaded from model.json.
let classifier;

// p5 capture object that displays and provides frames from the webcam.
let video;

// Class names from metadata.json, in the same order as model output scores.
let classLabels = [];

// Width and height required by the model's grayscale input tensor.
let modelImageSize = 96;

// Name of the highest-confidence class from the latest prediction.
let label = "";

// Confidence value from 0 to 1 for the highest-scoring class.
let confidenceScore = 0;

// Text describing classifier loading or error status.
let statusMessage = "Loading model...";

// Prevents the next webcam frame from being classified while one is in progress.
let isClassifying = false;

// Stops classification after a fatal prediction or model-loading error.
let classificationFailed = false;

// HTML element that displays the current classifier and face-tracking status.
let statusElement;

// MediaPipe FaceMesh detector used to find facial landmark coordinates.
let faceLandmarkDetector;

// Coordinates for one detected face; empty while no face is found.
let faceLandmarks = [];

// Prevents FaceMesh from processing a new frame while detection is running.
let isDetectingFace = false;

// Text describing face-landmark loading or error status.
let faceOutlineStatus = "Loading face landmarks...";

// Stops face detection after a fatal setup or processing error.
let faceDetectionFailed = false;

// MediaPipe landmark indexes that form the outer face/face-oval outline.
const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109
];

// MediaPipe landmark indexes that form the left eye outline.
const LEFT_EYE = [
  263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466
];

// MediaPipe landmark indexes that form the right eye outline.
const RIGHT_EYE = [
  33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246
];

// MediaPipe landmark indexes that form the lips outline.
const LIPS = [
  61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 308, 324, 318, 402, 317,
  14, 87, 178, 88, 95, 78
];

// p5 preload runs before setup and loads the vertex and fragment shaders.
function preload() {
  myShader = loadShader("shaders/myShader.vert", "shaders/myShader.frag");
}

// p5 setup creates the canvas and webcam, then starts loading both AI systems.
async function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  statusElement = document.getElementById("classification-status");

  // Create a webcam stream, set it to 640 by 480, and keep it off the canvas.
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // Load both models concurrently without stopping the sketch from continuing.
  await Promise.all([loadClassifier(), loadFaceLandmarkModel()]);
}

// Load and validate the Teachable Machine TensorFlow.js model and metadata.
async function loadClassifier() {
  try {
    // metadata.json describes the input image size, labels, and image format.
    const metadataResponse = await fetch("./metadata.json");
    if (!metadataResponse.ok) {
      throw new Error(`Metadata request failed with status ${metadataResponse.status}`);
    }

    const metadata = await metadataResponse.json();
    // Load the trained neural network from model.json.
    classifier = await tf.loadLayersModel("./model.json");

    // Read the model shapes so its output can be checked against the metadata.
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

    // Copy validated metadata into variables used for later classification.
    classLabels = metadata.labels;
    modelImageSize = metadata.imageSize;
    statusMessage = "Waiting for webcam...";
  } catch (error) {
    statusMessage = "Model failed to load; check the browser console.";
    console.error("Could not load the Teachable Machine model:", error);
  }
}

// Download and initialize MediaPipe FaceMesh for facial landmark detection.
async function loadFaceLandmarkModel() {
  // Create FaceMesh and tell MediaPipe where to find its optional model files.
  const detector = new FaceMesh({
    locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
  });
  // Limit tracking to one face and enable the higher-detail landmark model.
  detector.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  // Store the best available face landmarks, or clear them when no face exists.
  detector.onResults(results => {
    faceLandmarks = results.multiFaceLandmarks.length
      ? results.multiFaceLandmarks[0]
      : [];
    isDetectingFace = false;
  });

  try {
    // Wait until the FaceMesh runtime and model resources are ready.
    await detector.initialize();
    faceLandmarkDetector = detector;
    faceOutlineStatus = "Face outline active";
  } catch (error) {
    faceDetectionFailed = true;
    faceOutlineStatus = "Face outline failed; check the browser console.";
    console.error("Could not load the face landmark model:", error);
  }
}

// p5 draw runs every animation frame and coordinates all classification and drawing.
function draw() {
  background(0);

  // Classify only after the model and usable webcam frame are both available.
  if (
    classifier &&
    !classificationFailed &&
    video.elt.readyState >= 2 &&
    video.elt.videoWidth > 0
  ) {
    classifyFrame();
  }

  // Run face detection once per frame and prevent overlapping detector requests.
  if (
    faceLandmarkDetector &&
    !isDetectingFace &&
    !faceDetectionFailed &&
    video.elt.readyState >= 2 &&
    video.elt.videoWidth > 0
  ) {
    isDetectingFace = true;
    // Pass the live video element to MediaPipe for asynchronous landmark analysis.
    faceLandmarkDetector.send({ image: video.elt }).catch(error => {
      faceDetectionFailed = true;
      faceOutlineStatus = "Face outline failed; check the browser console.";
      isDetectingFace = false;
      console.error("Face landmark detection failed:", error);
    });
  }

  // Activate the shader and pass elapsed time plus classifier confidence to it.
  shader(myShader);
  myShader.setUniform("u_time", millis() * 0.001);
  myShader.setUniform("u_confidence", confidenceScore);

  fill(255);
  noStroke();
  rect(-width / 2, -height / 2, width, height);

  // Restore normal p5 drawing before placing the face outline on top.
  resetShader();
  drawFaceOutline();

  // Prefer showing the latest class prediction, with loading and error fallbacks.
  const displayText = label
    ? `${label}: ${(confidenceScore * 100).toFixed(1)}% | ${faceOutlineStatus}`
    : `${statusMessage} | ${faceOutlineStatus}`;
  if (statusElement && statusElement.textContent !== displayText) {
    statusElement.textContent = displayText;
  }
}

// Draw the face oval, eyes, and lips using the latest MediaPipe landmarks.
function drawFaceOutline() {
  // Leave the canvas unchanged until a face and webcam dimensions are available.
  if (faceLandmarks.length === 0 || video.elt.videoWidth === 0) return;

  // Scale normalized MediaPipe coordinates to fit inside the p5 canvas.
  const scale = Math.min(
    width / video.elt.videoWidth,
    height / video.elt.videoHeight
  );
  const displayedWidth = video.elt.videoWidth * scale;
  const displayedHeight = video.elt.videoHeight * scale;

  // Configure shared p5 outline styling, then change color for each landmark path.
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

// Convert an array of MediaPipe landmark indexes into a closed p5 polygon.
function drawLandmarkPath(indices, displayedWidth, displayedHeight) {
  beginShape();
  for (const index of indices) {
    // Skip missing indexes defensively in case landmark data is incomplete.
    const point = faceLandmarks[index];
    if (!point) continue;

    vertex(
      // Remap normalized coordinates from the webcam area into WEBGL coordinates.
      point.x * displayedWidth - displayedWidth / 2,
      point.y * displayedHeight - displayedHeight / 2
    );
  }
  endShape(CLOSE);
}

// Convert the live webcam frame into model input and update the current prediction.
async function classifyFrame() {
  // Ignore additional draw calls until the current TensorFlow.js prediction finishes.
  if (isClassifying) return;
  isClassifying = true;

  let input;
  let prediction;
  try {
    // Create and normalize a grayscale tensor inside tidy() for automatic cleanup.
    input = tf.tidy(() => {
      const pixels = tf.browser.fromPixels(video.elt).toFloat();
      // Extract the separate RGB color channels from the webcam pixel tensor.
      const red = pixels.slice([0, 0, 0], [-1, -1, 1]);
      const green = pixels.slice([0, 0, 1], [-1, -1, 1]);
      const blue = pixels.slice([0, 0, 2], [-1, -1, 1]);
      // Apply standard luminance weights to produce a grayscale image.
      const grayscale = red.mul(0.299).add(green.mul(0.587)).add(blue.mul(0.114));
      // Resize to the image dimensions required by metadata.json.
      const resized = tf.image.resizeBilinear(grayscale, [modelImageSize, modelImageSize]);
      // Scale pixel values to roughly -1 through 1 and add a batch dimension.
      return resized.div(127.5).sub(1).expandDims(0);
    });

    // Run the input tensor through the classifier to obtain one score per class.
    prediction = classifier.predict(input);
    const scores = await prediction.data();
    // Find the class array index with the largest confidence score.
    let bestIndex = 0;
    for (let i = 1; i < scores.length; i++) {
      if (scores[i] > scores[bestIndex]) bestIndex = i;
    }

    // Store the winning label and confidence for the shader and status text.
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

// p5 windowResized keeps the canvas filling the browser viewport.
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
