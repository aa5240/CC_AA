// API and algorithm references used by this sketch:
// p5.js WebGL rendering, transforms, lighting, and geometry:
//   https://p5js.org/reference/p5/createCanvas/
//   https://p5js.org/reference/p5/orbitControl/
//   https://p5js.org/reference/p5/push/
//   https://p5js.org/reference/p5/pop/
//   https://p5js.org/reference/p5/translate/
//   https://p5js.org/reference/p5/texture/
//   https://p5js.org/reference/p5/box/
//   https://p5js.org/reference/p5/lights/
//   https://p5js.org/reference/p5/ambientLight/
//   https://p5js.org/reference/p5/directionalLight/
// p5.js video, vectors, math, input, and interface:
//   https://p5js.org/reference/p5/createVideo/
//   https://p5js.org/reference/p5/createVector/
//   https://github.com/processing/p5.js/blob/main/src/math/p5.Vector.js
//   https://p5js.org/reference/p5/random/
//   https://p5js.org/reference/p5/dist/
//   https://p5js.org/reference/p5/constrain/
//   https://p5js.org/reference/p5/createDiv/
//   https://p5js.org/reference/p5/keyIsDown/
//   https://p5js.org/reference/p5/keyPressed/
//   https://p5js.org/reference/p5/mousePressed/
//   https://p5js.org/reference/p5/mouseDragged/
//   https://p5js.org/reference/p5/mouseMoved/
//   https://p5js.org/reference/p5/mouseReleased/
//   https://p5js.org/reference/p5/mouseWheel/
//   https://p5js.org/reference/p5/fullscreen/
//   https://p5js.org/reference/p5/windowResized/
//   https://p5js.org/reference/p5/resizeCanvas/
// Flocking behavior (separation, alignment, cohesion):
//   https://www.red3d.com/cwr/boids/
// Browser media and element styling:
//   https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement
//   https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/style
// Reference for the movement example adapted in handleKeyMovement():
//   https://github.com/Chelsea-Thompto-Teaching-Examples/game-movement-p5js

// Stores the orbit-shape records, video elements, selected shape, and flock simulation state.
let shapeObjects = [];
let videos = [];
let selectedShape = null;
let flock;
let lastFlockSpawn;
const MAX_FLOCK_SIZE = 160;
const FLOCK_SPACING = 16;

// Video filenames loaded from the local assets folder and assigned to shapes and boids.
let videoNames = [
  'DSCN1718', 'DSCN1719', 'DSCN1720', 'DSCN1721', 'DSCN1723', 'DSCN1724', 'DSCN1725',
  'DSCN1726', 'DSCN1727', 'DSCN1728', 'DSCN1729', 'DSCN1730', 'DSCN1731', 'DSCN1733', 
  'DSCN1734', 'DSCN1735', 'DSCN1736', 'DSCN1737', 'DSCN1738', 'DSCN1739', 'DSCN1495', 
  'DSCN1403', 'DSCN1404', 'DSCN1405', 'DSCN1406', 'DSCN1407', 'DSCN1409', 'DSCN1410', 
  'DSCN1411', 'DSCN1412', 'DSCN1413'
];

// Creates the WebGL scene, instruction label, muted video elements, and orbit-shape records.
function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  noStroke();
  flock = new Flock();
  let flockInstructions = createDiv('Move the mouse to build a flock structure');
  flockInstructions.style('position', 'fixed');
  flockInstructions.style('left', '16px');
  flockInstructions.style('bottom', '16px');
  flockInstructions.style('color', '#ffffff');
  flockInstructions.style('font-family', 'sans-serif');
  flockInstructions.style('font-size', '14px');
  flockInstructions.style('pointer-events', 'none');
  flockInstructions.style('z-index', '1');

  // Load the local MP4 assets and mute them for browser autoplay policies.
  for (let name of videoNames) {
    let v = createVideo(`assets/${name}.mp4`);
    v.elt.muted = true;
    v.volume(0);
    v.loop();
    v.elt.style.position = 'fixed';
    v.elt.style.width = '2px';
    v.elt.style.height = '2px';
    v.elt.style.top = '0';
    v.elt.style.left = '0';
    v.elt.style.opacity = '0.01';
    v.elt.style.pointerEvents = 'none';
    v.hide();
    videos.push(v);
  }
// recommended by LLM: Use Promise.all to ensure all videos are loaded before proceeding
  // Set up 3D video objects in a circular orbit arrangement
  let total = videos.length; // Total number of video cubes
  let orbitRadius = 1000; // Radius of the orbital ring 
// code found on p5.js forums: Use createVideo with multiple formats for better browser compatibility, updated by LLM
  for (let i = 0; i < total; i++) {
    let baseAngle = (TWO_PI / total) * i; // Initial angle spacing

    shapeObjects.push({
      baseAngle: baseAngle,
      orbitRadius: orbitRadius,
      y: 0,
      size: random(100, 250), // Random size for variety
      video: videos[i],
      speedY: random(0.01, 0.02),
      offsetY: random(TWO_PI),
      floatAmp: random(5, 10)
    });
  }
}

// Renders the scene each frame, applies camera controls and lighting, and updates the flock.
function draw() {
  background(0);

  // Enable WebGL camera orbiting, panning, and zooming, code referenced from p5.js examples and forums: Use orbitControl for interactive 3D navigation
  orbitControl();
// code for lighting and shading adapted from p5.js examples: Use directionalLight for dynamic lighting
  directionalLight(255, 255, 255, 2, 12, -10);
  ambientLight(80);
  lights();

  // Listen for continuous key presses (W, A, S/X, D) the code was adapted from p5.js forums: Use keyIsDown for continuous movement
  handleKeyMovement();
// The keys are not fully functional fully, needs work and cleaning up
  flock.run(createVector(mouseX - width / 2, mouseY - height / 2, 0));
}

// Keeps the canvas dimensions matched to the browser window.
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// Manages the collection of boids and renders their movement and connecting lines.
class Flock {
  // Starts with an empty flock.
  constructor() {
    this.boids = [];
  }

  // Adds a boid at the given scene coordinates, up to MAX_FLOCK_SIZE.
  addBoid(x, y) {
    if (this.boids.length < MAX_FLOCK_SIZE) {
      this.boids.push(new Boid(x, y));
    }
  }

  // Updates flock behavior and draws nearby connections and ready video-textured boids.
  run(target) {
    for (let boid of this.boids) {
      boid.flock(this.boids, target);
    }
    for (let boid of this.boids) {
      boid.update();
    }

    stroke(100, 210, 120, 50);
    strokeWeight(1);
    for (let i = 0; i < this.boids.length; i++) {
      for (let j = i + 1; j < this.boids.length; j++) {
        let first = this.boids[i].position;
        let second = this.boids[j].position;
        if (p5.Vector.dist(first, second) < 85) {
          line(first.x, first.y, first.z, second.x, second.y, second.z);
        }
      }
    }

    noStroke();
    for (let boid of this.boids) {
      if (!boid.video || boid.video.elt.readyState < 2) {
        continue;
      }

      push();
      translate(boid.position.x, boid.position.y, boid.position.z);
      texture(boid.video);
      noStroke();
      box(boid.videoSize);
      pop();
    }
  }
}

// Represents one video-textured moving agent in the flock simulation.
class Boid {
  // Initializes this boid's position, movement limits, and randomly chosen video texture.
  constructor(x, y) {
    this.position = createVector(x, y, random(-60, 30));
    this.velocity = p5.Vector.random3D().mult(1.5);
    this.acceleration = createVector(0, 0, 0);
    this.maxSpeed = 3;
    this.maxForce = 0.08;
    this.videoIndex = floor(random(videos.length));
    this.video = videos[this.videoIndex];
    this.videoSize = random(10, 50);
  }

  // Calculates separation, alignment, cohesion, and attraction steering forces.
  flock(boids, target) {
    let separation = createVector(0, 0, 0);
    let alignment = createVector(0, 0, 0);
    let cohesion = createVector(0, 0, 0);
    let neighbors = 0;
    let separationNeighbors = 0;

    for (let other of boids) {
      if (other === this) continue;

      let distance = p5.Vector.dist(this.position, other.position);
      if (distance > 0 && distance < 200) {
        alignment.add(other.velocity);
        cohesion.add(other.position);
        neighbors++;
      }
      if (distance > 0 && distance < 50) {
        let away = p5.Vector.sub(this.position, other.position);
        away.div(distance);
        separation.add(away);
        separationNeighbors++;
      }
    }

    if (neighbors > 0) {
      alignment.div(neighbors).setMag(this.maxSpeed).sub(this.velocity).limit(this.maxForce);
      cohesion.div(neighbors).sub(this.position).setMag(this.maxSpeed)
        .sub(this.velocity).limit(this.maxForce);
    }
    if (separationNeighbors > 0) {
      separation.div(separationNeighbors).setMag(this.maxSpeed)
        .sub(this.velocity).limit(this.maxForce);
    }

    let towardMouse = p5.Vector.sub(target, this.position);
    if (towardMouse.mag() > 70) {
      towardMouse.setMag(this.maxSpeed).sub(this.velocity).limit(this.maxForce * 0.5);
    } else {
      towardMouse.set(0, 0, 0);
    }

    this.acceleration.add(separation.mult(1.5));
    this.acceleration.add(alignment);
    this.acceleration.add(cohesion);
    this.acceleration.add(towardMouse);
  }

  // Applies accumulated steering to velocity and position, then clears acceleration.
  update() {
    this.velocity.add(this.acceleration).limit(this.maxSpeed);
    this.position.add(this.velocity);
    this.acceleration.mult(0);
  }
}

// code refrance link: https://github.com/Chelsea-Thompto-Teaching-Examples/game-movement-p5js, updated by LLM: Use keyIsDown for continuous movement
// Continuous key controls for moving shapes smoothly, code adapted from p5.js forums: Use keyIsDown for continuous movement, updated by LLM
// Moves the selected shape, or all shape records if none is selected, while movement keys are held.
function handleKeyMovement() {
  let moveSpeed = 5;

  if (selectedShape) {
    // Control selected shape individually, still needs work to make it more functional and user friendly
    if (keyIsDown(87)) selectedShape.y -= moveSpeed; // 'W': Up
    if (keyIsDown(83) || keyIsDown(88)) selectedShape.y += moveSpeed; // 'S' or 'X': Down
    if (keyIsDown(65)) selectedShape.orbitRadius -= moveSpeed; // 'A': Left / Shrink Orbit
    if (keyIsDown(68)) selectedShape.orbitRadius += moveSpeed; // 'D': Right / Expand Orbit
  } else {
    // Control all shapes together if none is selected, under development, needs more work to make it more functional and user friendly
    for (let shape of shapeObjects) {
      if (keyIsDown(87)) shape.y -= moveSpeed; // 'W': Up
      if (keyIsDown(83) || keyIsDown(88)) shape.y += moveSpeed; // 'S' or 'X': Down
      if (keyIsDown(65)) shape.orbitRadius -= moveSpeed; // 'A': Left
      if (keyIsDown(68)) shape.orbitRadius += moveSpeed; // 'D': Right
    }
  }
}
// function taken from projection mapping example, adapted by LLM: Use mousePressed to select shapes and mouseDragged to adjust orbit radius
// Single key press event handler (Fullscreen toggle)
// Toggles fullscreen presentation when the user presses F.
function keyPressed() {
  // Press 'F' or 'f' to toggle full screen presentation mode
  if (key === 'f' || key === 'F') {
    let fs = fullscreen();
    fullscreen(!fs);
  }
}
// Mouse interaction for selecting and dragging shapes, code adapted from p5.js forums: Use mousePressed and mouseDragged for interactive shape manipulation
// Select a shape when clicked
// Selects the first shape record under the pointer for subsequent keyboard and drag controls.
function mousePressed() {
  let cX = mouseX - width / 2;
  let cY = mouseY - height / 2;

  startingText = 'Click on a shape to select it. Use W/A/S/X/D keys to move the selected shape. Use mouse wheel to resize the shape under the cursor.';

  for (let shape of shapeObjects) {
    let d = dist(cX, cY, shape.x || 0, shape.y);
    if (d < shape.size / 2) {
      selectedShape = shape;
      break;
    }
  }
}
// these functions are the ones in the forum, but they are the most active out of all the functions.
// Drag selected shape to expand or shrink its orbit radius
// Drags a selected shape to adjust its orbit position; otherwise adds flock along the pointer path.
function mouseDragged() {
  if (selectedShape) {
    selectedShape.orbitRadius += (mouseX - pmouseX);
    selectedShape.y += (mouseY - pmouseY);
  } else {
    addFlockAlongMouse();
  }
}

// Adds flock members as the pointer moves when no shape is selected.
function mouseMoved() {
  if (!selectedShape) {
    addFlockAlongMouse();
  }
}

// Adds boids at regular intervals along the pointer path, stopping at the flock size limit.
function addFlockAlongMouse() {
  let current = createVector(mouseX - width / 2, mouseY - height / 2);
  if (!lastFlockSpawn) {
    flock.addBoid(current.x, current.y);
    lastFlockSpawn = current;
    return;
  }

  let distance = p5.Vector.dist(lastFlockSpawn, current);
  let direction = p5.Vector.sub(current, lastFlockSpawn);
  while (distance >= FLOCK_SPACING && flock.boids.length < MAX_FLOCK_SIZE) {
    lastFlockSpawn.add(direction.copy().setMag(FLOCK_SPACING));
    flock.addBoid(lastFlockSpawn.x, lastFlockSpawn.y);
    distance = p5.Vector.dist(lastFlockSpawn, current);
    direction = p5.Vector.sub(current, lastFlockSpawn);
  }
}

// Release selection
// Clears the current shape selection when the pointer is released.
function mouseReleased() {
  selectedShape = null;
}
// code found in p5.js forums: Use mouseWheel for interactive shape resizing, updated by LLM
// Resize shape under cursor using mouse wheel / trackpad scroll
// Resizes the shape record under the pointer and prevents page scrolling when a shape is hit.
function mouseWheel(event) {
  let cX = mouseX - width / 2;
  let cY = mouseY - height / 2;

  for (let shape of shapeObjects) {
    let d = dist(cX, cY, shape.x || 0, shape.y);
    if (d < shape.size / 2) {
      shape.size -= event.delta * 0.1;
      shape.size = constrain(shape.size, 40, 500);
      return false; // Prevent browser page scrolling, recommended by LLM: Use return false to prevent default browser behavior
    }
  }
}

