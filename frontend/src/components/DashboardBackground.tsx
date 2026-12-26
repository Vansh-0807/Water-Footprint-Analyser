import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { motion } from 'framer-motion';

// Water droplet particle system
function WaterDroplets({
  count = 150,
  color = '#10b981',
  area = 40,
  mousePosition = { x: 0, y: 0 },
  reducedMotion = false,
}: {
  count?: number;
  color?: string;
  area?: number;
  mousePosition?: { x: number; y: number };
  reducedMotion?: boolean;
}) {
  const [droplets, setDroplets] = useState(() => {
    const drops = [];
    for (let i = 0; i < count; i++) {
      drops.push({
        x: (Math.random() - 0.5) * area,
        y: Math.random() * area + 10,
        z: (Math.random() - 0.5) * area,
        speed: Math.random() * 0.3 + 0.2,
        size: Math.random() * 0.08 + 0.05,
        opacity: Math.random() * 0.4 + 0.2,
        driftX: (Math.random() - 0.5) * 0.5,
        driftZ: (Math.random() - 0.5) * 0.5,
      });
    }
    return drops;
  });

  useFrame((_, delta) => {
    if (reducedMotion) return;

    setDroplets(prev =>
      prev.map(d => {
        let newY = d.y - d.speed * delta * 3;
        let newX = d.x + d.driftX * delta * 2;
        let newZ = d.z + d.driftZ * delta * 2;

        // Mouse attraction/repulsion
        const dx = mousePosition.x - newX;
        const dz = mousePosition.z - newZ;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 15 && dist > 0.1) {
          const force = (15 - dist) * 0.01;
          newX += (dx / dist) * force;
          newZ += (dz / dist) * force;
        }

        if (newY < 0) {
          newY = area + 10;
          newX = (Math.random() - 0.5) * area;
          newZ = (Math.random() - 0.5) * area;
        }
        return { ...d, x: newX, y: newY, z: newZ };
      })
    );
  });

  return (
    <group>
      {droplets.map((drop, i) => (
        <mesh key={i} position={[drop.x, drop.y, drop.z]} scale={drop.size}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={drop.opacity}
          />
        </mesh>
      ))}
    </group>
  );
}

// Organic floating particles (pollen, dust, etc.)
function OrganicParticles({
  count = 80,
  color = '#fbbf24',
  area = 50,
  mousePosition = { x: 0, y: 0, z: 0 },
  reducedMotion = false,
}: {
  count?: number;
  color?: string;
  area?: number;
  mousePosition?: { x: number; y: number; z: number };
  reducedMotion?: boolean;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const [positions] = useState(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pos[i] = (Math.random() - 0.5) * area * 2;
      pos[i + 1] = Math.random() * area;
      pos[i + 2] = (Math.random() - 0.5) * area * 2;
    }
    return pos;
  });
  const [velocities] = useState(() => {
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      vel[i] = (Math.random() - 0.5) * 0.2;
      vel[i + 1] = (Math.random() - 0.5) * 0.1;
      vel[i + 2] = (Math.random() - 0.5) * 0.2;
    }
    return vel;
  });

  useFrame((_, delta) => {
    if (reducedMotion || !pointsRef.current) return;

    const positionsArray = pointsRef.current.geometry.attributes.position.array as Float32Array;

    for (let i = 0; i < count * 3; i += 3) {
      // Apply velocity
      positionsArray[i] += velocities[i] * delta * 10;
      positionsArray[i + 1] += velocities[i + 1] * delta * 10;
      positionsArray[i + 2] += velocities[i + 2] * delta * 10;

      // Mouse influence
      const dx = mousePosition.x - positionsArray[i];
      const dy = mousePosition.y - positionsArray[i + 1];
      const dz = mousePosition.z - positionsArray[i + 2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist < 20 && dist > 0.1) {
        const force = (20 - dist) * 0.0005;
        positionsArray[i] += (dx / dist) * force * delta * 60;
        positionsArray[i + 1] += (dy / dist) * force * delta * 60;
        positionsArray[i + 2] += (dz / dist) * force * delta * 60;
      }

      // Boundary wrap
      const halfArea = area;
      if (positionsArray[i] > halfArea) positionsArray[i] = -halfArea;
      if (positionsArray[i] < -halfArea) positionsArray[i] = halfArea;
      if (positionsArray[i + 1] > halfArea) positionsArray[i + 1] = 0;
      if (positionsArray[i + 1] < 0) positionsArray[i + 1] = halfArea;
      if (positionsArray[i + 2] > halfArea) positionsArray[i + 2] = -halfArea;
      if (positionsArray[i + 2] < -halfArea) positionsArray[i + 2] = halfArea;
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} itemSize={3} array={positions} />
        <bufferAttribute attach="attributes-size" count={count} itemSize={1} array={new Float32Array(count).map(() => Math.random() * 0.15 + 0.05)} />
        <bufferAttribute attach="attributes-alpha" count={count} itemSize={1} array={new Float32Array(count).map(() => Math.random() * 0.5 + 0.2)} />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={0.15}
        transparent
        opacity={0.5}
        sizeAttenuation
        vertexColors={false}
      />
    </points>
  );
}

// Gentle ambient glow orbs
function AmbientGlows({
  isDarkMode = false,
  reducedMotion = false,
}: { isDarkMode?: boolean; reducedMotion?: boolean }) {
  const refs = useRef<Array<THREE.Mesh | null>>([]);
  const [phases] = useState(() => Array.from({ length: 4 }, () => Math.random() * Math.PI * 2));

  useFrame((_, delta) => {
    if (reducedMotion) return;

    refs.current.forEach((mesh, i) => {
      if (mesh) {
        const phase = phases[i];
        const pulse = 1 + Math.sin(performance.now() * 0.0005 + phase) * 0.15;
        mesh.scale.setScalar(pulse);
        mesh.rotation.y += delta * 0.02;
      }
    });
  });

  const colors = isDarkMode
    ? ['#10b981', '#06b6d4', '#3b82f6', '#8b5cf6']
    : ['#10b981', '#06b6d4', '#3b82f6', '#8b5cf6'];

  const opacities = isDarkMode ? [0.15, 0.1, 0.08, 0.06] : [0.08, 0.05, 0.04, 0.03];
  const positions = [
    [-25, 15, -20],
    [25, 10, -25],
    [-20, 5, 20],
    [20, 8, 25],
  ];
  const scales = [12, 10, 8, 6];

  return (
    <group>
      {colors.map((color, i) => (
        <mesh
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          position={positions[i]}
          scale={scales[i]}
        >
          <sphereGeometry args={[1, 32, 32]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={opacities[i]}
            side={THREE.BackSide}
          />
        </mesh>
      ))}
    </group>
  );
}

// Organic soil contour terrain - layered waves representing soil horizons
function SoilContour({
  isDarkMode = false,
  scrollProgress = 0,
  reducedMotion = false,
}: { isDarkMode?: boolean; scrollProgress?: number; reducedMotion?: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const [time, setTime] = useState(0);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    setTime(prev => prev + delta);
  });

  // Soil layer colors - darker at bottom (bedrock), lighter at top (topsoil)
  const layerColors = isDarkMode
    ? [
        '#0a0f0a',  // Bedrock - very dark
        '#1a2e1a',  // Subsoil - dark green-brown
        '#2d4a2d',  // Subsoil upper
        '#3d5a3d',  // Transition
        '#4a7c4a',  // Topsoil upper
        '#5a9e5a',  // Topsoil - rich organic
      ]
    : [
        '#2d3a2d',  // Bedrock
        '#3d5a3d',  // Subsoil
        '#4a7c4a',  // Subsoil upper
        '#5a9e5a',  // Transition
        '#6abf6a',  // Topsoil upper
        '#7cd67c',  // Topsoil - rich organic
      ];

  return (
    <group>
      {layerColors.map((color, layerIndex) => {
        const layerDepth = -0.5 - layerIndex * 0.8; // Each layer 0.8 units deep
        const waveAmplitude = 0.15 + layerIndex * 0.05; // Deeper layers have more amplitude
        const waveFrequency = 0.25 + layerIndex * 0.05; // Deeper layers have lower frequency

        return (
          <mesh
            key={layerIndex}
            ref={layerIndex === 0 ? ref : undefined}
            position={[0, layerDepth, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            receiveShadow
          >
            <planeGeometry args={[100, 100, 80, 80]} />
            <meshPhysicalMaterial
              color={color}
              transparent
              opacity={isDarkMode ? 0.35 : 0.25}
              metalness={0}
              roughness={0.85 + layerIndex * 0.02}
              transmission={0.05}
              thickness={0.3}
              ior={1.4}
              envMapIntensity={0.3}
              clearcoat={0.2}
              clearcoatRoughness={0.3}
              onBeforeCompile={(shader) => {
                shader.uniforms.uTime = { value: 0 };
                shader.uniforms.uScroll = { value: 0 };
                shader.uniforms.uLayer = { value: layerIndex };
                shader.uniforms.uAmplitude = { value: waveAmplitude };
                shader.uniforms.uFrequency = { value: waveFrequency };

                shader.vertexShader = shader.vertexShader.replace(
                  '#include <common>',
                  `#include <common>
                  uniform float uTime;
                  uniform float uScroll;
                  uniform float uLayer;
                  uniform float uAmplitude;
                  uniform float uFrequency;
                  varying float vElevation;
                  varying float vLayer;
                  `
                );

                shader.vertexShader = shader.vertexShader.replace(
                  '#include <begin_vertex>',
                  `#include <begin_vertex>
                  float layerOffset = uLayer * 1.5;
                  float wave1 = sin(position.x * uFrequency + uTime * 0.3 + layerOffset) * uAmplitude * (1.0 - uScroll * 0.3);
                  float wave2 = cos(position.y * uFrequency * 0.7 + uTime * 0.2 - layerOffset) * uAmplitude * 0.7 * (1.0 - uScroll * 0.2);
                  float wave3 = sin((position.x + position.y) * uFrequency * 0.5 + uTime * 0.15 + layerOffset * 0.5) * uAmplitude * 0.5;
                  float wave4 = sin(position.x * 0.1 + uTime * 0.05) * cos(position.y * 0.1 + uTime * 0.05) * uAmplitude * 0.8;

                  float elevation = wave1 + wave2 + wave3 + wave4;
                  transformed.z += elevation;
                  vElevation = elevation;
                  vLayer = uLayer;
                  `
                );

                shader.fragmentShader = shader.fragmentShader.replace(
                  '#include <common>',
                  `#include <common>
                  varying float vElevation;
                  varying float vLayer;
                  `
                );

                shader.fragmentShader = shader.fragmentShader.replace(
                  'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
                  `
                  // Highlight ridges and valleys for contour effect
                  float contour = smoothstep(-0.02, 0.02, vElevation) * 0.4 + 0.6;
                  float layerAlpha = 1.0 - vLayer * 0.1; // Upper layers more visible
                  gl_FragColor = vec4( outgoingLight, diffuseColor.a * contour * layerAlpha );
                  `
                );
              }}
            />
          </mesh>
        );
      })}
    </group>
  );
}

// Scroll-reactive wave plane
function WavePlane({
  isDarkMode = false,
  scrollProgress = 0,
  reducedMotion = false,
}: { isDarkMode?: boolean; scrollProgress?: number; reducedMotion?: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const [time, setTime] = useState(0);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    setTime(prev => prev + delta);
  });

  return (
    <mesh
      ref={ref}
      position={[0, -0.5, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[80, 80, 64, 64]} />
      <meshPhysicalMaterial
        color={isDarkMode ? '#0f172a' : '#f8fafc'}
        transparent
        opacity={0.4}
        metalness={0}
        roughness={0.9}
        transmission={0.1}
        thickness={0.5}
        ior={1.33}
        envMapIntensity={0.5}
        clearcoat={0.3}
        clearcoatRoughness={0.2}
        onBeforeCompile={(shader) => {
          shader.uniforms.uTime = { value: 0 };
          shader.uniforms.uScroll = { value: 0 };
          shader.uniforms.uIsDark = { value: isDarkMode ? 1 : 0 };

          shader.vertexShader = shader.vertexShader.replace(
            '#include <common>',
            `#include <common>
            uniform float uTime;
            uniform float uScroll;
            uniform float uIsDark;
            varying float vWave;
            `
          );

          shader.vertexShader = shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float wave = sin(position.x * 0.3 + uTime * 0.5) * 0.15 * (1.0 - uScroll * 0.5) +
                         cos(position.y * 0.2 + uTime * 0.3) * 0.1 * (1.0 - uScroll * 0.3) +
                         sin((position.x + position.y) * 0.15 + uTime * 0.2) * 0.08;
            transformed.z += wave;
            vWave = wave;
            `
          );

          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <common>',
            `#include <common>
            varying float vWave;
            `
          );

          const originalFragment = shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace(
            'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
            `
            float waveAlpha = smoothstep(-0.1, 0.1, vWave) * 0.3 + 0.7;
            gl_FragColor = vec4( outgoingLight, diffuseColor.a * waveAlpha );
            `
          );
        }}
      />
    </mesh>
  );
}

// Main DashboardBackground component
interface DashboardBackgroundProps {
  isDarkMode: boolean;
  className?: string;
  quality?: 'low' | 'medium' | 'high';
}

export function DashboardBackground({
  isDarkMode,
  className = '',
  quality = 'high'
}: DashboardBackgroundProps) {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0, z: 0 });
  const [scrollProgress, setScrollProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Check for reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Track scroll progress
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll = document.body.scrollHeight - window.innerHeight;
      setScrollProgress(Math.min(scrollY / maxScroll, 1));
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Mouse move handler for 3D interaction
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    setMousePosition({ x: x * 30, y: y * 20 + 10, z: 0 });
  };

  // Low quality fallback
  if (quality === 'low') {
    return (
      <div
        className={`absolute inset-0 z-0 ${className}`}
        style={{
          opacity: 0.3,
          background: isDarkMode
            ? 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)'
            : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #f8fafc 100%)'
        }}
      />
    );
  }

  return (
    <div
      ref={canvasRef}
      className={`relative inset-0 ${className}`}
      onMouseMove={handleMouseMove}
      style={{ touchAction: 'none' }}
    >
      <Canvas
        camera={{ position: [0, 10, 25], fov: 50 }}
        style={{ outline: 'none' }}
        gl={{
          preserveDrawingBuffer: true,
          alpha: true,
          antialias: true,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        }}
      >
        {/* Lighting */}
        <ambientLight intensity={isDarkMode ? 0.3 : 0.5} color={isDarkMode ? '#1e293b' : '#f1f5f9'} />
        <directionalLight
          position={[15, 30, 15]}
          intensity={isDarkMode ? 1.5 : 2}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={60}
          shadow-camera-left={-30}
          shadow-camera-right={30}
          shadow-camera-top={30}
          shadow-camera-bottom={-30}
          color={isDarkMode ? '#94a3b8' : '#ffffff'}
        />
        <directionalLight
          position={[-10, 20, -10]}
          intensity={isDarkMode ? 0.5 : 0.8}
          color={isDarkMode ? '#10b981' : '#10b981'}
        />

        {/* Scene content */}
        <group>
          {/* Soil contour terrain - organic layered waves representing soil horizons */}
          <SoilContour isDarkMode={isDarkMode} scrollProgress={scrollProgress} reducedMotion={reducedMotion} />

          {/* Wave plane at bottom */}
          <WavePlane isDarkMode={isDarkMode} scrollProgress={scrollProgress} reducedMotion={reducedMotion} />

          {/* Water droplets */}
          <WaterDroplets
            count={120}
            color={isDarkMode ? '#22d3ee' : '#10b981'}
            area={50}
            mousePosition={mousePosition}
            reducedMotion={reducedMotion}
          />

          {/* Organic particles */}
          <OrganicParticles
            count={60}
            color={isDarkMode ? '#fbbf24' : '#f59e0b'}
            area={60}
            mousePosition={mousePosition}
            reducedMotion={reducedMotion}
          />

          {/* Ambient glows */}
          <AmbientGlows isDarkMode={isDarkMode} reducedMotion={reducedMotion} />
        </group>

        {/* HTML overlay for additional UI if needed */}
        <Html fullscreen>
          <div style={{ pointerEvents: 'none' }} />
        </Html>
      </Canvas>

      {/* CSS-based vignette and noise overlay for extra depth */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 80% 50% at 50% 0%, ${isDarkMode ? 'rgba(16, 185, 129, 0.03)' : 'rgba(16, 185, 129, 0.02)'} 0%, transparent 70%),
            radial-gradient(ellipse 60% 40% at 80% 20%, ${isDarkMode ? 'rgba(6, 182, 212, 0.02)' : 'rgba(6, 182, 212, 0.015)'} 0%, transparent 60%),
            radial-gradient(ellipse 50% 60% at 20% 80%, ${isDarkMode ? 'rgba(59, 130, 246, 0.02)' : 'rgba(59, 130, 246, 0.01)'} 0%, transparent 70%),
            ${isDarkMode
              ? 'radial-gradient(ellipse at 50% 50%, transparent 40%, rgba(0,0,0,0.3) 100%)'
              : 'radial-gradient(ellipse at 50% 50%, transparent 50%, rgba(0,0,0,0.05) 100%)'
            }
          `,
        }}
      />
    </div>
  );
}

export default DashboardBackground;