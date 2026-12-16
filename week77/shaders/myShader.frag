// Set medium float precision for mobile-friendly GPU calculations.
precision mediump float;

// vTexCoord arrives from the vertex shader and is interpolated between vertices.
// It represents the current pixel's horizontal and vertical position from 0.0 to 1.0.
varying vec2 vTexCoord;

// vDisplacement arrives from the vertex shader with the same name and type.
// It represents how far the vertex position was moved along its normal.
varying float vDisplacement;

// u_time is set in SouNDvIZ.js with millis() / 2500 * 0.7.
// It controls the speed and phase of the red and green color animations.
uniform float u_time;

// u_bass is set to normalized low-frequency FFT energy (0.0 to 1.0).
// It changes the red color pattern and the vertex displacement.
uniform float u_bass;

// u_treble is set to normalized high-frequency FFT energy (0.0 to 1.0).
// It changes the green color pattern.
uniform float u_treble;

void main() {
  // Multiply u_time to change the red animation speed.
  // Multiply vTexCoord.x by 6.28 to create one cycle across the screen width.
  // Add u_bass * 3.0 so stronger bass changes the red wave phase.
  // sin(...) returns -1.0 to 1.0, then * 0.5 + 0.5 converts it to 0.0 to 1.0.
  float r = sin(u_time * 2.0 + vTexCoord.x * 6.28 + u_bass * 3.0) * 0.5 + 0.5;

  // Multiply u_time to give green a slightly different animation speed.
  // Multiply vTexCoord.y by 6.28 to create one cycle across the screen height.
  // Add u_treble * 4.0 so stronger treble changes the green wave phase.
  // cos(...) is converted from -1.0 to 1.0 into 0.0 to 1.0.
  float g = cos(u_time * 2.5 + vTexCoord.y * 6.28 + u_treble * 4.0) * 0.5 + 0.5;

  // Start at a base blue value of 0.3.
  // Scale vDisplacement by 0.05 so extreme vertex movement has a visible but limited effect.
  // clamp(...) keeps the final blue value between 0.0 and 1.0.
  float b = clamp(0.3 + vDisplacement * 0.05, 0.0, 1.0);

  // Package red, green, blue, and alpha (fully opaque) into a color.
  // gl_FragColor assigns that color to the pixel currently being processed.
  gl_FragColor = vec4(r, g, b, 1.0);
}