precision mediump float;

varying vec2 vTexCoord;

uniform float u_time;
uniform float u_confidence; // Passed from p5: 1.0 = certain, 0.0 = unsure

// Simple pseudo-random static generator for GPU
float randomStatic(vec2 st) {
    return fract(sin(dot(st.xy + u_time * 0.1, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
    vec2 st = vTexCoord;

    // 1. Confident state: Smooth, vibrant animated gradient
    vec3 cleanColor = vec3(
        0.5 + 0.5 * sin(u_time + st.x * 6.0),
        0.5 + 0.5 * cos(u_time + st.y * 6.0),
        0.85
    );

    // 2. Uncertain state: Grainy visual static
    float grain = randomStatic(st);
    vec3 noiseColor = vec3(grain);

    // 3. Measure uncertainty (higher value = more confusion)
    float uncertainty = 1.0 - u_confidence;

    // 4. Blend clean visuals into static based on uncertainty level
    vec3 finalColor = mix(cleanColor, noiseColor, uncertainty * 0.75);

    gl_FragColor = vec4(finalColor, 1.0);
}