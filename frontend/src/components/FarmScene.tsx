import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  Environment,
  ContactShadows,
  Stars,
} from '@react-three/drei';
import * as THREE from 'three';
import { Sprout, Sun, Moon, Droplets } from 'lucide-react';
import { motion } from 'framer-motion';

// Extend Three.js with custom shaders
// MeshDistortMaterial is a forwardRef component, no need to extend

// Animated grass blades
function GrassBlade({ position = [0, 0, 0], scale = 1 }: { position?: [number, number, number]; scale?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const [windOffset, setWindOffset] = useState(0);

  useFrame((_, delta) => {
    setWindOffset(prev => prev + delta * 0.5);
    if (ref.current) {
      const wind = Math.sin(windOffset + position[0] * 0.5 + position[2] * 0.5) * 0.1;
      ref.current.rotation.z = wind;
      ref.current.rotation.x = wind * 0.5;
    }
  });

  return (
    <mesh ref={ref} position={position} scale={scale} castShadow receiveShadow>
      <coneGeometry args={[0.05, 0.4, 4]} />
      <meshStandardMaterial
        color="#22c55e"
        roughness={0.8}
        metalness={0}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// Floating particles
function ParticleSystem({ count = 300, color = '#10b981', spread = 30, speed = 1 }: { count?: number; color?: string; spread?: number; speed?: number }) {
  const pointsRef = useRef<THREE.Points>(null);
  const [positions] = useState(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pos[i] = (Math.random() - 0.5) * spread * 2;
      pos[i + 1] = Math.random() * spread;
      pos[i + 2] = (Math.random() - 0.5) * spread * 2;
    }
    return pos;
  });

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.01 * speed;

      const positionsArray = pointsRef.current.geometry.attributes.position.array as Float32Array;
      for (let i = 1; i < positionsArray.length; i += 3) {
        positionsArray[i] -= delta * 0.3 * speed;
        if (positionsArray[i] < -spread / 2) {
          positionsArray[i] = spread / 2;
          positionsArray[i - 1] = (Math.random() - 0.5) * spread * 2;
          positionsArray[i + 1] = (Math.random() - 0.5) * spread * 2;
        }
      }
      pointsRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} itemSize={3} array={positions} />
        <bufferAttribute attach="attributes-size" count={count} itemSize={1} array={new Float32Array(count).map(() => Math.random() * 0.1 + 0.05)} />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={0.1}
        transparent
        opacity={0.6}
        sizeAttenuation
        vertexColors={false}
      />
    </points>
  );
}

// Water droplets falling
function FallingDroplets({ count = 50, color = '#10b981', area = 20 }: { count?: number; color?: string; area?: number }) {
  const [droplets, setDroplets] = useState(() => {
    const drops = [];
    for (let i = 0; i < count; i++) {
      drops.push({
        x: (Math.random() - 0.5) * area,
        y: Math.random() * area + 10,
        z: (Math.random() - 0.5) * area,
        speed: Math.random() * 0.5 + 0.5,
        size: Math.random() * 0.05 + 0.05,
        opacity: Math.random() * 0.5 + 0.3,
      });
    }
    return drops;
  });

  useFrame((_, delta) => {
    setDroplets(prev =>
      prev.map(d => {
        let newY = d.y - d.speed * delta * 5;
        if (newY < 0) {
          newY = area + 10;
          return { ...d, y: newY, x: (Math.random() - 0.5) * area, z: (Math.random() - 0.5) * area };
        }
        return { ...d, y: newY };
      })
    );
  });

  return (
    <group>
      {droplets.map((drop, i) => (
        <mesh key={i} position={[drop.x, drop.y, drop.z]} scale={drop.size}>
          <sphereGeometry args={[1, 8, 8]} />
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

// Animated sun/moon
function CelestialBody({ isDay = true, position = [15, 15, -10] }: { isDay: boolean; position?: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.02;
      // Gentle pulse
      const pulse = 1 + Math.sin(performance.now() * 0.001) * 0.05;
      ref.current.scale.setScalar(pulse);
    }
  });

  return (
    <group position={position}>
      <mesh ref={ref} castShadow>
        <sphereGeometry args={[3, 32, 32]} />
        <meshStandardMaterial
          color={isDay ? '#fbbf24' : '#fafafa'}
          emissive={isDay ? '#fbbf24' : '#e5e7eb'}
          emissiveIntensity={isDay ? 0.5 : 0.3}
          roughness={0.5}
          metalness={0}
        />
      </mesh>
      {/* Glow effect */}
      <mesh scale={1.3}>
        <sphereGeometry args={[3, 32, 32]} />
        <meshBasicMaterial
          color={isDay ? '#fbbf24' : '#e5e7eb'}
          transparent
          opacity={0.15}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}

// Clouds
function CloudGroup({ position = [0, 8, -10], scale = 1, speed = 0.5 }: { position?: [number, number, number]; scale?: number; speed?: number }) {
  const ref = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.position.x += delta * speed * 0.5;
      if (ref.current.position.x > 50) ref.current.position.x = -50;
    }
  });

  return (
    <group ref={ref} position={position} scale={scale}>
      {([
        [0, 0, 0],
        [2, 0.5, 0],
        [-1.5, 0.3, 1],
        [1, -0.3, -1],
        [-2, 0, -0.5],
      ] as const).map((pos, i) => (
        <mesh key={i} position={pos} castShadow receiveShadow>
          <sphereGeometry args={[1.5, 16, 16]} />
          <meshStandardMaterial
            color="#ffffff"
            transparent
            opacity={0.8}
            roughness={1}
            metalness={0}
          />
        </mesh>
      ))}
    </group>
  );
}

// Farm field with crops
function FarmField({ cropType = 'wheat', growthStage = 1 }: { cropType?: string; growthStage?: number }) {
  const cropColors: Record<string, string> = {
    wheat: '#f59e0b',
    rice: '#22c55e',
    maize: '#eab308',
    cotton: '#fafafa',
    sugarcane: '#84cc16',
  };

  const cropHeight = 0.5 * growthStage;
  const color = cropColors[cropType] || '#22c55e';

  return (
    <group>
      {/* Soil */}
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[30, 30, 10, 10]} />
        <meshStandardMaterial
          color="#78350f"
          roughness={1}
          metalness={0}
          displacementScale={0.1}
        />
      </mesh>

      {/* Crop rows */}
      {Array.from({ length: 8 }, (_, row) => (
        <group key={row} position={[-12 + row * 3, 0, 0]}>
          {Array.from({ length: 15 }, (_, col) => (
            <mesh
              key={col}
              position={[col * 1.8 + Math.random() * 0.3, cropHeight / 2, Math.random() * 0.3 - 0.15]}
              scale={[1, cropHeight, 1]}
              castShadow
              receiveShadow
            >
              <coneGeometry args={[0.15, cropHeight, 4]} />
              <meshStandardMaterial
                color={color}
                roughness={0.7}
                metalness={0}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// Irrigation system
function IrrigationSystem({ active = false, position = [0, 0, 0] }: { active?: boolean; position?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  const [rotation, setRotation] = useState(0);

  useFrame((_, delta) => {
    if (active) {
      setRotation(prev => prev + delta * 2);
    }
  });

  return (
    <group ref={ref} position={position} rotation={[0, rotation, 0]}>
      {/* Center pivot */}
      <mesh position={[0, 2, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 4, 8]} />
        <meshStandardMaterial color="#6b7280" roughness={0.3} metalness={0.7} />
      </mesh>

      {/* Arms */}
      {[0, 1, 2, 3].map((arm) => (
        <group key={arm} rotation={[0, arm * Math.PI / 2, 0]}>
          <mesh position={[4, 2, 0]} rotation={[0, 0, -Math.PI / 4]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 8, 8]} />
            <meshStandardMaterial color="#6b7280" roughness={0.3} metalness={0.7} />
          </mesh>

          {/* Sprinklers */}
          {active && Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[(i + 1) * 1, 2 - (i + 1) * 0.125, 0]} scale={0.5}>
              <sphereGeometry args={[0.2, 8, 8]} />
              <meshBasicMaterial color="#10b981" transparent opacity={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// Main FarmScene
export function FarmScene({
  isDay = true,
  weather = 'clear',
  cropType = 'wheat',
  growthStage = 1,
  irrigationActive = false,
  quality = 'high',
  className = '',
}: {
  isDay?: boolean;
  weather?: 'clear' | 'cloudy' | 'rainy';
  cropType?: string;
  growthStage?: number;
  irrigationActive?: boolean;
  quality?: 'low' | 'medium' | 'high';
  className?: string;
}) {

  if (quality === 'low') {
    return (
      <div className={`absolute inset-0 z-0 ${className}`} style={{ opacity: 0.3 }}>
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 via-stone-100/50 to-sky-50/50 dark:from-stone-900/50 dark:via-stone-950/50 dark:to-stone-900/50" />
      </div>
    );
  }

  return (
    <div className={`absolute inset-0 z-0 ${className}`} style={{ opacity: quality === 'high' ? 1 : 0.7 }}>
      <Canvas
        shadows
        camera={{ position: [0, 8, 20], fov: 45 }}
        style={{ outline: 'none' }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x0a0a0a, 0);
        }}
      >
        {/* Lighting */}
        <ambientLight intensity={isDay ? 0.6 : 0.2} color={isDay ? '#fffde7' : '#1a1a2e'} />
        <directionalLight
          position={isDay ? [10, 20, 10] : [-10, 15, -10]}
          intensity={isDay ? 2 : 0.5}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={50}
          shadow-camera-left={-20}
          shadow-camera-right={20}
          shadow-camera-top={20}
          shadow-camera-bottom={-20}
          color={isDay ? '#fffde7' : '#4a4a6a'}
        />
        {isDay && <directionalLight position={[-5, 10, -5]} intensity={0.5} color="#10b981" />}

        {/* Environment */}
        <Environment
          preset={isDay ? 'sunset' : 'night'}
          background={false}
          ground={false}
        />

        {/* Sky effects */}
        {quality === 'high' && (
          <>
            <Stars radius={100} depth={50} count={2000} factor={4} saturation={0} />
            <CelestialBody isDay={isDay} position={isDay ? [15, 15, -10] : [-15, 15, -10]} />
            <CloudGroup position={[-20, 12, -15]} scale={1.5} speed={0.3} />
            <CloudGroup position={[20, 10, -20]} scale={1} speed={0.5} />
            <CloudGroup position={[0, 14, -25]} scale={2} speed={0.2} />
          </>
        )}

        {/* Weather effects */}
        {weather === 'rainy' && (
          <FallingDroplets count={100} color="#60a5fa" area={40} />
        )}

        {weather === 'cloudy' && (
          <>
            <CloudGroup position={[-15, 12, -10]} scale={2} speed={0.2} />
            <CloudGroup position={[15, 11, -15]} scale={1.5} speed={0.3} />
            <CloudGroup position={[0, 13, -20]} scale={2.5} speed={0.1} />
          </>
        )}

        {/* Main farm */}
        <group position={[0, 0, 0]}>
          <FarmField cropType={cropType} growthStage={growthStage} />

          {/* Irrigation systems */}
          <IrrigationSystem active={irrigationActive} position={[-10, 0, -5]} />
          <IrrigationSystem active={irrigationActive} position={[10, 0, 5]} />

          {/* Particle systems */}
          {quality === 'high' && (
            <>
              <ParticleSystem count={200} color="#10b981" spread={30} speed={0.5} />
              <ParticleSystem count={100} color="#fbbf24" spread={25} speed={0.3} />
            </>
          )}
        </group>

        {/* Ground contact shadows */}
        <ContactShadows position={[0, -0.05, 0]} opacity={0.3} scale={40} blur={2} far={20} />
      </Canvas>

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col">
        <div className="flex-1 flex items-start justify-between p-6">
          {/* Top left - Environment indicator */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white/70 dark:bg-stone-900/70 backdrop-blur-xl rounded-2xl border border-stone-200 dark:border-stone-800 p-4 flex items-center gap-3"
          >
            <div className={`p-2 rounded-xl ${isDay ? 'bg-amber-100 dark:bg-amber-900/50' : 'bg-blue-100 dark:bg-blue-900/50'}`}>
              {isDay ? <Sun className="w-5 h-5 text-amber-600" /> : <Moon className="w-5 h-5 text-blue-600" />}
            </div>
            <div>
              <p className="text-xs text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                {isDay ? 'Daytime' : 'Nighttime'}
              </p>
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-100 capitalize">{weather}</p>
            </div>
          </motion.div>

          {/* Top right - Crop info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-white/70 dark:bg-stone-900/70 backdrop-blur-xl rounded-2xl border border-stone-200 dark:border-stone-800 p-4 flex items-center gap-3"
          >
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/50 rounded-xl">
              <Sprout className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-stone-500 dark:text-stone-400 uppercase tracking-wider">Crop</p>
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-100 capitalize">{cropType}</p>
            </div>
            <div className="ml-2 border-l border-stone-200 dark:border-stone-800 pl-4">
              <p className="text-xs text-stone-500 dark:text-stone-400 uppercase tracking-wider">Growth</p>
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">{Math.round(growthStage * 100)}%</p>
            </div>
          </motion.div>
        </div>

        <div className="flex-1 flex items-end justify-center p-6">
          {/* Bottom center - Water level indicator */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="bg-white/70 dark:bg-stone-900/70 backdrop-blur-xl rounded-2xl border border-stone-200 dark:border-stone-800 p-4 flex items-center gap-4"
          >
            <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-xl">
              <Droplets className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-stone-500 dark:text-stone-400 uppercase tracking-wider">Irrigation</p>
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                {irrigationActive ? 'Active' : 'Standby'}
              </p>
            </div>
            <div className="ml-2 border-l border-stone-200 dark:border-stone-800 pl-4">
              <p className="text-xs text-stone-500 dark:text-stone-400 uppercase tracking-wider">Efficiency</p>
              <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">87%</p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

// Export individual components for reuse
export { GrassBlade, ParticleSystem, FallingDroplets, CelestialBody, CloudGroup, FarmField, IrrigationSystem };

export default FarmScene;