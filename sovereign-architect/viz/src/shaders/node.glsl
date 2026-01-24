// Node Shader for Capital River Visualization
// Glassmorphism nodes representing financial entities

// Vertex Shader
#ifdef VERTEX_SHADER
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat3 normalMatrix;
uniform float time;
uniform float pulseIntensity;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec2 vUv;
varying float vPulse;

void main() {
    vNormal = normalize(normalMatrix * normal);
    vUv = uv;

    // Gentle breathing animation
    float breathe = 1.0 + sin(time * 1.5) * 0.02 * pulseIntensity;
    vec3 scaledPosition = position * breathe;

    vec4 mvPosition = modelViewMatrix * vec4(scaledPosition, 1.0);
    vViewPosition = -mvPosition.xyz;

    // Pulse factor for fragment shader
    vPulse = (sin(time * 2.0) + 1.0) * 0.5;

    gl_Position = projectionMatrix * mvPosition;
}
#endif

// Fragment Shader
#ifdef FRAGMENT_SHADER
precision highp float;

uniform vec3 nodeColor;
uniform vec3 glowColor;
uniform float opacity;
uniform float metalness;
uniform float roughness;
uniform float glowIntensity;
uniform samplerCube envMap;
uniform float time;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec2 vUv;
varying float vPulse;

// Schlick Fresnel approximation
vec3 fresnelSchlick(float cosTheta, vec3 F0) {
    return F0 + (1.0 - F0) * pow(1.0 - cosTheta, 5.0);
}

// Simple GGX distribution
float distributionGGX(vec3 N, vec3 H, float roughness) {
    float a = roughness * roughness;
    float a2 = a * a;
    float NdotH = max(dot(N, H), 0.0);
    float NdotH2 = NdotH * NdotH;

    float nom = a2;
    float denom = (NdotH2 * (a2 - 1.0) + 1.0);
    denom = 3.14159265 * denom * denom;

    return nom / denom;
}

void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPosition);
    vec3 R = reflect(-V, N);

    // Environment reflection
    vec3 envColor = textureCube(envMap, R).rgb;

    // PBR-inspired lighting
    vec3 F0 = mix(vec3(0.04), nodeColor, metalness);
    vec3 fresnel = fresnelSchlick(max(dot(N, V), 0.0), F0);

    // Base color with metalness
    vec3 baseColor = mix(nodeColor, envColor, metalness * 0.5);

    // Add glow effect
    float glowFactor = pow(1.0 - max(dot(N, V), 0.0), 3.0) * glowIntensity;
    vec3 glow = glowColor * glowFactor * (0.5 + vPulse * 0.5);

    // Combine
    vec3 finalColor = baseColor + glow;
    finalColor = mix(finalColor, fresnel, 0.3);

    // Rim lighting for depth
    float rim = 1.0 - max(dot(N, V), 0.0);
    rim = pow(rim, 4.0);
    finalColor += nodeColor * rim * 0.5;

    // Glass-like transparency
    float alpha = opacity + glowFactor * 0.3;
    alpha = clamp(alpha, 0.0, 0.95);

    gl_FragColor = vec4(finalColor, alpha);
}
#endif
