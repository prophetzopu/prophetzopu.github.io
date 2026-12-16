import * as THREE from 'three';

// 1. Dynamic Procedural Sky Dome Shader (gradient + drifting clouds + storm/lightning response)
export function createSkyDomeMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uStorminess: { value: 0 }, // 0 = sunny, 1 = raining/stormy
      uFlash: { value: 0 }       // 0..1 lightning flash
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStorminess;
      uniform float uFlash;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 sunnyZenith = vec3(0.14, 0.48, 0.88);
        vec3 sunnyHorizon = vec3(0.62, 0.86, 0.99);
        vec3 stormZenith = vec3(0.07, 0.11, 0.22);
        vec3 stormHorizon = vec3(0.24, 0.31, 0.44);

        vec3 zenith = mix(sunnyZenith, stormZenith, uStorminess);
        vec3 horizon = mix(sunnyHorizon, stormHorizon, uStorminess);
        vec3 col = mix(horizon, zenith, pow(h, 0.58));

        // Soft drifting background sky wisps
        if (dir.y > 0.03) {
          vec2 uv = dir.xz / (dir.y + 0.35) * 1.4 + vec2(uTime * 0.025, uTime * 0.01);
          float n = noise(uv) * 0.65 + noise(uv * 2.3) * 0.35;
          float cloudMask = smoothstep(0.52, 0.82, n) * smoothstep(0.03, 0.25, dir.y);
          vec3 cloudCol = mix(vec3(0.95, 0.98, 1.0), vec3(0.35, 0.42, 0.55), uStorminess);
          col = mix(col, cloudCol, cloudMask * 0.45);
        }

        // Lightning sky flash
        if (uFlash > 0.01) {
          vec3 flashCol = uFlash > 0.72 ? vec3(0.95, 0.97, 1.0) : vec3(0.15, 0.18, 0.34);
          col = mix(col, flashCol, clamp(uFlash * 0.9, 0.0, 1.0));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

// 2. Stylized Animated Ocean Shader (waves + foam crests + Fresnel sun glint)
export function createOceanMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uStorminess: { value: 0 }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying float vElevation;
      varying vec3 vWorldPos;
      varying vec3 vNormal;

      void main() {
        vec3 pos = position;
        float w1 = sin(pos.x * 0.18 + uTime * 2.2) * 0.28;
        float w2 = cos(pos.z * 0.22 + uTime * 1.7) * 0.22;
        float w3 = sin((pos.x + pos.z) * 0.34 - uTime * 2.8) * 0.12;
        pos.y += w1 + w2 + w3;
        vElevation = w1 + w2 + w3;

        // Approximate analytic normal for crisp wave highlights
        float dx = 0.18 * cos(pos.x * 0.18 + uTime * 2.2) * 0.28 + 0.34 * cos((pos.x + pos.z) * 0.34 - uTime * 2.8) * 0.12;
        float dz = -0.22 * sin(pos.z * 0.22 + uTime * 1.7) * 0.22 + 0.34 * cos((pos.x + pos.z) * 0.34 - uTime * 2.8) * 0.12;
        vec3 n = normalize(vec3(-dx, 1.0, -dz));
        vNormal = normalize(normalMatrix * n);

        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uStorminess;
      varying float vElevation;
      varying vec3 vWorldPos;
      varying vec3 vNormal;

      void main() {
        vec3 deepCol = mix(vec3(0.01, 0.34, 0.62), vec3(0.02, 0.20, 0.38), uStorminess);
        vec3 shallowCol = mix(vec3(0.06, 0.66, 0.88), vec3(0.08, 0.44, 0.60), uStorminess);

        float crest = smoothstep(-0.25, 0.45, vElevation);
        vec3 col = mix(deepCol, shallowCol, crest);

        // Shoreline foam around the island (X in [-48..44], Z in [-36..36])
        float edgeX = max(abs(vWorldPos.x + 2.0) - 46.0, 0.0);
        float edgeZ = max(abs(vWorldPos.z) - 36.0, 0.0);
        float shoreDist = length(vec2(edgeX, edgeZ));
        float shoreWave = sin(shoreDist * 2.2 - uTime * 3.5) * 0.5 + 0.5;
        float shoreFoam = (1.0 - smoothstep(0.0, 3.8, shoreDist)) * smoothstep(0.35, 0.8, shoreWave);

        // Seafoam on high crests
        float crestFoam = smoothstep(0.40, 0.58, vElevation);
        col = mix(col, vec3(0.90, 0.97, 1.0), clamp(shoreFoam * 0.75 + crestFoam * 0.55, 0.0, 1.0));

        // Sun specular glint + Fresnel rim
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 lightDir = normalize(vec3(0.5, 0.8, 0.4));
        vec3 halfDir = normalize(lightDir + viewDir);
        float spec = pow(max(dot(normalize(vNormal), halfDir), 0.0), 48.0);
        float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 3.0);

        col += vec3(0.95, 0.98, 1.0) * spec * (0.55 - uStorminess * 0.35);
        col += vec3(0.35, 0.75, 0.95) * fresnel * 0.28;

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

// 3. Rim-Lit & Internal-Lightning Storm Cloud Shader
export function createCloudShaderMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(0x4a5568) },
      uRimColor: { value: new THREE.Color(0x60a5fa) },
      uZapGlow: { value: 0 }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        // Subtle organic billowing along normals
        vec3 displaced = position + normal * (sin(position.x * 3.0 + uTime * 3.2) * cos(position.z * 3.0 + uTime * 2.5) * 0.04);
        vNormal = normalize(normalMatrix * normal);
        vec4 wp = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uRimColor;
      uniform float uZapGlow;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      void main() {
        vec3 n = normalize(vNormal);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 lightDir = normalize(vec3(0.45, 0.85, 0.35));

        float diff = dot(n, lightDir) * 0.5 + 0.5;
        float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 2.4);

        vec3 shadowCol = uBaseColor * 0.55;
        vec3 litCol = uBaseColor * 1.25;
        vec3 col = mix(shadowCol, litCol, diff);

        // Rim highlight
        col += uRimColor * fresnel * (0.45 + uZapGlow * 0.85);

        // Internal crackling electric veins when zapping
        if (uZapGlow > 0.01) {
          float vein = abs(sin(vLocalPos.x * 6.0 + uTime * 22.0) * cos(vLocalPos.y * 7.0 - uTime * 18.0));
          float spark = smoothstep(0.65, 0.95, vein);
          col += vec3(1.0, 0.88, 0.35) * spark * uZapGlow * 1.4;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

// 4. Shimmering Rain Puddle Ripple Shader
export function createPuddleMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.62 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float d = length(p);
        if (d > 1.0) discard;

        float ripple = sin(d * 18.0 - uTime * 6.5) * 0.5 + 0.5;
        float edgeFade = 1.0 - smoothstep(0.7, 1.0, d);
        vec3 waterCol = mix(vec3(0.05, 0.52, 0.86), vec3(0.55, 0.90, 1.0), ripple * 0.55);

        gl_FragColor = vec4(waterCol, uOpacity * edgeFade);
      }
    `
  });
}

// 5. Tidal Wave Caustic Wall Shader
export function createTidalWaveMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec3 pos = position;
        pos.x += sin(pos.z * 0.25 + uTime * 7.0) * 0.45;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;

      void main() {
        float streak = sin(vUv.x * 24.0 + uTime * 9.0) * cos(vUv.y * 12.0 - uTime * 6.0);
        float foam = smoothstep(0.65, 0.98, vUv.y) + smoothstep(0.45, 0.9, streak) * 0.35;
        vec3 base = mix(vec3(0.02, 0.48, 0.76), vec3(0.18, 0.82, 0.95), vUv.y);
        vec3 col = mix(base, vec3(0.92, 0.98, 1.0), clamp(foam, 0.0, 1.0));
        gl_FragColor = vec4(col, 0.82);
      }
    `
  });
}
