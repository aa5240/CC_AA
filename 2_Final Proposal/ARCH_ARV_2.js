//the project is a 3D model viewer that loads multiple models and video textures, allowing users to interact with them in a 3D space. The code initializes the scene, loads models and videos, and handles user interactions such as dragging models and controlling the camera.
// this code uses the p5.js library for rendering and handling user input, and it manages the loading and playback of video textures on 3D models. The models are scattered in a 3D space, and users can click and drag them around while also controlling the camera view with orbit controls. The code also includes error handling for model and video loading, as well as status updates displayed on the webpage.
// Reference links for the APIs and language features used in this sketch:
// p5.js WebGL canvas, camera, navigation, and model rendering: All of the referannce codes were run through LLM for an update when it was needed. The references are listed below:
//   https://p5js.org/reference/p5/createCanvas/
//   https://p5js.org/reference/p5/camera/
//   https://p5js.org/reference/p5/orbitControl/
//   https://p5js.org/reference/p5/loadModel/
//   https://p5js.org/reference/p5/model/
//   https://p5js.org/reference/p5/texture/
// p5.js media, vectors, math, input, and fullscreen controls:
//   https://p5js.org/reference/p5/createVideo/
//   https://p5js.org/reference/p5/createVector/
//   https://p5js.org/reference/p5/random/
//   https://p5js.org/reference/p5/dist/
//   https://p5js.org/reference/p5/min/
//   https://p5js.org/reference/p5/max/
//   https://p5js.org/reference/p5/abs/
//   https://p5js.org/reference/p5/map/
//   https://p5js.org/reference/p5/worldToScreen/
//   https://p5js.org/reference/p5/screenToWorld/
//   https://p5js.org/reference/p5/mousePressed/
//   https://p5js.org/reference/p5/mouseDragged/
//   https://p5js.org/reference/p5/mouseReleased/
//   https://p5js.org/reference/p5/mouseMoved/
//   https://p5js.org/reference/p5/keyIsDown/
//   https://p5js.org/reference/p5/keyPressed/
//   https://p5js.org/reference/p5/windowResized/
//   https://p5js.org/reference/p5/resizeCanvas/
//   https://p5js.org/reference/p5/fullscreen/
// Browser media, DOM, and timers:
//   https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement
//   https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play
//   https://developer.mozilla.org/en-US/docs/Web/API/Document/getElementById
//   https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout
//   https://developer.mozilla.org/en-US/docs/Web/API/Window/clearTimeout
// JavaScript collections and array operations:
//   https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set
//   https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map
//   https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/forEach
//   https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/sqrt
// First code here is used to call on all the mp4 files.
const videoNames = [
  'DSCN1403', 'DSCN1404', 'DSCN1405', 'DSCN1406', 'DSCN1407', 'DSCN1409',
  'DSCN1410', 'DSCN1411', 'DSCN1412', 'DSCN1413', 'DSCN1414', 'DSCN1415',
  'DSCN1416', 'DSCN1417', 'DSCN1418', 'DSCN1419', 'DSCN1420', 'DSCN1421',
  'DSCN1422', 'DSCN1423', 'DSCN1424', 'DSCN1425', 'DSCN1426', 'DSCN1427',
  'DSCN1428', 'DSCN1429', 'DSCN1431', 'DSCN1432', 'DSCN1433', 'DSCN1434',
  'DSCN1435', 'DSCN1436', 'DSCN1495', 'DSCN1718', 'DSCN1719', 'DSCN1720',
  'DSCN1721', 'DSCN1723', 'DSCN1724', 'DSCN1725', 'DSCN1726', 'DSCN1727',
  'DSCN1728', 'DSCN1729', 'DSCN1730', 'DSCN1731', 'DSCN1732', 'DSCN1733',
  'DSCN1734', 'DSCN1735', 'DSCN1736', 'DSCN1737', 'DSCN1738', 'DSCN1739'
];
// this code is used to call on all the OBJ files.
const modelNames = [
  'Blended_1513B4B3',
  'Blended_1513B4B3_Internal',
  'Blended_1E9079C5',
  'Blended_1E9079C5_Internal',
  'Blended_AED648F4',
  'Blended_AED648F4_Internal',
  'Blended_FE13042E',
  'Blended_FE13042E_Internal',
  'Walls_Basic_Wall_Generic_-_12__Masonry',
  'Walls_Basic_Wall_Generic_-_12__Masonry_Internal',
  'Walls_Basic_Wall_Generic_-_12__Masonry_UV1',
  'Walls_Basic_Wall_Generic_-_8_1',
  'Walls_Basic_Wall_Generic_-_8_1_Internal',
  'Walls_Basic_Wall_Generic_-_8_12',
  'Walls_Basic_Wall_Generic_-_8_12_Internal',
  'Walls_Basic_Wall_Generic_-_8_1234',
  'Walls_Basic_Wall_Generic_-_8_1234_Internal',
  'Walls_Basic_Wall_Generic_-_8_12345',
  'Walls_Basic_Wall_Generic_-_8_12345_Internal',
  'Walls_Basic_Wall_Generic_-_8_12345678910',
  'Walls_Basic_Wall_Generic_-_8_12345678910_Internal'
];
// Constants for model scaling and spacing in the 3D scene.
const MODEL_SCALE = 20;
const SCATTER_EXTENT = 600;
const MIN_MODEL_SPACING = 150;
const orbitModels = modelNames.map((name) => ({
  name,
  geometry: null,
  video: null,
  videoIndex: -1,
  videoReady: false,
  playbackBlocked: false,
  position: null,
  rotation: null,
  scale: MODEL_SCALE,
  baseRotation: null,
  baseScale: MODEL_SCALE,
  autoRotate: true,
  scaleEnabled: true,
  dragDepth: 0,
  videoErrorTimer: null
}));
const activeVideoIndices = new Set();
// default values for tracking the loading and playback status of models and videos.
let nextVideoIndex = 0;
let loadedModelCount = 0;
let failedModelCount = 0;
let failedVideoCount = 0;
let playbackErrorCount = 0;
let modelStatus = 'Loading models…';
let draggedModel = null;
let dragOffset;
let sceneCanvas;
let selectedModel = null;
// Creates the full-window 3D scene, positions the models, starts video setup, and begins loading model files.
function setup() {
  const canvas = createCanvas(windowWidth, windowHeight, WEBGL);
  sceneCanvas = canvas.elt;
  document.body.appendChild(canvas.elt);
  canvas.elt.style.position = 'fixed';
  canvas.elt.style.inset = '0';
  canvas.elt.style.zIndex = '0';
  canvas.elt.style.cursor = 'grab';
  noStroke();
  camera(0, 0, 1450, 0, 0, 0, 0, 1, 0);

  scatterModels();
  orbitModels.forEach((archiveModel, index) => setupModelVideo(archiveModel, index));
  setupObjectControls();

  updateStatus();
  loadNextModel(0);
}

// Draws each loaded model with its video texture and lets the user orbit the scene when not dragging a model.
function draw() {
  background(8, 10, 14);
  if (!draggedModel) {
    orbitControl();
  }
 ambientLight(128, 128, 128);
  directionalLight(255, 255, 255, -0.5, -1, -0.5);
  directionalLight(255, 255, 255, 0.5, -1, 0.5);

  const elapsed = millis();

  for (let index = 0; index < orbitModels.length; index += 1) {
    const archiveModel = orbitModels[index];
    if (!archiveModel.geometry || !archiveModel.videoReady) {
      continue;
    }

    push();
    translate(archiveModel.position.x, archiveModel.position.y, archiveModel.position.z);
    rotateX(archiveModel.rotation.x);
    rotateY(
      archiveModel.rotation.y +
      (archiveModel.autoRotate ? elapsed * 0.00008 : 0)
    );
    rotateZ(archiveModel.rotation.z);
    scale(archiveModel.scaleEnabled ? archiveModel.scale : archiveModel.baseScale);
    texture(archiveModel.video);
    noStroke();
    model(archiveModel.geometry);
    pop();
  }
}

// Gives each model a randomized position, rotation, and scale while keeping models spaced apart.
function scatterModels() {
  for (let index = 0; index < orbitModels.length; index += 1) {
    const archiveModel = orbitModels[index];
    let position;
    let attempts = 0;

    do {
      position = createVector(
        random(-SCATTER_EXTENT, SCATTER_EXTENT),
        random(-SCATTER_EXTENT * 0.7, SCATTER_EXTENT * 0.7),
        random(-SCATTER_EXTENT, SCATTER_EXTENT)
      );
      attempts += 1;
    } while (
      attempts < 300 &&
      orbitModels.slice(0, index).some((other) =>
        distance3D(position, other.position) < MIN_MODEL_SPACING
      )
    );

    archiveModel.position = position;
    const initialRotation = createVector(
      random(-PI / 5, PI / 5),
      random(TWO_PI),
      random(-PI / 5, PI / 5)
    );
    archiveModel.rotation = initialRotation.copy();
    archiveModel.baseRotation = initialRotation.copy();
    archiveModel.scale = random(0.4, 0.62);
    archiveModel.baseScale = archiveModel.scale;
  }
}

// Returns the straight-line distance between two 3D points; used to space models in the scene.
function distance3D(first, second) {
  const deltaX = first.x - second.x;
  const deltaY = first.y - second.y;
  const deltaZ = first.z - second.z;
  return Math.sqrt(deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ);
}

// Loads model files one at a time, prepares their UVs, and updates loading/error status.
function loadNextModel(index) {
  if (index >= orbitModels.length) {
    modelStatus = `${loadedModelCount} of ${orbitModels.length} models ready`;
    updateStatus();
    return;
  }

  const archiveModel = orbitModels[index];
  modelStatus = `Loading model ${index + 1} of ${orbitModels.length}: ${archiveModel.name}`;
  updateStatus();

  loadModel(
    `assets/${archiveModel.name}.OBJ`,
    true,
    (geometry) => {
      applyProjectionUVs(geometry);
      archiveModel.geometry = geometry;
      loadedModelCount += 1;
      modelStatus = `${loadedModelCount} of ${orbitModels.length} models loaded`;
      updateStatus();
      loadNextModel(index + 1);
    },
    (error) => {
      failedModelCount += 1;
      modelStatus = `Could not load ${archiveModel.name} (${failedModelCount} model error${failedModelCount === 1 ? '' : 's'})`;
      console.error(`Failed to load model asset: assets/${archiveModel.name}.OBJ`, error);
      updateStatus();
      loadNextModel(index + 1);
    }
  );
}

// Assigns a video clip to a model and configures playback and media-loading event handlers.
function setupModelVideo(archiveModel, index) {
  archiveModel.videoIndex = index;
  activeVideoIndices.add(index);
  archiveModel.video = createVideo(`assets/${videoNames[index]}.mp4`);
  archiveModel.video.elt.muted = true;
  archiveModel.video.elt.volume = 0;
  archiveModel.video.elt.loop = false;
  archiveModel.video.elt.playsInline = true;
  archiveModel.video.elt.preload = 'auto';
  archiveModel.video.elt.oncanplay = () => {
    archiveModel.videoReady = true;
    playModelVideo(archiveModel);
    updateStatus();
  };
  archiveModel.video.elt.onended = () => loadNextVideo(archiveModel);
  archiveModel.video.elt.onerror = () => {
    archiveModel.videoReady = false;
    failedVideoCount += 1;
    console.error(`Failed to load video asset: assets/${videoNames[archiveModel.videoIndex]}.mp4`);
    updateStatus();
    window.clearTimeout(archiveModel.videoErrorTimer);
    archiveModel.videoErrorTimer = window.setTimeout(
      () => loadNextVideo(archiveModel),
      1500
    );
  };
  archiveModel.video.hide();
}

// Assigns a model a different clip after its current clip ends or fails to load.
function loadNextVideo(archiveModel) {
  window.clearTimeout(archiveModel.videoErrorTimer);
  activeVideoIndices.delete(archiveModel.videoIndex);

  let nextIndex = -1;
  for (let attempt = 0; attempt < videoNames.length; attempt += 1) {
    const candidate = nextVideoIndex;
    nextVideoIndex = (nextVideoIndex + 1) % videoNames.length;
    if (!activeVideoIndices.has(candidate)) {
      nextIndex = candidate;
      break;
    }
  }

  if (nextIndex < 0) {
    console.error('No unused video clip is available for this model.');
    updateStatus();
    return;
  }

  archiveModel.videoIndex = nextIndex;
  archiveModel.videoReady = false;
  activeVideoIndices.add(nextIndex);
  archiveModel.video.elt.pause();
  archiveModel.video.elt.src = `assets/${videoNames[nextIndex]}.mp4`;
  archiveModel.video.elt.load();
  updateStatus();
}

// Starts a model's muted video texture and reports playback failures in the page status.
function playModelVideo(archiveModel) {
  archiveModel.video.elt.play()
    .then(() => {
      if (archiveModel.playbackBlocked) {
        archiveModel.playbackBlocked = false;
        playbackErrorCount -= 1;
        updateStatus();
      }
    })
    .catch((error) => {
      if (!archiveModel.playbackBlocked) {
        archiveModel.playbackBlocked = true;
        playbackErrorCount += 1;
      }
      console.error(`Video playback could not start for ${archiveModel.name}.`, error);
      updateStatus();
    });
}

// Resumes ready videos and selects a model under the pointer to begin dragging.
function mousePressed() {
  for (const archiveModel of orbitModels) {
    if (archiveModel.video && archiveModel.video.elt.paused && archiveModel.video.elt.readyState >= 2) {
      playModelVideo(archiveModel);
    }
  }

  draggedModel = getModelAtPointer();
  if (draggedModel) {
    selectObject(draggedModel);
    const screenPosition = worldToScreen(
      draggedModel.position.x,
      draggedModel.position.y,
      draggedModel.position.z
    );
    draggedModel.dragDepth = screenPosition.z;
    const pointerPosition = screenToWorld(mouseX, mouseY, draggedModel.dragDepth);
    dragOffset = draggedModel.position.copy().sub(pointerPosition);
    sceneCanvas.style.cursor = 'grabbing';
    return false;
  }
}

// Moves the selected model; hold Shift while dragging to change its depth.
function mouseDragged() {
  if (!draggedModel) {
    return;
  }

  if (keyIsDown(SHIFT)) {
    const projectedPosition = worldToScreen(
      draggedModel.position.x,
      draggedModel.position.y,
      draggedModel.position.z
    );
    draggedModel.dragDepth = constrain(
      projectedPosition.z + (mouseY - pmouseY) * 0.000025,
      0.01,
      0.99
    );
    draggedModel.position = screenToWorld(
      projectedPosition.x,
      projectedPosition.y,
      draggedModel.dragDepth
    );
  } else {
    const pointerPosition = screenToWorld(mouseX, mouseY, draggedModel.dragDepth);
    draggedModel.position = pointerPosition.add(dragOffset);
  }
  return false;
}

// Stops dragging the selected model and restores the appropriate pointer cursor.
function mouseReleased() {
  draggedModel = null;
  updateCursor();
}

// Updates the pointer cursor to indicate whether a model can be grabbed.
function mouseMoved() {
  updateCursor();
}

// Chooses a grab or orbit cursor based on whether the pointer is over a model.
function updateCursor() {
  if (sceneCanvas) {
    sceneCanvas.style.cursor = getModelAtPointer() ? 'grab' : 'move';
  }
}

// Finds the closest visible model within the pointer's hit area, or returns null.
function getModelAtPointer() {
  let closestModel = null;
  let closestDistance = Infinity;

  for (const archiveModel of orbitModels) {
    if (!archiveModel.geometry || !archiveModel.videoReady) {
      continue;
    }

    const projectedPosition = worldToScreen(
      archiveModel.position.x,
      archiveModel.position.y,
      archiveModel.position.z
    );
    const projectedEdge = worldToScreen(
      archiveModel.position.x + 100 * archiveModel.scale,
      archiveModel.position.y,
      archiveModel.position.z
    );
    const hitRadius = max(24, dist(
      projectedPosition.x,
      projectedPosition.y,
      projectedEdge.x,
      projectedEdge.y
    ) + 12);
    const pointerDistance = dist(mouseX, mouseY, projectedPosition.x, projectedPosition.y);

    if (pointerDistance <= hitRadius && pointerDistance < closestDistance) {
      closestModel = archiveModel;
      closestDistance = pointerDistance;
    }
  }

  return closestModel;
}

// Builds the per-object control panel and connects every control to the selected model. I had to ask LLM for help with creating a geomtry for the OBJ control panel. To add a costomizable setup.
function setupObjectControls() {
  const modelSelect = document.getElementById('model-select');
  const autoRotateToggle = document.getElementById('auto-rotate-toggle');
  const scaleToggle = document.getElementById('scale-toggle');
  const resetButton = document.getElementById('reset-object');
  const rotationSliders = [
    document.getElementById('rotation-x'),
    document.getElementById('rotation-y'),
    document.getElementById('rotation-z')
  ];
  const scaleSlider = document.getElementById('scale-slider');

  if (!modelSelect) {
    return;
  }

  modelSelect.innerHTML = '';
  const emptyOption = document.createElement('option');
  emptyOption.value = '-1';
  emptyOption.textContent = 'No object selected';
  modelSelect.appendChild(emptyOption);

  for (let index = 0; index < orbitModels.length; index += 1) {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = orbitModels[index].name;
    modelSelect.appendChild(option);
  }

  modelSelect.addEventListener('change', () => {
    const index = Number(modelSelect.value);
    selectObject(orbitModels[index] || null);
  });

  autoRotateToggle.addEventListener('change', () => {
    if (selectedModel) {
      selectedModel.autoRotate = autoRotateToggle.checked;
    }
  });

  scaleToggle.addEventListener('change', () => {
    if (selectedModel) {
      selectedModel.scaleEnabled = scaleToggle.checked;
      scaleSlider.disabled = !scaleToggle.checked;
    }
  });

  ['x', 'y', 'z'].forEach((axis, axisIndex) => {
    const slider = rotationSliders[axisIndex];
    slider.addEventListener('input', () => {
      if (!selectedModel) {
        return;
      }

      selectedModel.rotation[axis] = radians(Number(slider.value));
      document.getElementById(`rotation-${axis}-output`).textContent =
        `${slider.value}\u00B0`;
    });
  });

  scaleSlider.addEventListener('input', () => {
    if (!selectedModel) {
      return;
    }

    selectedModel.scale = Number(scaleSlider.value) / 100;
    selectedModel.scaleEnabled = true;
    scaleToggle.checked = true;
    document.getElementById('scale-output').textContent =
      `${scaleSlider.value}%`;
  });

  resetButton.addEventListener('click', () => {
    if (!selectedModel) {
      return;
    }

    selectedModel.rotation = selectedModel.baseRotation.copy();
    selectedModel.scale = selectedModel.baseScale;
    selectedModel.autoRotate = true;
    selectedModel.scaleEnabled = true;
    syncObjectControls();
  });

  selectObject(null);
}

// Selects one model and makes it available to the control panel.
function selectObject(archiveModel) {
  selectedModel = archiveModel;
  syncObjectControls();
}

// Copies a selected model's settings into the HTML controls.
function syncObjectControls() {
  const modelSelect = document.getElementById('model-select');
  const autoRotateToggle = document.getElementById('auto-rotate-toggle');
  const scaleToggle = document.getElementById('scale-toggle');
  const scaleSlider = document.getElementById('scale-slider');
  const rotationSliders = [
    document.getElementById('rotation-x'),
    document.getElementById('rotation-y'),
    document.getElementById('rotation-z')
  ];

  if (!modelSelect) {
    return;
  }

  if (!selectedModel) {
    modelSelect.value = '-1';
    autoRotateToggle.disabled = true;
    scaleToggle.disabled = true;
    scaleSlider.disabled = true;
    rotationSliders.forEach((slider) => {
      slider.disabled = true;
    });
    document.getElementById('reset-object').disabled = true;
    return;
  }

  modelSelect.value = String(orbitModels.indexOf(selectedModel));
  autoRotateToggle.disabled = false;
  scaleToggle.disabled = false;
  scaleSlider.disabled = !selectedModel.scaleEnabled;
  rotationSliders.forEach((slider) => {
    slider.disabled = false;
  });
  document.getElementById('reset-object').disabled = false;

  autoRotateToggle.checked = selectedModel.autoRotate;
  scaleToggle.checked = selectedModel.scaleEnabled;

  ['x', 'y', 'z'].forEach((axis, axisIndex) => {
    const degrees = degreesFromRadians(selectedModel.rotation[axis]);
    rotationSliders[axisIndex].value = String(degrees);
    document.getElementById(`rotation-${axis}-output`).textContent =
      `${degrees}\u00B0`;
  });

  const scalePercent = Math.round(selectedModel.scale * 100);
  scaleSlider.value = String(constrain(scalePercent, 10, 150));
  document.getElementById('scale-output').textContent =
    `${constrain(scalePercent, 10, 300)}%`;
}

// Converts radians to whole-degree values for the range controls.
function degreesFromRadians(value) {
  let result = Math.round(degrees(value));
  while (result > 180) {
    result -= 360;
  }
  while (result < -180) {
    result += 360;
  }
  return result;
}

// Refreshes the on-page counts for ready video textures and model/video errors.
function updateStatus() {
  const clipStatus = document.getElementById('clip-status');
  const modelStatusElement = document.getElementById('model-status');
  if (clipStatus) {
    const readyVideos = orbitModels.filter((archiveModel) => archiveModel.videoReady).length;
    clipStatus.textContent = `${readyVideos} of ${orbitModels.length} separate video textures ready`;
  }
  if (modelStatusElement) {
    modelStatusElement.textContent =
      `${modelStatus} · ${failedModelCount} model errors · ${failedVideoCount} video errors · ${playbackErrorCount} playback errors`;
  }
}

// Resizes the rendering canvas to match the browser window.
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// Toggles fullscreen mode when the user presses F.
function keyPressed() {
  if (key === 'f' || key === 'F') {
    fullscreen(!fullscreen());
  }
}

// Creates normalized UV coordinates for each model face so video textures project onto the geometry.
function applyProjectionUVs(geometry) {
  const bounds = {
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity,
    minZ: Infinity,
    maxZ: -Infinity
  };

  for (const vertex of geometry.vertices) {
    bounds.minX = min(bounds.minX, vertex.x);
    bounds.maxX = max(bounds.maxX, vertex.x);
    bounds.minY = min(bounds.minY, vertex.y);
    bounds.maxY = max(bounds.maxY, vertex.y);
    bounds.minZ = min(bounds.minZ, vertex.z);
    bounds.maxZ = max(bounds.maxZ, vertex.z);
  }

  const normalize = (value, minimum, maximum) => {
    return (value - minimum) / (maximum - minimum || 1);
  };
  const uvs = new Array(geometry.vertices.length * 2).fill(0);

  for (const face of geometry.faces) {
    const first = geometry.vertices[face[0]];
    const second = geometry.vertices[face[1]];
    const third = geometry.vertices[face[2]];
    const abX = second.x - first.x;
    const abY = second.y - first.y;
    const abZ = second.z - first.z;
    const acX = third.x - first.x;
    const acY = third.y - first.y;
    const acZ = third.z - first.z;
    const normalX = abY * acZ - abZ * acY;
    const normalY = abZ * acX - abX * acZ;
    const normalZ = abX * acY - abY * acX;
    const absX = abs(normalX);
    const absY = abs(normalY);
    const absZ = abs(normalZ);

    for (const index of face) {
      const vertex = geometry.vertices[index];
      let u;
      let v;

      if (absX >= absY && absX >= absZ) {
        u = normalize(vertex.z, bounds.minZ, bounds.maxZ);
        v = normalize(vertex.y, bounds.minY, bounds.maxY);
      } else if (absY >= absZ) {
        u = normalize(vertex.x, bounds.minX, bounds.maxX);
        v = normalize(vertex.z, bounds.minZ, bounds.maxZ);
      } else {
        u = normalize(vertex.x, bounds.minX, bounds.maxX);
        v = normalize(vertex.y, bounds.minY, bounds.maxY);
      }

      uvs[index * 2] = u;
      uvs[index * 2 + 1] = v;
    }
  }

  geometry.uvs = uvs;
}
