import React, { useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, MeshDistortMaterial, Environment, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';

interface WaterVisualizationProps {
  className?: string;
  waterLevel?: number;
  quality?: 'low' | 'medium' | 'high';
}

function WaterDrop({
  position = [0, 0, 0],
  scale = 1,
  color = '#10b981',
  intensity = 1,
  onClick
}: {
  position?: [number, number, number];
  scale?: number;
  color?: string;
  intensity?: number;
  onClick?: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const targetRotation = useRef({ x: 0, y: 0, z: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const { pointer } = useThree();

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.15 * intensity;
      meshRef.current.rotation.x += delta * 0.05 * intensity;

      targetRotation.current.x = (pointer.y * Math.PI) / 6;
      targetRotation.current.y = (pointer.x * Math.PI) / 6;

      meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, targetRotation.current.x, 0.05);
      meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, -targetRotation.current.x * 0.3, 0.05);

      const targetScale = isHovered ? 1.15 : 1;
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.3} floatIntensity={1.5}>
      <group position={position} scale={scale} onClick={onClick} onPointerOver={() => setIsHovered(true)} onPointerOut={() => setIsHovered(false)}>
        <mesh
          ref={meshRef}
          castShadow
          receiveShadow
        >
          <sphereGeometry args={[1.5, 64, 64]} />
          <MeshDistortMaterial
            color={color}
            envMapIntensity={2}
            clearcoat={1}
            clearcoatRoughness={0.05}
            metalness={0.1}
            roughness={0.05}
            distort={0.3 * intensity}
            speed={2 * intensity}
            transparent
            opacity={0.9}
          />
        </mesh>
        <ContactShadows opacity={0.3} scale={2} />
      </group>
    </Float>
  );
}

function ParticleField({ count = 200, color = '#10b981', spread = 10 }: { count?: number; color?: string; spread?: number }) {
  const pointsRef = useRef<THREE.Points>(null);
  const [positions] = useState(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pos[i] = (Math.random() - 0.5) * spread * 2;
      pos[i + 1] = (Math.random() - 0.5) * spread * 2;
      pos[i + 2] = (Math.random() - 0.5) * spread * 2;
    }
    return pos;
  });

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.02;
      pointsRef.current.rotation.x += delta * 0.01;

      const positionsArray = pointsRef.current.geometry.attributes.position.array as Float32Array;
      for (let i = 1; i < positionsArray.length; i += 3) {
        positionsArray[i] += delta * 0.5;
        if (positionsArray[i] > spread / 2) {
          positionsArray[i] = -spread / 2;
          positionsArray[i - 1] = (Math.random() - 0.5) * spread * 2;
          positionsArray[i + 1] = (Math.random() - 0.5) * spread * 2;
        }
      }
      pointsRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <points ref={pointsRef} position={[0, 0, 0]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} itemSize={3} array={positions} />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={0.08}
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
}

function RippleEffect({ radius = 3, color = '#10b981', speed = 1 }: { radius?: number; color?: string; speed?: number }) {
  const [time, setTime] = useState(0);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    setTime(prev => prev + delta * speed);
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.MeshBasicMaterial;
      if (material && 'opacity' in material) {
        material.opacity = Math.max(0, 0.4 - (time % (2 / speed)) * 0.2);
      }
      meshRef.current.scale.setScalar((time % (2 / speed)) * speed * 0.5);
    }
  });

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
      <ringGeometry args={[0.5, radius, 64]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.3}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

export function WaterScene({ className = '', quality = 'medium' }: WaterVisualizationProps) {
  return (
    <div className={`absolute inset-0 z-0 ${className}`} style={{ opacity: quality === 'high' ? 1 : quality === 'medium' ? 0.8 : 0.6 }}>
      <Canvas
        shadows
        camera={{ position: [0, 2, 10], fov: 40 }}
        style={{ outline: 'none' }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[10, 15, 10]} intensity={1.5} castShadow />
        <directionalLight position={[-10, 10, -5]} intensity={0.8} color="#10b981" />
        <Environment preset="sunset" background={false} />

        <group>
          <WaterDrop position={[-3, 1, -2]} scale={0.8} color="#10b981" intensity={0.8} />
          <WaterDrop position={[3, 0.5, -3]} scale={0.6} color="#34d399" intensity={1} />
          <WaterDrop position={[-2, -0.5, 2]} scale={0.7} color="#059669" intensity={0.9} />
          <WaterDrop position={[0, 2, 0]} scale={1.2} color="#10b981" intensity={1.2} />
        </group>

        <ParticleField count={150} color="#10b981" spread={15} />
        <RippleEffect radius={5} color="#10b981" speed={0.5} />
        <RippleEffect radius={4} color="#34d399" speed={0.7} />
      </Canvas>
    </div>
  );
}

export function WaterDrop3D({
  size = 100,
  color = '#10b981',
  showLabel = false,
  label = ''
}: {
  size?: number;
  color?: string;
  showLabel?: boolean;
  label?: string;
}) {
  return (
    <div className="relative flex flex-col items-center" style={{ width: size, height: size }}>
      <Canvas
        camera={{ position: [0, 0, 5], fov: 30 }}
        style={{ width: size, height: size, outline: 'none' }}
      >
        <ambientLight intensity={1} />
        <directionalLight position={[5, 5, 5]} intensity={1.5} />
        <Environment preset="studio" background={false} />
        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={1}>
          <mesh castShadow>
            <sphereGeometry args={[1.2, 64, 64]} />
            <MeshDistortMaterial
              color={color}
              envMapIntensity={2}
              clearcoat={1}
              clearcoatRoughness={0.05}
              metalness={0.1}
              roughness={0.05}
              distort={0.25}
              speed={1.5}
              transparent
              opacity={0.95}
            />
          </mesh>
        </Float>
        <ContactShadows opacity={0.4} scale={3} />
      </Canvas>
      {showLabel && label && (
        <div className="mt-4 text-center">
          <p className="text-sm font-medium text-stone-600 dark:text-stone-400">{label}</p>
        </div>
      )}
    </div>
  );
}

export function WaterLevelIndicator({
  level = 50,
  max = 100,
  color = '#10b981',
  size = 200,
  showParticles = true
}: {
  level?: number;
  max?: number;
  color?: string;
  size?: number;
  showParticles?: boolean;
}) {
  const percentage = Math.min(100, Math.max(0, (level / max) * 100));

  return (
    <div className="relative flex flex-col items-center" style={{ width: size, height: size }}>
      <Canvas
        camera={{ position: [0, 0, 5], fov: 30 }}
        style={{ width: size, height: size, outline: 'none' }}
      >
        <ambientLight intensity={1} />
        <directionalLight position={[5, 5, 5]} intensity={1.5} />

        {/* Container */}
        <mesh position={[0, -1.5 + (percentage / 100) * 1.5, 0]}>
          <cylinderGeometry args={[1.5, 1.5, 3, 32]} />
          <meshPhysicalMaterial
            color="#1e293b"
            transparent
            opacity={0.3}
            metalness={0.1}
            roughness={0.3}
            transmission={0.1}
            thickness={0.5}
            side={THREE.BackSide}
          />
        </mesh>

        {/* Water */}
        <mesh position={[0, -2.5 + (percentage / 100) * 1.5, 0]}>
          <cylinderGeometry args={[1.4, 1.4, (percentage / 100) * 3, 32]} />
          <MeshDistortMaterial
            color={color}
            envMapIntensity={2}
            clearcoat={1}
            clearcoatRoughness={0.1}
            metalness={0.2}
            roughness={0.1}
            distort={0.2}
            speed={1}
            transparent
            opacity={0.8}
          />
        </mesh>

        {showParticles && percentage > 10 && (
          <ParticleField count={50} color={color} spread={3} />
        )}
      </Canvas>

      <div className="mt-4 text-center">
        <div className="text-3xl font-bold text-stone-800 dark:text-stone-100">{percentage.toFixed(0)}%</div>
        <div className="text-sm text-stone-500 dark:text-stone-400">{level.toLocaleString()} / {max.toLocaleString()}</div>
      </div>
    </div>
  );
}

export default WaterScene;