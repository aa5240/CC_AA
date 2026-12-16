// Stores projector mapping surfaces, their drawing state, clock-based visuals, and word placement.
let pMapper;
let quad0, quad1; // two surfaces
let centerColors = [];
// Texture 1 variables
let x = [];
let y = [];
let ySpeed = [];
const numCircles = 60; // max # of seconds
let c = []; // for colors
let spacing = 20; // Distance between tick points
// Supplies the month, weekday, and date text randomly shown on the first mapped surface.
let words = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December', "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31'];
let wordCount = 50;
let position;
let hue;
let activeWords = []; // Global array to hold word positions
// Texture 2 variables
let pos = 0;
let myAnimation;
// Defines color palettes used by the animated backgrounds and text.
const b = ["#F44336", "#8BC34A", "#03A9F4"];
const f = ["#FF9800", "#FF0C94", "#F7FF96"];


// LLM recommended switching to async function setup() to avoid errors with pMapper
// Creates two projection-mapped surfaces and initializes the visual content for each.
async function setup() {
    createCanvas(windowWidth, windowHeight, WEBGL);
  position = floor(random(0, words.length - wordCount));
    // create mapper object
    pMapper = createProjectionMapper(this);

    quad0 = pMapper.createQuadMap(600,600, 2, 2); // width+height
    quad1 = pMapper.createQuadMap(500,500, 2, 2); // width+height

    // loads calibration in the "maps" directory
    //pMapper.load("maps/map.json");

    ahmadSetup1();
    ahmadSetup2();
}

// Clears the main canvas and draws both offscreen sketches onto their mapped surfaces.
function draw() {
    background(0);
    quad0.displaySketch(ahmadTexture1);
   quad1.displaySketch(ahmadTexture2);

}


/* First Texture/Sketch */
// Helper function to pick new words and positions
// Chooses ten random words and assigns each a random position and text size.
function updateWords() {
  activeWords = [];
  for (let i = 0; i < 10; i++) {
    activeWords.push({
      text: random(words),
      x: random(600),
      y: random(600),
      size: random(16, 48)
    });
  }
}


// Prepares the color set used to draw the flower-like graphic on the second surface.
function ahmadSetup2() {
  // 2. Array of custom colors (flowery)
  centerColors = [
    color(255, 204, 0),   // Warm yellow
    color(255, 100, 0),   // Sunburnt orange
    color(255, 105, 180), // Pink
    color(138, 43, 226)   // Purple
  ];
}

// Draws a flower-like shape onto the second offscreen buffer, changing its color by minute.
function ahmadTexture2(pg) {
  // 3. Draw everything to the offscreen buffer using "pg."
  pg.background(255, 209, 220);

  // Pick an array index based on the minute
  let colorIndex = minute() % centerColors.length;

  pg.fill(centerColors[colorIndex]);
  pg.ellipse(250, 250, 100, 100);

  // Attach rectangle stem to circle
  pg.fill(144, 238, 144);
  pg.rect(225, 290, 50, 200);

  // 4. Render the mapped surfaces to the canvas
}

// Creates random circle colors and initializes the first surface's floating words.
function ahmadSetup1() {
  c = [];
  for (let i = 0; i < numCircles; i++) {
    c.push(color(random(255), random(255), random(255)));
  }
  updateWords(); // Initialize first set of words
}

// Draws the clock-driven grid, seconds, minutes, hours, border, and animated words.
function ahmadTexture1(pg) {
  pg.push(); // 1. Start main buffer state

  // Layout variables & lerped background color
  let cols = 10;
  let spacing = pg.width / cols;

  let t = (frameCount % 300) / 300; 
  let bg = paletteLerp(
    [
      [b, 0],
      [b[7], 0.5],
      [b[8], 1],
    ],
    t
  );
  pg.background(bg); 

  // 2. Grid of Ticks Across Full Surface
  pg.push();
  pg.stroke(255);
  pg.strokeWeight(20);
  for (let x = spacing / 2; x < pg.width; x += spacing) {
    for (let y = spacing / 2; y < pg.height; y += spacing) {
      pg.point(x, y);
    }
  }
  pg.pop();

  pg.noStroke();

  // 3. Seconds Loop
  for (let s = 0; s < second(); s++) {
    let col = s % cols;
    let row = floor(s / cols);
    let xPos = col * spacing + spacing / 2;
    let yPos = row * spacing + spacing / 2;

    pg.fill(c[s]);
    pg.circle(xPos, yPos, 30);
  }

  // 4. Minutes Loop
  for (let m = 0; m < minute(); m++) {
    let xPos = (m * 20) % pg.width;
    let yPos = 40;
    pg.fill(0, 200, 255);
    pg.rect(xPos, yPos, 15, 15);
  }

  // 5. Hours Loop
  for (let h = 0; h < hour() % 12; h++) {
    let xPos = (h * 30) % pg.width;
    let yPos = 80;
    pg.fill(150, 100, 0);
    pg.square(xPos, yPos, 20);
  }

  // 6. Border Box
  pg.noFill();
  pg.strokeWeight(15);
  pg.stroke(255, 255, 0);
  pg.rect(0, 0, pg.width, pg.height);

   // 7. Update words once every 60 frames (~1 second)
  if (frameCount % 60 === 0) {
    updateWords();
  }

  // 8. Draw Lerped Text Layer
  let textColor = paletteLerp(
    [
      [f, 0],
      [f[5], 0.5],
      [f[6], 1],
    ],
    t
  );

  pg.textFont('Space Mono');
  pg.textAlign(CENTER);
  pg.fill(textColor); // Apply lerped color to text

  for (let i = 0; i < activeWords.length; i++) {
    let w = activeWords[i];
    pg.textSize(w.size);
    pg.text(w.text, w.x, w.y);
  }

  pg.pop(); // End main buffer state cleanly
}

// Handles projection calibration and map load/save, plus fullscreen, through keyboard shortcuts.
function keyPressed() {
    switch (key) {
        case "c":
            pMapper.toggleCalibration();
            break;
        case "f":
            let fs = fullscreen();
            fullscreen(!fs);
            break;
        case "l":
            pMapper.load("maps/map.json");
            break;

        case "s":
            pMapper.save("map.json");
            break;
    }
}

// Resizes the main canvas when the browser window changes dimensions.
function windowResized() {
    resizeCanvas(windowWidth, windowHeight); }