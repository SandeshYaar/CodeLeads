import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const CyberGlobe: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 600;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 230;

    // 2. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const globeRadius = 78;
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Convert Lat/Lon to 3D Cartesian coordinates
    const latLonToVector3 = (lat: number, lon: number, radius: number) => {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      const x = -(radius * Math.sin(phi) * Math.cos(theta));
      const z = radius * Math.sin(phi) * Math.sin(theta);
      const y = radius * Math.cos(phi);
      return new THREE.Vector3(x, y, z);
    };

    // 3. Inner Dark Planet Core
    const coreGeometry = new THREE.SphereGeometry(globeRadius * 0.98, 48, 48);
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0x050914,
      transparent: true,
      opacity: 0.92
    });
    const coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);
    globeGroup.add(coreMesh);

    // 4. Geodesic Wireframe Grid Rings (Latitude & Longitude)
    const wireframeMaterial = new THREE.LineBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.25
    });

    // Latitude circles
    for (let lat = -60; lat <= 60; lat += 20) {
      const r = globeRadius * Math.cos((lat * Math.PI) / 180);
      const y = globeRadius * Math.sin((lat * Math.PI) / 180);
      const circleGeo = new THREE.BufferGeometry();
      const points: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const theta = (i / 64) * Math.PI * 2;
        points.push(new THREE.Vector3(r * Math.cos(theta), y, r * Math.sin(theta)));
      }
      circleGeo.setFromPoints(points);
      const circleLine = new THREE.Line(circleGeo, wireframeMaterial);
      globeGroup.add(circleLine);
    }

    // Longitude circles
    for (let lon = 0; lon < 180; lon += 30) {
      const circleGeo = new THREE.BufferGeometry();
      const points: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const phi = (i / 64) * Math.PI * 2;
        const vec = latLonToVector3((phi * 180) / Math.PI - 90, lon, globeRadius);
        points.push(vec);
      }
      circleGeo.setFromPoints(points);
      const circleLine = new THREE.Line(circleGeo, wireframeMaterial);
      globeGroup.add(circleLine);
    }

    // 5. High-Density Continental Landmass Dot Matrix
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
        if (lon > 68 && lon < 90 && lat > 6 && lat < 36) return true; // India
        if (lat > 20) return true; // Asia / China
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

    const landPoints: THREE.Vector3[] = [];
    const landColors: number[] = [];

    // Dense grid point generation
    for (let lat = -80; lat <= 80; lat += 2.2) {
      const radiusAtLat = Math.cos((lat * Math.PI) / 180);
      const stepLon = 2.2 / Math.max(0.2, radiusAtLat);
      for (let lon = -180; lon < 180; lon += stepLon) {
        if (isLand(lat, lon)) {
          const vec = latLonToVector3(lat, lon, globeRadius + 0.5);
          landPoints.push(vec);

          // Electric blue, cyan, and vibrant white/gold points
          if (lon > 68 && lon < 90 && lat > 6 && lat < 36) {
            // India highlighted in bright cyan
            landColors.push(0.38, 0.85, 1.0);
          } else if (Math.random() > 0.8) {
            // Sparkling nodes
            landColors.push(0.6, 0.8, 1.0);
          } else {
            // Crisp electric cyan
            landColors.push(0.2, 0.5, 0.95);
          }
        }
      }
    }

    const landGeometry = new THREE.BufferGeometry().setFromPoints(landPoints);
    landGeometry.setAttribute('color', new THREE.Float32BufferAttribute(landColors, 3));

    // Particle texture
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gradient.addColorStop(0.4, 'rgba(96, 165, 250, 0.8)');
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 32, 32);
    }
    const particleTex = new THREE.CanvasTexture(canvas);

    const landMaterial = new THREE.PointsMaterial({
      size: 2.2,
      vertexColors: true,
      map: particleTex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const landMesh = new THREE.Points(landGeometry, landMaterial);
    globeGroup.add(landMesh);

    // 6. Major Global Tech & Lead Hubs with Pulsing Beacons
    const cityHubs = [
      { name: 'Bangalore', lat: 12.97, lon: 77.59, highlight: true },
      { name: 'Mumbai', lat: 19.07, lon: 72.87, highlight: true },
      { name: 'Dubai', lat: 25.20, lon: 55.27 },
      { name: 'London', lat: 51.50, lon: -0.12 },
      { name: 'New York', lat: 40.71, lon: -74.00 },
      { name: 'San Francisco', lat: 37.77, lon: -122.41 },
      { name: 'Tokyo', lat: 35.67, lon: 139.65 },
      { name: 'Singapore', lat: 1.35, lon: 103.81 },
      { name: 'Sydney', lat: -33.86, lon: 151.20 }
    ];

    const beaconPings: { mesh: THREE.Mesh; scale: number; speed: number }[] = [];

    cityHubs.forEach(city => {
      const pos = latLonToVector3(city.lat, city.lon, globeRadius + 1);

      // Solid city pin dot
      const dotGeo = new THREE.SphereGeometry(city.highlight ? 1.4 : 1.0, 16, 16);
      const dotMat = new THREE.MeshBasicMaterial({
        color: city.highlight ? 0x38bdf8 : 0x60a5fa
      });
      const dotMesh = new THREE.Mesh(dotGeo, dotMat);
      dotMesh.position.copy(pos);
      globeGroup.add(dotMesh);

      // Pulsing Radar Ping Ring
      const pingGeo = new THREE.RingGeometry(1, 2.2, 24);
      const pingMat = new THREE.MeshBasicMaterial({
        color: city.highlight ? 0x38bdf8 : 0x60a5fa,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      });
      const pingMesh = new THREE.Mesh(pingGeo, pingMat);
      pingMesh.position.copy(pos);
      pingMesh.lookAt(new THREE.Vector3(0, 0, 0));
      globeGroup.add(pingMesh);

      beaconPings.push({
        mesh: pingMesh,
        scale: 1,
        speed: 0.02 + Math.random() * 0.015
      });
    });

    // 7. 3D Glowing Cyber Flight Arcs Connecting Hubs
    const connections = [
      [cityHubs[0], cityHubs[2]], // Bangalore -> Dubai
      [cityHubs[2], cityHubs[3]], // Dubai -> London
      [cityHubs[3], cityHubs[4]], // London -> New York
      [cityHubs[4], cityHubs[5]], // New York -> San Francisco
      [cityHubs[5], cityHubs[6]], // San Francisco -> Tokyo
      [cityHubs[6], cityHubs[7]], // Tokyo -> Singapore
      [cityHubs[7], cityHubs[0]], // Singapore -> Bangalore
      [cityHubs[7], cityHubs[8]]  // Singapore -> Sydney
    ];

    const pulses: { curve: THREE.QuadraticBezierCurve3; progress: number; speed: number; mesh: THREE.Mesh }[] = [];

    connections.forEach(([c1, c2]) => {
      const v1 = latLonToVector3(c1.lat, c1.lon, globeRadius + 1);
      const v2 = latLonToVector3(c2.lat, c2.lon, globeRadius + 1);

      // Midpoint elevated outward in space
      const mid = new THREE.Vector3().addVectors(v1, v2).multiplyScalar(0.5);
      const distance = v1.distanceTo(v2);
      mid.normalize().multiplyScalar(globeRadius + distance * 0.28);

      const curve = new THREE.QuadraticBezierCurve3(v1, mid, v2);
      const curvePoints = curve.getPoints(50);
      const curveGeo = new THREE.BufferGeometry().setFromPoints(curvePoints);

      const curveMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending
      });

      const curveLine = new THREE.Line(curveGeo, curveMat);
      globeGroup.add(curveLine);

      // Glowing Data Pulse Traveling on Arc
      const pulseGeo = new THREE.SphereGeometry(1.2, 12, 12);
      const pulseMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending
      });
      const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
      globeGroup.add(pulseMesh);

      pulses.push({
        curve,
        progress: Math.random(),
        speed: 0.004 + Math.random() * 0.003,
        mesh: pulseMesh
      });
    });

    // 8. Outer Atmospheric Glow Halo
    const haloGeo = new THREE.SphereGeometry(globeRadius * 1.14, 32, 32);
    const haloMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.65 - dot(vNormal, vec3(0, 0, 1.0)), 2.2);
          gl_FragColor = vec4(0.23, 0.51, 0.96, 1.0) * intensity * 1.5;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true
    });

    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    scene.add(haloMesh);

    // Initial tilt to show India & Global connections
    globeGroup.rotation.x = 0.28;
    globeGroup.rotation.y = -1.2;

    // 9. Interactive Drag Orbit Controls
    let isDragging = false;
    let previousMouseX = 0;
    let previousMouseY = 0;
    let targetRotationX = 0.28;
    let targetRotationY = -1.2;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      previousMouseX = e.clientX;
      previousMouseY = e.clientY;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) {
        // Subtle Parallax Hover
        const rect = container.getBoundingClientRect();
        const mouseX = ((e.clientX - rect.left) / width - 0.5) * 0.3;
        const mouseY = ((e.clientY - rect.top) / height - 0.5) * 0.3;
        targetRotationY += mouseX * 0.015;
        targetRotationX += mouseY * 0.015;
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

    // 10. Animation Loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Auto-rotation
      if (!isDragging) {
        targetRotationY += 0.0028;
      }

      globeGroup.rotation.y += (targetRotationY - globeGroup.rotation.y) * 0.08;
      globeGroup.rotation.x += (targetRotationX - globeGroup.rotation.x) * 0.08;

      // Animate pulsing city beacons
      beaconPings.forEach(p => {
        p.scale += p.speed;
        if (p.scale > 2.5) {
          p.scale = 0.8;
          (p.mesh.material as THREE.MeshBasicMaterial).opacity = 0.8;
        } else {
          (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 * (1 - (p.scale - 0.8) / 1.7));
        }
        p.mesh.scale.set(p.scale, p.scale, 1);
      });

      // Animate data pulses along flight arcs
      pulses.forEach(p => {
        p.progress += p.speed;
        if (p.progress > 1) p.progress = 0;
        const pt = p.curve.getPoint(p.progress);
        p.mesh.position.copy(pt);
      });

      renderer.render(scene, camera);
    };

    animate();

    // 11. Resize Handler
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
        filter: 'drop-shadow(0 0 40px rgba(37, 99, 235, 0.45)) drop-shadow(0 0 80px rgba(56, 189, 248, 0.25))'
      }}
    />
  );
};
