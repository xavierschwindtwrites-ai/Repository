// Flow Shader for Capital River Visualization
// Liquid Glassmorphism aesthetic with animated financial flows

// Vertex Shader
#ifdef VERTEX_SHADER
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat3 normalMatrix;
uniform float time;
uniform float flowSpeed;

varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vPosition;
varying float vFlow;

void main() {
    vNormal = normalize(normalMatrix * normal);
    vUv = uv;
    vPosition = position;

    // Calculate flow animation along the edge
    vFlow = fract(uv.x - time * flowSpeed);

    // Add subtle wave displacement for liquid effect
    vec3 displaced = position;
    displaced.y += sin(position.x * 2.0 + time) * 0.05;
    displaced.z += cos(position.x * 1.5 + time * 0.8) * 0.03;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}
#endif

// Fragment Shader
#ifdef FRAGMENT_SHADER
precision highp float;

uniform vec3 healthColor;      // Color based on flow health (green/amber/red)
uniform float opacity;
uniform float glassiness;
uniform float flowIntensity;
uniform sampler2D envMap;
uniform float time;

varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vPosition;
varying float vFlow;

// Fresnel effect for glass-like appearance
float fresnel(vec3 viewDir, vec3 normal, float power) {
    return pow(1.0 - max(dot(viewDir, normal), 0.0), power);
}

// Smooth pulse for flow animation
float flowPulse(float t, float width) {
    return smoothstep(0.0, width, t) * smoothstep(width * 2.0, width, t);
}

void main() {
    vec3 viewDir = normalize(-vPosition);

    // Base glass color with health tint
    vec3 baseColor = healthColor;

    // Fresnel effect for glass edges
    float fresnelFactor = fresnel(viewDir, vNormal, 3.0);

    // Flow pulse animation
    float pulse = flowPulse(vFlow, 0.15) * flowIntensity;

    // Combine colors
    vec3 glassColor = mix(baseColor, vec3(1.0), fresnelFactor * glassiness);
    vec3 flowColor = baseColor * (1.0 + pulse * 2.0);
    vec3 finalColor = mix(glassColor, flowColor, pulse);

    // Add subtle shimmer
    float shimmer = sin(vUv.x * 50.0 + time * 2.0) * 0.02 + 0.98;
    finalColor *= shimmer;

    // Alpha with fresnel and pulse
    float alpha = opacity + fresnelFactor * 0.2 + pulse * 0.3;
    alpha = clamp(alpha, 0.0, 1.0);

    gl_FragColor = vec4(finalColor, alpha);
}
#endif
