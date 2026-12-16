// the process behind the sketch is to create a golabal data structure to hold the media items and income data, then load the media items and income data into the structure, 
// then render the media items in a 3D orbit and render the income data in a 2D overlay.
// composing an undertanding of a verity of locations in brooklyn, and the income distribution of specfic neighborhoods mention in NYU's Furman center study.
// it was a diffuclt process to compose any visable 3D code that is contemprary in some capacity, but with the help of machine learning and some guidelines it was possible.abs(n)

// Lists the local video assets used as textures in the media orbit.
const videoFiles = [
  'DSCN1416.mp4',
  'DSCN1417.mp4',
  'DSCN1419.mp4',
  'DSCN1420.mp4',
  'DSCN1422.mp4',
  'DSCN1423.mp4',
  'DSCN1434.mp4',
  'DSCN1435.mp4',
  'DSCN1436.mp4',
  'DSCN1495.mp4',
  'DSCN1721.mp4',
  'DSCN1723.mp4',
  'DSCN1724.mp4',
  'DSCN1725.mp4'
];
// Project asset list; Array.from() reference: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/from
// Generates the sequential photo filenames used by the archive.
const imageFiles = Array.from({ length: 44 }, (_, index) =>
  `DSCN${1740 + index}.JPG`
);
// determing what orbit radius and media size to use was a process of trial and error, 
// I had to try many different values to get the right look and feel for the orbit and media items.
// Sets the layout dimensions and color palette for the media and income orbits.
const orbitRadius = 780;
const mediaSize = 120;
const incomeOrbitRadius = orbitRadius + 110;
const incomeSegmentSize = 12;
const incomeColors = ['#008c9e', '#2678ad', '#5662ad', '#93409a', '#c94e75', '#cf7417'];
// had to ask for LLM how to render the income data in a 3D orbit.
// typed the code a few times and then asked for help to clean it up and make it more efficient.
// Array.map() reference for building the media-item records: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map
// Combines video and photo metadata into records that the scene can load and render.
let archiveItems = [
  ...videoFiles.map((filename) => ({
    filename,
    type: 'VIDEO',
    path: `assets/${filename}`,
    video: null,
    image: null
  })),
  ...imageFiles.map((filename) => ({
    filename,
    type: 'PHOTO',
    path: `assets/${filename}`,
    video: null,
    image: null
  }))
  // Income data source: NYU Furman Center, Bushwick: https://www.furmancenter.org/neighborhoods/bushwick/
];
// Holds parsed income data, grouped chart values, search state, and the 2D annotation canvas.
let incomeRecords = [];
let incomeGroups = [];
let incomeBands = [];
let incomeColorValues = [];
let dimIncomeColorValues = [];
let incomeSearch = '';
let incomeAnnotationCanvas;
let incomeAnnotationContext;

// Loads each photo asset and stores the resulting image on its archive record.
function loadPhotos() {
  for (const item of archiveItems) {
    if (item.type !== 'PHOTO') continue;
    loadImage(
      item.path,
      (image) => {
        item.image = image;
      },
      () => console.error(`Could not load photo: ${item.path}`)
    );
  }
}

// p5.js createCanvas(), camera(), and perspective(): https://p5js.org/reference/p5/createCanvas/ | https://p5js.org/reference/p5/camera/ | https://p5js.org/reference/p5/perspective/
// Initializes the 3D canvas, search and annotation UI, income data, and local video assets.
function setup() {
  loadPhotos();
  const canvas = createCanvas(windowWidth, windowHeight, WEBGL);
  canvas.elt.style.position = 'fixed';
  canvas.elt.style.inset = '0';
  canvas.elt.style.zIndex = '0';
// figuring out camera angle was a deffuclt process, I had to ask for LLM help to figure it out,
//  I had to try many different values for the camera and perspective functions to get the right angle and view of the orbit and media items.
  camera(0, 0, 1800, 0, 0, 0, 0, 1, 0);
  perspective(PI / 3, width / height, 1, 5000);
  createSearchBar();
  createIncomeAnnotationLayer();
  loadIncomeData();

  for (const item of archiveItems) {
    if (item.type !== 'VIDEO') continue;
// p5.js createVideo() and MDN media error/play events: https://p5js.org/reference/p5/createVideo/ | https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/error_event | https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play
    const video = createVideo(item.path);
    item.video = video;
    video.elt.muted = true;
    video.elt.playsInline = true;
    video.elt.preload = 'metadata';
    video.elt.loop = true;
    video.elt.addEventListener('error', () => {
      console.error(`Could not load video: ${item.path}`);
    });
    video.hide();
    video.elt.play().catch((error) => {
      console.warn(`Video playback unavailable: ${item.path}`, error);
    });
  }
}
// DOM input creation, attributes, events, and insertion: https://developer.mozilla.org/en-US/docs/Web/API/Document/createElement | https://developer.mozilla.org/en-US/docs/Web/API/Element/setAttribute | https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener | https://developer.mozilla.org/en-US/docs/Web/API/Node/appendChild
// Adds a searchable input for finding and highlighting a place in the income orbit.
function createSearchBar() {
  const style = document.createElement('style');
  style.textContent = `
    body { margin: 0; overflow: hidden; background: #270927; color: #eef4f7; font-family: Arial, sans-serif; }
    #income-search {
      position: fixed; z-index: 2; top: 18px; left: 50%; width: min(380px, calc(100vw - 32px));
      transform: translateX(-50%); padding: 11px 14px; color: #eef4f7;
      background: rgba(39, 13, 56, 0.88); border: 1px solid #8e616e; border-radius: 3px;
      box-shadow: 0 4px 24px #0008; font: 14px Arial, sans-serif; outline: none;
    }
    #income-search:focus { border-color: #e87067; box-shadow: 0 0 0 2px #e8c16733, 0 4px 24px #0008; }
    #income-search::placeholder { color: #d2cdcd; }
  `;
  document.head.appendChild(style);
  const search = document.createElement('input');
  search.id = 'income-search';
  search.type = 'search';
  search.placeholder = 'Search a place to highlight in the orbit';
  search.setAttribute('aria-label', 'Search places in the income visualization');
  search.title = 'Each pair shows 2000 and 2020–2024. Bands progress from lowest to highest income.';
  search.addEventListener('input', () => {
    incomeSearch = search.value.trim().toLowerCase();
  });
  document.body.appendChild(search);
}
// DOM canvas creation and the Canvas 2D context: https://developer.mozilla.org/en-US/docs/Web/API/Document/createElement | https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/getContext
// Creates a transparent 2D overlay for income labels and sizes it for the current display.
function createIncomeAnnotationLayer() {
  incomeAnnotationCanvas = document.createElement('canvas');
  incomeAnnotationCanvas.setAttribute('aria-hidden', 'true');
  incomeAnnotationCanvas.style.position = 'fixed';
  incomeAnnotationCanvas.style.inset = '0';
  incomeAnnotationCanvas.style.zIndex = '1';
  incomeAnnotationCanvas.style.pointerEvents = 'none';
  document.body.appendChild(incomeAnnotationCanvas);
  incomeAnnotationContext = incomeAnnotationCanvas.getContext('2d');
  resizeIncomeAnnotationLayer();
}
// Canvas sizing for high-density displays and setTransform(): https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio | https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/setTransform
// Resizes the annotation overlay and scales its drawing context for high-density screens.
function resizeIncomeAnnotationLayer() {
  if (!incomeAnnotationCanvas || !incomeAnnotationContext) return;
  const pixelRatio = window.devicePixelRatio || 1;
  incomeAnnotationCanvas.width = Math.round(windowWidth * pixelRatio);
  incomeAnnotationCanvas.height = Math.round(windowHeight * pixelRatio);
  incomeAnnotationCanvas.style.width = `${windowWidth}px`;
  incomeAnnotationCanvas.style.height = `${windowHeight}px`;
  incomeAnnotationContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}
// Canvas 2D text and rectangle drawing methods: https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D
// Displays the selected place's year labels and income-band percentages in the overlay.
function drawIncomeAnnotation(group) {
  if (!incomeAnnotationContext) return;
  const context = incomeAnnotationContext;
  context.clearRect(0, 0, windowWidth, windowHeight);
  if (!group) return;

  const tableWidth = Math.min(520, windowWidth - 32);
  const left = (windowWidth - tableWidth) / 2;
  const top = Math.max(88, windowHeight - 154);
  const firstYearX = left + tableWidth * 0.66;
  const secondYearX = left + tableWidth * 0.84;

  // Draws outlined, readable text in the income annotation panel.
  function drawLabel(text, x, y, font, align) {
    context.font = font;
    context.textAlign = align || 'left';
    context.lineWidth = 3;
    context.strokeStyle = 'rgba(7, 11, 16, 0.95)';
    context.strokeText(text, x, y);
    context.fillStyle = '#eef4f7';
    context.fillText(text, x, y);
  }
  drawLabel(`${group.name} · ${group.geography}`, windowWidth / 2, top, 'bold 14px Arial', 'center');
  drawLabel(group.records[0].year, firstYearX, top + 24, 'bold 12px Arial', 'center');
  drawLabel(group.records[1].year, secondYearX, top + 24, 'bold 12px Arial', 'center');
  incomeBands.forEach((band, bandIndex) => {
    const y = top + 44 + bandIndex * 17;
    context.fillStyle = incomeColors[bandIndex % incomeColors.length];
    context.fillRect(left + 2, y - 9, 8, 8);
    drawLabel(band, left + 16, y, '11px Arial');
    drawLabel(`${group.records[0].values[bandIndex]}%`, firstYearX, y, '12px Arial', 'center');
    drawLabel(`${group.records[1].values[bandIndex]}%`, secondYearX, y, '12px Arial', 'center');
  });
}
// Fetching the local CSV and reading its response: https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch | https://developer.mozilla.org/en-US/docs/Web/API/Response/ok | https://developer.mozilla.org/en-US/docs/Web/API/Response/text
// Data source: NYU Furman Center, Bushwick: https://www.furmancenter.org/neighborhoods/bushwick/
// Fetches and validates the income CSV, groups records by place, and prepares chart colors.
async function loadIncomeData() {
  try {
    const response = await fetch('income_distribution_data.csv');
    if (!response.ok) throw new Error(`CSV request failed (${response.status})`);
    const parsed = parseCsv(await response.text());
    if (parsed.length < 2) throw new Error('CSV contains no data rows');

    const headers = parsed[0].map((header) => header.replace(/\s+/g, ' ').trim());
    const nameIndex = headers.indexOf('Name');
    const geographyIndex = headers.indexOf('Geography');
    const levelIndex = headers.indexOf('Level');
    const yearIndex = headers.indexOf('year');
    const incomeIndexes = headers
      .map((header, index) => ({ header, index }))
      .filter(({ header }) => header.includes('$'));
    if ([nameIndex, geographyIndex, levelIndex, yearIndex].includes(-1) || incomeIndexes.length === 0) {
      throw new Error('CSV is missing expected geography, year, or income columns');
    }
    incomeBands = incomeIndexes.map(({ header }) => header);
    document.getElementById('income-search').title =
      `Each pair shows 2000 and 2020–2024. Color bands progress from lowest to highest income: ${incomeBands.join('; ')}.`;

    incomeRecords = parsed.slice(1).map((cells, rowIndex) => {
      if (cells.length !== headers.length) {
        throw new Error(`CSV row ${rowIndex + 2} has ${cells.length} columns; expected ${headers.length}`);
      }
      const values = incomeIndexes.map(({ index }) => Number.parseFloat(cells[index].replace('%', '').trim()));
      if (values.some((value) => !Number.isFinite(value))) {
        throw new Error(`CSV row ${rowIndex + 2} contains an invalid income percentage`);
      }
      return {
        name: cells[nameIndex],
        geography: cells[geographyIndex],
        level: cells[levelIndex],
        year: cells[yearIndex],
        values
      };
    });
    const groups = new Map();
    for (const record of incomeRecords) {
      if (!groups.has(record.geography)) {
        groups.set(record.geography, {
          geography: record.geography,
          name: record.name,
          level: record.level,
          records: []
        });
      }
      groups.get(record.geography).records.push(record);
    }
    incomeGroups = Array.from(groups.values()).map((group) => ({
      ...group,
      records: group.records.sort((first, second) => first.year.localeCompare(second.year))
    }));
    if (incomeGroups.some((group) => group.records.length !== 2)) {
      throw new Error('Each place must contain data for both time periods');
    }
    incomeColorValues = incomeColors.map((value) => color(value));
    dimIncomeColorValues = incomeColorValues.map((value) => lerpColor(value, color(7, 11, 16), 0.78));
  } catch (error) {
    const search = document.getElementById('income-search');
    search.disabled = true;
    search.placeholder = 'Income data could not be loaded';
    console.error('Unable to load income distribution data:', error);
  }
}
// This is a small custom CSV parser; RFC 4180 documents the common CSV quoting and field conventions: https://www.rfc-editor.org/rfc/rfc4180
// Parses comma-separated rows while supporting quoted fields, escaped quotes, and line breaks.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');

  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (character === '"') {
        quoted = false;
      } else {
        cell += character;
      }
    } else if (character === '"' && cell.length === 0) {
      quoted = true;
    } else if (character === ',') {
      row.push(cell);
      cell = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && source[index + 1] === '\n') index++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += character;
    }
  }

  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
// p5.js WEBGL drawing, lighting, transforms, materials, and geometry: https://p5js.org/reference/
// Renders the orbiting media and income data, then draws any active search annotation.
function draw() {
  background(7, 11, 16);
  orbitControl();
  ambientLight(110);
  directionalLight(210, 230, 255, -0.5, 0.7, -1);

  const mediaRotationY = frameCount * 0.0007;
  push();
  rotateY(mediaRotationY);
  rotateX(-0.15);

  for (let index = 0; index < archiveItems.length; index++) {
    const item = archiveItems[index];
    const position = getMediaPosition(index);

    stroke(color(56, 111, 125, 150));
    strokeWeight(1);
    line(0, 0, 0, position.x, position.y, position.z);

    push();
    translate(position.x, position.y, position.z);

    if (item.image) {
      noStroke();
      texture(item.image);
      plane(mediaSize, mediaSize);
    } else if (item.video && item.video.elt.readyState >= 2) {
      noStroke();
      texture(item.video);
      plane(mediaSize, mediaSize);
    } else {
      noStroke();
      ambientMaterial(item.type === 'VIDEO' ? 39 : 75, 110, 125);
      plane(mediaSize, mediaSize);
    }

    push();
    translate(0, mediaSize * 0.62, 2);
    fill(235, 249, 252);
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(18);
    text(String(index + 1).padStart(2, '0'), 0, 0);
    pop();
    pop();
  }
  pop();

  push();
  if (!incomeSearch) {
    rotateY(mediaRotationY);
    rotateX(-0.15);
  }
  const focusedGroup = drawIncomeOrbit();
  pop();
  drawIncomeAnnotation(focusedGroup);
}
// p5.js WEBGL primitives/transforms and JavaScript Array.filter()/map()/reduce(): https://p5js.org/reference/ | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce
// Draws each place's income bands around the orbit and highlights matching search results.
function drawIncomeOrbit() {
  const matchingGroups = incomeGroups.filter((group) =>
    `${group.name} ${group.geography}`.toLowerCase().includes(incomeSearch)
  );
  const matchedGeographies = new Set(matchingGroups.map((group) => group.geography));
  const focusedGeography = matchingGroups.length ? matchingGroups[0].geography : '';

  incomeGroups.forEach((group, groupIndex) => {
    const focused = incomeSearch && group.geography === focusedGeography;
    const position = focused
      ? { x: 0, y: 0, z: 1, angle: Math.PI / 2 }
      : getIncomePosition(groupIndex);
    const matched = matchedGeographies.has(group.geography);
    const tangent = focused ? { x: 1, y: 0, z: 0 } : {
      x: -Math.sin(position.angle),
      y: 0,
      z: Math.cos(position.angle)
    };
    group.records.forEach((record, yearIndex) => {
      const side = yearIndex === 0 ? -1 : 1;
      const sideOffset = side * (focused ? incomeSegmentSize * 1.5 : incomeSegmentSize * 0.7);
      const totalHeight = record.values.reduce((total, value) => total + value * 1.25, 0);
      const markerRadius = incomeOrbitRadius - 4;
      push();
      if (focused) {
        translate(sideOffset, -totalHeight / 2 - 12, incomeOrbitRadius + 18);
      } else {
        translate(
          position.x * markerRadius + tangent.x * sideOffset,
          position.y * markerRadius,
          position.z * markerRadius + tangent.z * sideOffset
        );
      }
      noStroke();
      if (matched && incomeSearch) {
        ambientMaterial(255, 215, 105);
      } else {
        ambientMaterial(yearIndex === 0 ? 132 : 244, yearIndex === 0 ? 218 : 187, yearIndex === 0 ? 235 : 108);
      }
      sphere(matched && incomeSearch ? 8 : 4, 5, 4);
      pop();

      let stackLength = 0;
      record.values.forEach((value, bandIndex) => {
        const segmentLength = value * 1.25;
        if (segmentLength <= 0) return;
        const centerRadius = incomeOrbitRadius + stackLength + segmentLength / 2;
        const offset = matched && incomeSearch && !focused ? incomeSegmentSize * 0.9 : 0;
        push();
        if (focused) {
          translate(sideOffset, -totalHeight / 2 + stackLength + segmentLength / 2, incomeOrbitRadius + 18);
        } else {
          translate(
            position.x * centerRadius + tangent.x * (sideOffset + offset),
            position.y * centerRadius,
            position.z * centerRadius + tangent.z * (sideOffset + offset)
          );
          rotateY(Math.atan2(position.x, position.z));
          rotateX(-Math.asin(position.y));
        }
        if (matched && incomeSearch) {
          stroke(255, 247, 206);
          strokeWeight(1.5);
        } else {
          noStroke();
        }
        ambientMaterial(incomeSearch && !matched
          ? dimIncomeColorValues[bandIndex]
          : incomeColorValues[bandIndex]);
        const segmentWidth = matched && incomeSearch ? incomeSegmentSize * 2.4 : incomeSegmentSize;
        if (focused) {
          box(segmentWidth, segmentLength, incomeSegmentSize);
        } else {
          box(segmentWidth, segmentWidth, segmentLength);
        }
        pop();
        stackLength += segmentLength;
      });
    });

  });
  return incomeSearch ? matchingGroups[0] || null : null;
}
// Custom spherical point placement uses JavaScript trigonometry: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math
// Returns a normalized 3D point for positioning an income group around the sphere.
function getIncomePosition(index) {
  const vertical = 1 - (2 * (index + 0.5)) / incomeGroups.length;
  const horizontalRadius = Math.sqrt(1 - vertical * vertical);
  const angle = Math.PI * (3 - Math.sqrt(5)) * index;
  return {
    x: Math.cos(angle) * horizontalRadius,
    y: vertical,
    z: Math.sin(angle) * horizontalRadius,
    angle
  };
}
// Custom spherical point placement uses JavaScript trigonometry: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math
// Returns a 3D orbit position for a photo or video based on its order in the archive.
function getMediaPosition(index) {
  const vertical = 1 - (2 * (index + 0.5)) / archiveItems.length;
  const horizontalRadius = Math.sqrt(1 - vertical * vertical);
  const angle = Math.PI * (3 - Math.sqrt(5)) * index;
  return {
    x: Math.cos(angle) * horizontalRadius * orbitRadius,
    y: vertical * orbitRadius,
    z: Math.sin(angle) * horizontalRadius * orbitRadius
  };
}

// p5.js resize callback: https://p5js.org/reference/p5/windowResized/
// Updates the WebGL canvas, camera perspective, and income annotation layer after resizing.
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  perspective(PI / 3, width / height, 1, 5000);
  resizeIncomeAnnotationLayer();
}

// p5.js keyboard callback and fullscreen(): https://p5js.org/reference/p5/keyPressed/ | https://p5js.org/reference/p5/fullscreen/
// Toggles fullscreen display when the user presses F.
function keyPressed() {
  if (key === 'f' || key === 'F') {
    fullscreen(!fullscreen());
  }
}
