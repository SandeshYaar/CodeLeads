import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const ParticleGlobe: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 600;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 240;

    // 2. Renderer with Antialiasing & Alpha
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // 3. Generate Earth Continents Landmass Point Cloud
    const globeRadius = 80;
    const globePointsCount = 18000;
    const globePositions = new Float32Array(globePointsCount * 3);
    const globeColors = new Float32Array(globePointsCount * 3);

    // Continental visibility map approximation via longitude/latitude sampling
    // True geometric landmass distribution function
    const isLand = (lat: number, lon: number) => {
      // Americas
      if (lon > -130 && lon < -35 && lat > -55 && lat < 70) {
        if (lon < -60 && lat > 15) return true; // North America
        if (lon > -85 && lon < -35 && lat < 12 && lat > -55) return true; // South America
        if (lon > -105 && lon < -75 && lat > 10 && lat < 30) return true; // Central America
      }
      // Europe & Africa
      if (lon > -15 && lon < 55 && lat > -35 && lat < 72) {
        if (lat > 35) return true; // Europe
        if (lat <= 35 && lat > -35 && lon > -18 && lon < 52) return true; // Africa
      }
      // Asia & India
      if (lon > 40 && lon < 145 && lat > 0 && lat < 75) {
        if (lon > 68 && lon < 90 && lat > 6 && lat < 36) return true; // India / South Asia
        if (lat > 20) return true; // Russia / China / East Asia
        if (lon > 95 && lon < 140 && lat < 20 && lat > -10) return true; // SE Asia
      }
      // Australia
      if (lon > 112 && lon < 155 && lat > -44 && lat < -10) return true;
      // Scandinavia & UK
      if (lon > -10 && lon < 30 && lat > 50 && lat < 72) return true;
      // Japan
      if (lon > 130 && lon < 146 && lat > 30 && lat < 45) return true;

      return false;
    };

    let idx = 0;
    for (let i = 0; i < globePointsCount; i++) {
      // Golden Spiral distribution on sphere
      const phi = Math.acos(-1 + (2 * i) / globePointsCount);
      const theta = Math.sqrt(globePointsCount * Math.PI) * phi;

      const lat = 90 - (phi * 180) / Math.PI;
      const lon = ((theta * 180) / Math.PI) % 360 - 180;

      const onLand = isLand(lat, lon);
      
      // Keep dense points on land, sparse points on ocean
      if (!onLand && Math.random() > 0.08) continue;

      const r = globeRadius;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.cos(phi);
      const z = r * Math.sin(phi) * Math.sin(theta);

      globePositions[idx * 3] = x;
      globePositions[idx * 3 + 1] = y;
      globePositions[idx * 3 + 2] = z;

      // Color mapping: Luminous Cyan, Crisp White, and Gold Highlights
      if (onLand) {
        if (Math.random() > 0.85) {
          // Vibrant Gold / Amber Sparks
          globeColors[idx * 3] = 1.0;
          globeColors[idx * 3 + 1] = 0.75;
          globeColors[idx * 3 + 2] = 0.2;
        } else if (Math.random() > 0.4) {
          // Pure Luminous White / Blue
          globeColors[idx * 3] = 0.95;
          globeColors[idx * 3 + 1] = 0.98;
          globeColors[idx * 3 + 2] = 1.0;
        } else {
          // Electric Cyan
          globeColors[idx * 3] = 0.25;
          globeColors[idx * 3 + 1] = 0.65;
          globeColors[idx * 3 + 2] = 1.0;
        }
      } else {
        // Deep Subtle Ocean Dots
        globeColors[idx * 3] = 0.1;
        globeColors[idx * 3 + 1] = 0.25;
        globeColors[idx * 3 + 2] = 0.5;
      }
      idx++;
    }

    const globeGeometry = new THREE.BufferGeometry();
    globeGeometry.setAttribute('position', new THREE.BufferAttribute(globePositions.slice(0, idx * 3), 3));
    globeGeometry.setAttribute('color', new THREE.BufferAttribute(globeColors.slice(0, idx * 3), 3));

    // Particle Texture Canvas (Soft glowing circular radial blur)
    const createParticleTexture = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.3, 'rgba(147, 197, 253, 0.8)');
        gradient.addColorStop(0.7, 'rgba(59, 130, 246, 0.2)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);
      }
      return new THREE.CanvasTexture(canvas);
    };

    const particleTexture = createParticleTexture();

    const globeMaterial = new THREE.PointsMaterial({
      size: 1.8,
      vertexColors: true,
      map: particleTexture,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const globeMesh = new THREE.Points(globeGeometry, globeMaterial);
    scene.add(globeMesh);

    // 4. Orbiting Multi-Colored Spark Plasma Particles (Gold, Pink, Cyan, White)
    const sparksCount = 1400;
    const sparksGeometry = new THREE.BufferGeometry();
    const sparksPositions = new Float32Array(sparksCount * 3);
    const sparksColors = new Float32Array(sparksCount * 3);
    const sparksVelocities: { radius: number; speed: number; angle: number; y: number; drift: number }[] = [];

    const sparkPalette = [
      new THREE.Color('#FBBF24'), // Bright Gold
      new THREE.Color('#F59E0B'), // Deep Amber
      new THREE.Color('#EC4899'), // Vivid Magenta/Pink
      new THREE.Color('#38BDF8'), // Electric Cyan
      new THREE.Color('#60A5FA'), // Royal Blue
      new THREE.Color('#FFFFFF')  // Pure Bright Spark
    ];

    for (let i = 0; i < sparksCount; i++) {
      const radius = globeRadius + (Math.random() * 28 - 6);
      const angle = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * (globeRadius * 1.8);

      sparksPositions[i * 3] = Math.cos(angle) * radius;
      sparksPositions[i * 3 + 1] = y;
      sparksPositions[i * 3 + 2] = Math.sin(angle) * radius;

      const col = sparkPalette[Math.floor(Math.random() * sparkPalette.length)];
      sparksColors[i * 3] = col.r;
      sparksColors[i * 3 + 1] = col.g;
      sparksColors[i * 3 + 2] = col.b;

      sparksVelocities.push({
        radius,
        speed: (Math.random() * 0.006 + 0.002) * (Math.random() > 0.4 ? 1 : -1),
        angle,
        y,
        drift: Math.random() * 0.005
      });
    }

    sparksGeometry.setAttribute('position', new THREE.BufferAttribute(sparksPositions, 3));
    sparksGeometry.setAttribute('color', new THREE.BufferAttribute(sparksColors, 3));

    const sparksMaterial = new THREE.PointsMaterial({
      size: 2.6,
      vertexColors: true,
      map: particleTexture,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const sparksMesh = new THREE.Points(sparksGeometry, sparksMaterial);
    scene.add(sparksMesh);

    // 5. Glowing Atmospheric Bottom Rim Horizon Ring
    const ringGeometry = new THREE.RingGeometry(globeRadius * 0.8, globeRadius * 1.05, 64);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending
    });
    const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
    ringMesh.rotation.x = Math.PI / 2.2;
    ringMesh.position.y = -globeRadius * 0.75;
    scene.add(ringMesh);

    // 6. Mouse Interaction & Drag Rotation
    let isDragging = false;
    let previousMouseX = 0;
    let previousMouseY = 0;
    let targetRotationX = 0.2;
    let targetRotationY = 0;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMouseX = e.clientX;
      previousMouseY = e.clientY;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) {
        // Subtle Parallax Tilt
        const rect = container.getBoundingClientRect();
        const mouseX = ((e.clientX - rect.left) / width - 0.5) * 0.4;
        const mouseY = ((e.clientY - rect.top) / height - 0.5) * 0.4;
        targetRotationY += mouseX * 0.02;
        targetRotationX += mouseY * 0.02;
        return;
      }
      const deltaX = e.clientX - previousMouseX;
      const deltaY = e.clientY - previousMouseY;

      targetRotationY += deltaX * 0.005;
      targetRotationX += deltaY * 0.005;

      previousMouseX = e.clientX;
      previousMouseY = e.clientY;
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // 7. Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();

      // Smooth auto-rotation
      if (!isDragging) {
        targetRotationY += 0.0035;
      }

      globeMesh.rotation.y += (targetRotationY - globeMesh.rotation.y) * 0.08;
      globeMesh.rotation.x += (targetRotationX - globeMesh.rotation.x) * 0.08;

      sparksMesh.rotation.y += (targetRotationY * 1.15 - sparksMesh.rotation.y) * 0.08;
      sparksMesh.rotation.x += (targetRotationX - sparksMesh.rotation.x) * 0.08;

      // Animate orbiting sparks
      const posAttr = sparksGeometry.attributes.position as THREE.BufferAttribute;
      const array = posAttr.array as Float32Array;

      for (let i = 0; i < sparksCount; i++) {
        const vel = sparksVelocities[i];
        vel.angle += vel.speed;
        vel.y += Math.sin(elapsedTime * 1.5 + i) * vel.drift;

        const currentRadius = vel.radius + Math.sin(elapsedTime * 2 + i) * 3;
        array[i * 3] = Math.cos(vel.angle) * currentRadius;
        array[i * 3 + 1] = vel.y;
        array[i * 3 + 2] = Math.sin(vel.angle) * currentRadius;
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    // 8. Resize Handler
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth || 600;
      const newHeight = container.clientHeight || 600;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('resize', handleResize);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full cursor-grab active:cursor-grabbing select-none"
      style={{
        filter: 'drop-shadow(0 0 35px rgba(59, 130, 246, 0.45)) drop-shadow(0 0 70px rgba(234, 179, 8, 0.25))'
      }}
    />
  );
};
