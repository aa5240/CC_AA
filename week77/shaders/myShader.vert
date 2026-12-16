// Set medium float precision for GPU calculations.
precision mediump float;

// aPosition is the original vertex position supplied by p5.js geometry.
attribute vec3 aPosition;

// aNormal is the vertex direction used to move a position outward or inward.
attribute vec3 aNormal;

// aTexCoord is the vertex's texture coordinate from 0.0 to 1.0.
attribute vec2 aTexCoord;

// uModelViewMatrix converts geometry positions from model/world space to view/camera space.
uniform mat4 uModelViewMatrix;

// uProjectionMatrix converts view/camera space positions into screen/clip space.
uniform mat4 uProjectionMatrix;

// u_time is set by SouNDvIZ.js and controls the wave's animation phase.
uniform float u_time;

// u_bass is set by SouNDvIZ.js and controls the strength of vertex displacement.
uniform float u_bass;

// Send the original texture coordinate to the fragment shader.
varying vec2 vTexCoord;

// Send this vertex's calculated displacement amount to the fragment shader.
varying float vDisplacement;

void main() {
  // Copy the current vertex texture coordinate for per-pixel interpolation.
  vTexCoord = aTexCoord;

  // Create a sine wave along the x-axis.
  // u_time * 5.0 moves the wave over time, and aPosition.x * 0.05 controls its spacing.
  float wave = sin(aPosition.x * 0.05 + u_time * 5.0);

  // Multiply the wave (-1.0 to 1.0) by bass energy and 40.0.
  // This produces the signed distance that the vertex will move.
  float totalDisplacement = wave * u_bass * 40.0;

  // Store displacement for the matching varying in the fragment shader.
  vDisplacement = totalDisplacement;

  // Multiply the normal by displacement, then add it to the original position.
  // This moves each vertex along its surface normal.
  vec3 displacedPosition = aPosition + aNormal * totalDisplacement;

  // Apply model-view and projection matrices to place the displaced vertex on screen.
  // vec4(..., 1.0) adds a homogeneous-coordinate value for matrix calculations.
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(displacedPosition, 1.0);
}