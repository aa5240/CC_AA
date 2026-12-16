// Vertex shader: maps each canvas-rectangle vertex to screen space and forwards
// texture coordinates to the fragment shader. p5.js supplies the attributes
// and matrices below, while myShader.frag uses vTexCoord to shade each pixel.
attribute vec3 aPosition;
attribute vec2 aTexCoord;

uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;

varying vec2 vTexCoord;

void main() {
  // Forward the normalized texture coordinate (0.0 to 1.0) for this vertex.
  // The fragment shader interpolates these values across the rectangle.
  vTexCoord = aTexCoord;

  // Convert the local 3D vertex position into clip/screen position.
  // Usage in MLFACE.js: shader(myShader) then draw a full-screen rectangle,
  // which causes this vertex shader to run for every part of that rectangle.
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}