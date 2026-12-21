'use client';

import { useEffect, useId, useRef } from 'react';
import {
  mix,
  type PrismTheme,
  REST,
  rotation,
  stillPaths,
  vertexData,
  VIEW,
} from './replay-prism-scene';
import styles from './replay-prism.module.css';

const stillDark = stillPaths('dark');
const stillLight = stillPaths('light');
const INTRO_MS = 1350;
const RIPPLE_MS = 1400;
const STRIDE = 10;

const VERTEX = `
  attribute vec3 aPosition;
  attribute vec3 aColor;
  attribute vec2 aMaterial;
  attribute vec2 aKey;
  uniform mat3 uRotation;
  uniform float uLift;
  uniform float uTime;
  uniform float uIntro;
  uniform vec2 uPointer;
  uniform vec2 uRipple;
  uniform float uRippleAge;
  varying vec3 vColor;
  varying vec3 vObject;
  varying vec2 vMaterial;
  varying float vEnergy;
  void main() {
    vColor = aColor;
    vObject = aPosition;
    vMaterial = aMaterial;
    vec3 pos = aPosition;
    float energy = 0.0;

    // Tactile piano-key displacement: only the 52x7 keycaps move; chassis stays rigid.
    if (aKey.x >= 0.0) {
      // Silky harmonic arpeggio waves gliding continuously across the keyboard.
      float waveA = pow(max(0.0, sin(uTime * 1.85 - aKey.x * 13.0 - aKey.y * 0.95)), 7.0);
      float waveB = pow(max(0.0, sin(uTime * 1.2 + aKey.x * 8.4 + aKey.y * 1.65)), 9.0);
      float waveC = pow(max(0.0, sin(uTime * 2.75 - aKey.x * 21.0 + aKey.y * 2.2)), 10.0) * 0.42;
      float pianoWave = waveA * 0.145 + waveB * 0.105 + waveC * 0.085;

      // Grand opening glissando sweeping every column like a pianist's run.
      float glissando = 0.0;
      if (uIntro >= 0.0) {
        float distIntro = abs(aKey.x - uIntro);
        glissando = exp(-distIntro * distIntro * 68.0) * 0.29 * (1.0 - 0.18 * aKey.y);
      }

      // Interactive finger press: hovering plays neighboring keys like soft depressed chords.
      float fingerPress = 0.0;
      float fingerGlow = 0.0;
      if (uPointer.x >= 0.0) {
        vec2 delta = (aKey - uPointer) * vec2(6.8, 2.2);
        float d2 = dot(delta, delta);
        float press = exp(-d2 * 1.85);
        fingerPress = -press * 0.085;
        fingerGlow = press * 0.92;
      }

      // Click chord ripple expanding outward across the entire 52x7 bed.
      float rippleWave = 0.0;
      if (uRippleAge >= 0.0 && uRippleAge < 1.0) {
        float dist = length((aKey - uRipple) * vec2(2.6, 0.95));
        float front = uRippleAge * 2.85;
        float ring = exp(-pow(dist - front, 2.0) * 32.0) * (1.0 - uRippleAge);
        rippleWave = sin((dist - front) * 14.0) * ring * 0.18;
        energy += ring * 1.15;
      }

      // Keep bottom of the key skirt inside the well so keys never float awkwardly.
      float zShift = clamp(pianoWave + glissando + fingerPress + rippleWave, -0.095, 0.34);
      pos.z += zShift;
      energy += waveA * 0.65 + waveB * 0.48 + waveC * 0.35 + glissando * 3.1 + fingerGlow;
    }

    vEnergy = clamp(energy, 0.0, 1.35);
    vec3 p = uRotation * pos;
    float depth = ${VIEW.distance.toFixed(1)} - p.z;
    gl_Position = vec4(
      p.x * ${((2 * VIEW.focal) / VIEW.width).toFixed(8)},
      (p.y + uLift) * ${((2 * VIEW.focal) / VIEW.height).toFixed(8)} + depth * ${((2 * VIEW.rise) / VIEW.height).toFixed(8)},
      (41.0 / 39.0) * depth - (80.0 / 39.0),
      depth
    );
  }
`;

const FRAGMENT = `
  precision mediump float;
  uniform float uSweep;
  uniform float uLightMode;
  varying vec3 vColor;
  varying vec3 vObject;
  varying vec2 vMaterial;
  varying float vEnergy;
  void main() {
    vec3 color = vColor;
    if (vMaterial.y > 0.5 && vMaterial.y < 1.5) {
      // Satin brushed studio specular sweep across the acrylic face.
      float sheen = smoothstep(-1.9, 1.9, vObject.y) * 0.92;
      float shoulder = exp(-abs(vObject.y - 1.55) * 1.65) * 0.56;
      vec3 tint = mix(vec3(0.135, 0.072, 0.106), vec3(0.06, 0.032, 0.048), uLightMode);
      color += (sheen + shoulder) * tint;
      color += exp(-abs(vObject.x + 2.0) * 0.52) * mix(vec3(0.045, 0.015, 0.035), vec3(0.02, 0.008, 0.015), uLightMode);
    }

    // Traveling optical scan sweep.
    float scan = 1.0 - smoothstep(0.0, 1.15, abs(vObject.x - uSweep));
    vec3 pulseColor = mix(vec3(1.0, 0.72, 0.87), vec3(0.63, 0.1, 0.35), uLightMode);
    color = mix(color, pulseColor, scan * vMaterial.x * 0.65);

    // Piano key luminous strike glow on lifted / hovered / chord-hit keys.
    vec3 keyGlow = mix(vec3(1.0, 0.52, 0.78), vec3(0.88, 0.12, 0.48), uLightMode);
    color = mix(color, keyGlow, clamp(vEnergy * 0.52, 0.0, 0.72));

    gl_FragColor = vec4(color, 1.0);
  }
`;

function currentTheme(): PrismTheme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function makeRenderer(canvas: HTMLCanvasElement, initialTheme: PrismTheme) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    depth: true,
    powerPreference: 'low-power',
    premultipliedAlpha: true,
  });
  if (!gl) return null;

  function shader(type: number, source: string) {
    const object = gl!.createShader(type);
    if (!object) return null;
    gl!.shaderSource(object, source);
    gl!.compileShader(object);
    if (gl!.getShaderParameter(object, gl!.COMPILE_STATUS)) return object;
    gl!.deleteShader(object);
    return null;
  }

  const vertex = shader(gl.VERTEX_SHADER, VERTEX);
  const fragment = shader(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    if (program) gl.deleteProgram(program);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  const buffers: Record<PrismTheme, Float32Array> = {
    dark: vertexData('dark'),
    light: vertexData('light'),
  };
  let activeTheme: PrismTheme = initialTheme;
  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, buffers[activeTheme], gl.STATIC_DRAW);

  const bytes = Float32Array.BYTES_PER_ELEMENT;
  const attrs = [
    { key: 'aPosition', length: 3, offset: 0 },
    { key: 'aColor', length: 3, offset: 3 },
    { key: 'aMaterial', length: 2, offset: 6 },
    { key: 'aKey', length: 2, offset: 8 },
  ];
  for (const { key, length, offset } of attrs) {
    const location = gl.getAttribLocation(program, key);
    if (location < 0) {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      return null;
    }
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, length, gl.FLOAT, false, STRIDE * bytes, offset * bytes);
  }

  const uRotation = gl.getUniformLocation(program, 'uRotation');
  const uLift = gl.getUniformLocation(program, 'uLift');
  const uSweep = gl.getUniformLocation(program, 'uSweep');
  const uTime = gl.getUniformLocation(program, 'uTime');
  const uIntro = gl.getUniformLocation(program, 'uIntro');
  const uPointer = gl.getUniformLocation(program, 'uPointer');
  const uRipple = gl.getUniformLocation(program, 'uRipple');
  const uRippleAge = gl.getUniformLocation(program, 'uRippleAge');
  const uLightMode = gl.getUniformLocation(program, 'uLightMode');

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);

  return {
    setTheme(theme: PrismTheme) {
      if (theme === activeTheme) return;
      activeTheme = theme;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, buffers[theme], gl.STATIC_DRAW);
    },
    draw(opts: {
      pitch: number;
      yaw: number;
      roll: number;
      shift: number;
      scan: number;
      time: number;
      intro: number;
      pointerX: number;
      pointerY: number;
      rippleX: number;
      rippleY: number;
      rippleAge: number;
    }) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(uRotation, false, rotation(opts.pitch, opts.yaw, opts.roll));
      gl.uniform1f(uLift, opts.shift);
      gl.uniform1f(uSweep, opts.scan);
      gl.uniform1f(uTime, opts.time);
      gl.uniform1f(uIntro, opts.intro);
      gl.uniform2f(uPointer, opts.pointerX, opts.pointerY);
      gl.uniform2f(uRipple, opts.rippleX, opts.rippleY);
      gl.uniform1f(uRippleAge, opts.rippleAge);
      gl.uniform1f(uLightMode, activeTheme === 'light' ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, buffers[activeTheme].length / STRIDE);
    },
    resize() {
      const dpr = Math.min(1.65, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.min(1600, Math.round(canvas.clientWidth * dpr)));
      const h = Math.max(1, Math.round((w / VIEW.width) * VIEW.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export function ReplayPrism() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const figureRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const playbackRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const acrylicDark = `${id}-smoked-acrylic`;
  const acrylicLight = `${id}-rose-quartz`;

  useEffect(() => {
    const canvas = canvasRef.current;
    const figure = figureRef.current;
    const viewport = viewportRef.current;
    const playback = playbackRef.current;
    if (!canvas || !figure || !viewport || !playback) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    let renderer: ReturnType<typeof makeRenderer> = null;
    let frame = 0;
    let startedAt = 0;
    let epoch = performance.now();
    let visible = false;
    let introductionPlayed = false;
    let unavailable = false;
    let px = 0,
      py = 0,
      targetX = 0,
      targetY = 0;
    let keyX = -1,
      keyY = -1;
    let rippleX = 0.5,
      rippleY = 0.5,
      rippleStart = -1;

    function request() {
      if (!frame && visible && renderer && !document.hidden && !preference.matches) {
        frame = requestAnimationFrame(render);
      }
    }

    function render(now: number) {
      frame = 0;
      if (!figure || !renderer || !visible || document.hidden || preference.matches) return;
      const elapsedSec = (now - epoch) * 0.001;
      let intro = -1;
      let scan = 9;
      let arcLift = 0;
      let arcPitch = 0;
      let arcYaw = 0;
      let arcRoll = 0;

      if (figure.dataset.motion === 'intro') {
        const progress = Math.min(1, (now - startedAt) / INTRO_MS);
        const arc = Math.sin(Math.PI * progress) ** 1.5;
        intro = progress;
        scan = progress < 0.08 ? -7 : mix(-6.4, 6.4, (progress - 0.08) / 0.92);
        arcPitch = -arc * 0.16;
        arcYaw = arc * 0.24;
        arcRoll = -arc * 0.09;
        arcLift = 0.15 * arc;
        if (progress >= 1) figure.dataset.motion = 'rest';
      }

      // Silky perpetual floating breath (tiny, luxurious, Steinway-calm).
      const floatY = Math.sin(elapsedSec * 0.95) * 0.055;
      const floatPitch = Math.sin(elapsedSec * 0.72) * 0.022;
      const floatYaw = Math.cos(elapsedSec * 0.54) * 0.028;

      const settle = (value: number, target: number) =>
        Math.abs(target - value) < 0.001 ? target : mix(value, target, 0.16);
      px = settle(px, targetX);
      py = settle(py, targetY);

      const rippleAge =
        rippleStart >= 0 ? Math.min(1.1, (now - rippleStart) / RIPPLE_MS) : -1;

      renderer.draw({
        pitch: REST.pitch + floatPitch + arcPitch + py,
        yaw: REST.yaw + floatYaw + arcYaw + px,
        roll: REST.roll + arcRoll,
        shift: floatY + arcLift,
        scan,
        time: elapsedSec,
        intro,
        pointerX: keyX,
        pointerY: keyY,
        rippleX,
        rippleY,
        rippleAge,
      });

      // Continuous smooth piano animation while visible in viewport.
      request();
    }

    function syncTheme() {
      if (!renderer) return;
      renderer.setTheme(currentTheme());
      request();
    }

    function begin() {
      if (!figure || !canvas || !visible || preference.matches || renderer || unavailable) return;
      try {
        renderer = makeRenderer(canvas, currentTheme());
      } catch {
        unavailable = true;
      }
      if (!renderer) {
        unavailable = true;
        return;
      }
      epoch = performance.now();
      renderer.resize();
      figure.dataset.renderer = 'webgl';
      if (!introductionPlayed) replay();
      else request();
    }

    function replay() {
      if (!figure || !renderer || preference.matches) return;
      introductionPlayed = true;
      startedAt = performance.now();
      rippleX = 0.08;
      rippleY = 0.45;
      rippleStart = performance.now();
      figure.dataset.motion = 'intro';
      request();
    }

    function fallback() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      renderer?.dispose();
      renderer = null;
      if (figure) {
        figure.dataset.renderer = 'still';
        figure.dataset.motion = 'rest';
      }
      px = py = targetX = targetY = 0;
      keyX = keyY = -1;
    }

    function preferenceChange() {
      if (preference.matches) fallback();
      else begin();
    }

    function contextLoss(event: Event) {
      event.preventDefault();
      unavailable = true;
      fallback();
    }

    function contextRestored() {
      unavailable = false;
      begin();
    }

    function pointerMove(event: PointerEvent) {
      if (!viewport || !renderer) return;
      const rect = viewport.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width;
      const ny = (event.clientY - rect.top) / rect.height;

      // Map screen coordinates onto the tilted 52x7 keybed region so keys respond under cursor.
      keyX = Math.max(0, Math.min(1, (nx - 0.14) / 0.72));
      keyY = Math.max(0, Math.min(1, (ny - 0.36) / 0.28));

      if (mouse.matches && event.pointerType === 'mouse') {
        targetX = Math.max(-0.08, Math.min(0.08, (nx - 0.5) * 0.16));
        targetY = Math.max(-0.065, Math.min(0.065, (ny - 0.5) * 0.13));
      }
      request();
    }

    function pointerLeave() {
      targetX = targetY = 0;
      keyX = keyY = -1;
      request();
    }

    function pointerDown(event: PointerEvent) {
      if (!viewport || !renderer || preference.matches) return;
      const rect = viewport.getBoundingClientRect();
      rippleX = Math.max(0, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.14) / 0.72));
      rippleY = Math.max(0, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.36) / 0.28));
      rippleStart = performance.now();
      request();
    }

    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(
            ([entry]) => {
              visible = Boolean(entry?.isIntersecting);
              if (!visible) {
                targetX = targetY = 0;
                keyX = keyY = -1;
                if (frame) {
                  cancelAnimationFrame(frame);
                  frame = 0;
                }
                return;
              }
              begin();
              request();
            },
            { threshold: 0.12 },
          );
    if (observer) observer.observe(viewport);
    else {
      visible = true;
      begin();
    }

    const resize =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => {
            if (!renderer) return;
            renderer.resize();
            request();
          });
    resize?.observe(viewport);
    canvas.addEventListener('webglcontextlost', contextLoss);
    canvas.addEventListener('webglcontextrestored', contextRestored);
    viewport.addEventListener('pointermove', pointerMove, { passive: true });
    viewport.addEventListener('pointerdown', pointerDown, { passive: true });
    viewport.addEventListener('pointerleave', pointerLeave);
    playback.addEventListener('click', replay);
    preference.addEventListener('change', preferenceChange);
    document.addEventListener('visibilitychange', request);
    return () => {
      themeObserver.disconnect();
      observer?.disconnect();
      resize?.disconnect();
      fallback();
      canvas.removeEventListener('webglcontextlost', contextLoss);
      canvas.removeEventListener('webglcontextrestored', contextRestored);
      viewport.removeEventListener('pointermove', pointerMove);
      viewport.removeEventListener('pointerdown', pointerDown);
      viewport.removeEventListener('pointerleave', pointerLeave);
      playback.removeEventListener('click', replay);
      preference.removeEventListener('change', preferenceChange);
      document.removeEventListener('visibilitychange', request);
    };
  }, []);

  return (
    <figure
      className={styles.figure}
      ref={figureRef}
      aria-labelledby={`${id}-caption`}
      data-hero-object="contribution-prism"
      data-placeholder="synthetic-activity"
      data-renderer="still"
      data-motion="rest"
    >
      <div className={styles.stage} ref={viewportRef}>
        <div className={styles.light} aria-hidden="true" />
        <div className={styles.shadow} aria-hidden="true" />
        <svg
          aria-hidden="true"
          className={`${styles.still} ${styles.stillDark}`}
          viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
          data-depth-fallback="dark"
        >
          <defs>
            <linearGradient id={acrylicDark} x1="26%" y1="0%" x2="58%" y2="100%">
              <stop stopColor="#583447" />
              <stop offset=".52" stopColor="#321f2c" />
              <stop offset="1" stopColor="#221620" />
            </linearGradient>
          </defs>
          {stillDark.map(({ color, d }, index) => (
            <path key={index} fill={color === 'acrylic' ? `url(#${acrylicDark})` : color} d={d} />
          ))}
        </svg>
        <svg
          aria-hidden="true"
          className={`${styles.still} ${styles.stillLight}`}
          viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
          data-depth-fallback="light"
        >
          <defs>
            <linearGradient id={acrylicLight} x1="26%" y1="0%" x2="58%" y2="100%">
              <stop stopColor="#ffffff" />
              <stop offset=".55" stopColor="#f6e9f0" />
              <stop offset="1" stopColor="#ead6e0" />
            </linearGradient>
          </defs>
          {stillLight.map(({ color, d }, index) => (
            <path key={index} fill={color === 'acrylic' ? `url(#${acrylicLight})` : color} d={d} />
          ))}
        </svg>
        <canvas
          aria-hidden="true"
          className={styles.canvas}
          ref={canvasRef}
          width={VIEW.width}
          height={VIEW.height}
        />
      </div>
      <figcaption className={styles.caption}>
        <span id={`${id}-caption`}>Sample activity</span>
        <span className={styles.dimensions}>52 weeks / 7 days</span>
        <button className={styles.playback} ref={playbackRef} type="button">
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none">
            <path
              d="M3.1 7.2a5 5 0 1 1 .9 3.6M3.1 7.2V3.8m0 3.4h3.4"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Replay
        </button>
      </figcaption>
    </figure>
  );
}
