// BushwickViz.js is a personal experimtation file, I am trying to visualize gathered data from Bushwick, brooklyn.
// I am experimenting with features that exist with the help of Visual Studio as a way to create a search visual languge
// I am trying to see what is possible with a demographical sketch in an orbit
const dataFile = 'Bushwick demographic - Sheet1.csv';
const orbitRadius = 320;
const valueRadius = 280;
const yearColors = ['#cbbca9', '#f0b429', '#9e7516', '#ad2f18', '#d1ad2d', '#cf7417', '#d2b84b'];

let indicators = [];
let activeIndicator = null;
let yearColorValues = [];
let dimYearColorValues = [];
let indicatorSelect;
let resetViewButton;
let annotationCanvas;
let annotationContext;
let clickTargets = [];
let pressPosition = null;
let zoomScale = 1;
let zoomFocus = null;
// figuring out the camera functions and how they can zoom in with a search bar. I outsourced the code to a forum and LLM helped me understand how to implement it, and I am trying to see if I can make it work with my data.
function setup() {
  const canvas = createCanvas(windowWidth, windowHeight, WEBGL);
  canvas.elt.style.position = 'fixed';
  canvas.elt.style.inset = '0';
  canvas.elt.style.zIndex = '0';
  camera(0, 0, 1400, 0, 0, 0, 0, 1, 0);
  perspective(PI / 3, width / height, 1, 3000);
  createControls();
  createAnnotationLayer();
  loadData();
}

function createControls() {
  const style = document.createElement('style');
  style.textContent = `
    body { margin: 0; overflow: hidden; background: #070b10; color: #eef4f7; font-family: Arial, sans-serif; }
    #data-indicator {
      position: fixed; z-index: 2; top: 18px; left: 50%; width: min(380px, calc(100vw - 32px));
      transform: translateX(-50%); padding: 10px 12px; color: #eef4f7;
      background: rgba(15, 20, 28, 0.94); border: 1px solid #8e616e; border-radius: 3px;
      box-shadow: 0 4px 24px #0008; font: 14px Arial, sans-serif;
    }
    #data-help {
      position: fixed; z-index: 2; top: 64px; left: 50%; transform: translateX(-50%);
      width: min(460px, calc(100vw - 32px)); color: #d2cdcd; text-align: center;
      font: 12px Arial, sans-serif; pointer-events: none; text-shadow: 0 1px 3px #000;
    }
    #reset-view {
      position: fixed; z-index: 2; top: 100px; left: 50%; transform: translateX(-50%);
      padding: 8px 12px; color: #eef4f7; background: rgba(15, 20, 28, 0.94);
      border: 1px solid #8e616e; border-radius: 3px; cursor: pointer;
      box-shadow: 0 4px 24px #0008; font: 13px Arial, sans-serif;
    }
  `;
  document.head.appendChild(style);

  indicatorSelect = document.createElement('select');
  indicatorSelect.id = 'data-indicator';
  indicatorSelect.setAttribute('aria-label', 'Choose an indicator from the category list');
  indicatorSelect.disabled = true;
  const loadingOption = document.createElement('option');
  loadingOption.value = '';
  loadingOption.textContent = 'Loading available indicators...';
  indicatorSelect.appendChild(loadingOption);
  indicatorSelect.addEventListener('change', () => {
    const index = Number.parseInt(indicatorSelect.value, 10);
    activeIndicator = Number.isInteger(index) ? indicators[index] || null : null;
  });
  document.body.appendChild(indicatorSelect);

  const help = document.createElement('div');
  help.id = 'data-help';
  help.textContent = 'Choose an indicator or click its orbit to zoom in and view year-by-year values.';
  document.body.appendChild(help);

  resetViewButton = document.createElement('button');
  resetViewButton.id = 'reset-view';
  resetViewButton.type = 'button';
  resetViewButton.textContent = 'Reset view';
  resetViewButton.hidden = true;
  resetViewButton.addEventListener('click', resetView);
  document.body.appendChild(resetViewButton);
}

function createAnnotationLayer() {
  annotationCanvas = document.createElement('canvas');
  annotationCanvas.setAttribute('aria-hidden', 'true');
  annotationCanvas.style.position = 'fixed';
  annotationCanvas.style.inset = '0';
  annotationCanvas.style.zIndex = '1';
  annotationCanvas.style.pointerEvents = 'none';
  document.body.appendChild(annotationCanvas);
  annotationContext = annotationCanvas.getContext('2d');
  resizeAnnotationLayer();
}

function resizeAnnotationLayer() {
  if (!annotationCanvas || !annotationContext) return;
  const pixelRatio = window.devicePixelRatio || 1;
  annotationCanvas.width = Math.round(windowWidth * pixelRatio);
  annotationCanvas.height = Math.round(windowHeight * pixelRatio);
  annotationCanvas.style.width = `${windowWidth}px`;
  annotationCanvas.style.height = `${windowHeight}px`;
  annotationContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

async function loadData() {
  try {
    const response = await fetch(dataFile);
    if (!response.ok) throw new Error(`CSV request failed (${response.status})`);
    const rows = parseCsv(await response.text());
    if (rows.length < 2) throw new Error('CSV contains no data rows');

    const headers = rows[0].map((header) => header.replace(/\s+/g, ' ').trim());
    const yearColumns = headers
      .map((header, index) => ({ year: header, index }))
      .filter(({ year }) => /^\d{4}$/.test(year));
    if (headers[0].toLowerCase() !== 'indicator' || yearColumns.length === 0) {
      throw new Error('CSV is missing the expected Indicator and year columns');
    }

    let category = 'Bushwick';
    for (let rowIndex = 1; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex];
      const name = (row[0] || '').trim();
      if (!name || /^(indicator|ndicator)$/i.test(name)) continue;
      if (row.length > headers.length) {
        throw new Error(`CSV row ${rowIndex + 1} has more columns than the header`);
      }

      const values = yearColumns.flatMap(({ year, index }, colorIndex) => {
        const label = (row[index] || '').trim();
        if (!label) return [];
        const value = Number.parseFloat(label.replace(/[$,%\s,]/g, ''));
        if (!Number.isFinite(value)) {
          throw new Error(`CSV row ${rowIndex + 1} has an invalid value for ${year}`);
        }
        return [{ year, colorIndex, value, label }];
      });

      if (values.length === 0) {
        category = name;
        continue;
      }
      indicators.push({ category, name, values });
    }

    if (indicators.length === 0) throw new Error('CSV contains no indicators with numeric values');
    yearColorValues = yearColors.map((value) => color(value));
    dimYearColorValues = yearColorValues.map((value) => lerpColor(value, color(7, 11, 16), 0.78));
    populateIndicatorSelect();
  } catch (error) {
    indicatorSelect.disabled = true;
    indicatorSelect.options[0].textContent = 'Bushwick data could not be loaded';
    console.error('Unable to load Bushwick demographic data:', error);
  }
}

function populateIndicatorSelect() {
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Choose an indicator to view';
  placeholder.selected = true;
  indicatorSelect.replaceChildren(placeholder);

  const categories = new Map();
  indicators.forEach((indicator, index) => {
    if (!categories.has(indicator.category)) categories.set(indicator.category, []);
    categories.get(indicator.category).push({ indicator, index });
  });
  categories.forEach((items, category) => {
    const group = document.createElement('optgroup');
    group.label = category;
    items.forEach(({ indicator, index }) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = indicator.name;
      group.appendChild(option);
    });
    indicatorSelect.appendChild(group);
  });
  indicatorSelect.disabled = false;
}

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

function draw() {
  background(7, 11, 16);
  orbitControl();
  ambientLight(110);
  directionalLight(210, 230, 255, -0.5, 0.7, -1);
  clickTargets = [];

  push();
  rotateY(frameCount * 0.0007);
  rotateX(-0.15);
  scale(zoomScale);
  if (zoomFocus) {
    translate(-zoomFocus.x, -zoomFocus.y, -zoomFocus.z);
  }
  const matchedIndicators = new Set(activeIndicator ? [activeIndicator] : []);
  const hasSelection = Boolean(activeIndicator);

  indicators.forEach((indicator, indicatorIndex) => {
    const position = getIndicatorPosition(indicatorIndex);
    const tangent = { x: -Math.sin(position.angle), y: 0, z: Math.cos(position.angle) };
    const maximum = Math.max(0, ...indicator.values.map(({ value }) => value)) || 1;
    const matched = matchedIndicators.has(indicator);
    const dimmed = hasSelection && !matched;
    let previousPoint = null;
    let previousPickTarget = null;

    indicator.values.forEach(({ year, value, colorIndex }, valueIndex) => {
      const radius = orbitRadius + (value / maximum) * valueRadius;
      const offset = (valueIndex - (indicator.values.length - 1) / 2) * 12;
      const point = {
        x: position.x * radius + tangent.x * offset,
        y: position.y * radius,
        z: position.z * radius + tangent.z * offset
      };
      const yearColor = yearColorValues[colorIndex];
      if (previousPoint) {
        stroke(dimmed ? 56 : yearColor);
        strokeWeight(matched && hasSelection ? 3 : 1.5);
        line(previousPoint.x, previousPoint.y, previousPoint.z, point.x, point.y, point.z);
      }
      push();
      translate(point.x, point.y, point.z);
      const screenPoint = worldToScreen(0, 0, 0);
      if (screenPoint.z >= 0 && screenPoint.z <= 1) {
        const pickTarget = {
          x: screenPoint.x,
          y: screenPoint.y,
          point,
          indicator,
          indicatorIndex
        };
        clickTargets.push(pickTarget);
        if (previousPickTarget) {
          clickTargets.push({
            start: previousPickTarget,
            end: pickTarget,
            indicator,
            indicatorIndex
          });
        }
        previousPickTarget = pickTarget;
      } else {
        previousPickTarget = null;
      }
      noStroke();
      ambientMaterial(dimmed
        ? dimYearColorValues[colorIndex]
        : matched && hasSelection
          ? color(255, 215, 105)
          : yearColor);
      sphere(matched && hasSelection ? 8 : 4.5, 6, 5);
      pop();
      previousPoint = point;
    });
  });
  pop();

  drawAnnotation(activeIndicator);
}

function mousePressed() {
  if (mouseButton === LEFT || mouseButton.left) {
    pressPosition = { x: mouseX, y: mouseY };
  }
}

function mouseReleased() {
  if (!pressPosition) return;
  const movement = Math.hypot(mouseX - pressPosition.x, mouseY - pressPosition.y);
  pressPosition = null;
  if (movement > 6) return;

  const target = findClickedData(mouseX, mouseY);
  if (!target) return;
  activeIndicator = target.indicator;
  indicatorSelect.value = String(target.indicatorIndex);
  zoomFocus = target.point;
  zoomScale = Math.min(2, zoomScale * 1.35);
  resetViewButton.hidden = false;
}

function findClickedData(x, y) {
  let nearestTarget = null;
  let minimumDistance = 18;

  for (const target of clickTargets) {
    let point;
    let focus;
    if (target.start && target.end) {
      const startX = target.start.x;
      const startY = target.start.y;
      const deltaX = target.end.x - startX;
      const deltaY = target.end.y - startY;
      const lengthSquared = deltaX * deltaX + deltaY * deltaY;
      const progress = lengthSquared
        ? Math.max(0, Math.min(1, ((x - startX) * deltaX + (y - startY) * deltaY) / lengthSquared))
        : 0;
      point = { x: startX + deltaX * progress, y: startY + deltaY * progress };
      focus = {
        x: target.start.point.x + (target.end.point.x - target.start.point.x) * progress,
        y: target.start.point.y + (target.end.point.y - target.start.point.y) * progress,
        z: target.start.point.z + (target.end.point.z - target.start.point.z) * progress
      };
    } else {
      point = target;
      focus = target.point;
    }

    const distance = Math.hypot(x - point.x, y - point.y);
    if (distance < minimumDistance) {
      minimumDistance = distance;
      nearestTarget = {
        indicator: target.indicator,
        indicatorIndex: target.indicatorIndex,
        point: focus
      };
    }
  }
  return nearestTarget;
}

function resetView() {
  zoomScale = 1;
  zoomFocus = null;
  activeIndicator = null;
  indicatorSelect.value = '';
  resetViewButton.hidden = true;
}

function drawAnnotation(indicator) {
  if (!annotationContext) return;
  const context = annotationContext;
  context.clearRect(0, 0, windowWidth, windowHeight);
  if (!indicator) return;

  const panelWidth = Math.min(560, windowWidth - 32);
  const panelHeight = 48 + indicator.values.length * 19;
  const left = (windowWidth - panelWidth) / 2;
  const top = Math.max(78, windowHeight - panelHeight - 22);
  context.fillStyle = 'rgba(7, 11, 16, 0.9)';
  context.fillRect(left, top, panelWidth, panelHeight);
  context.strokeStyle = 'rgba(142, 97, 110, 0.8)';
  context.strokeRect(left, top, panelWidth, panelHeight);

  context.font = 'bold 13px Arial';
  context.textAlign = 'left';
  context.fillStyle = '#eef4f7';
  context.fillText(`${indicator.category}: ${indicator.name}`, left + 12, top + 20, panelWidth - 24);
  indicator.values.forEach(({ year, colorIndex, label }, index) => {
    const y = top + 42 + index * 19;
    context.font = '12px Arial';
    context.textAlign = 'left';
    context.fillStyle = yearColors[colorIndex];
    context.fillText(year, left + 12, y);
    context.textAlign = 'right';
    context.fillStyle = '#eef4f7';
    context.fillText(label, left + panelWidth - 12, y);
  });
}

function getIndicatorPosition(index) {
  const vertical = 1 - (2 * (index + 0.5)) / indicators.length;
  const horizontalRadius = Math.sqrt(1 - vertical * vertical);
  const angle = Math.PI * (3 - Math.sqrt(5)) * index;
  return {
    x: Math.cos(angle) * horizontalRadius,
    y: vertical,
    z: Math.sin(angle) * horizontalRadius,
    angle
  };
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  perspective(PI / 3, width / height, 1, 3000);
  resizeAnnotationLayer();
}

function keyPressed() {
  if (key === 'f' || key === 'F') {
    fullscreen(!fullscreen());
  } else if (key === 'r' || key === 'R') {
    resetView();
  }
}
