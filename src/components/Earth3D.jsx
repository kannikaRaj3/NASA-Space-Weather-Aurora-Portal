import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function Earth3D({ kpIndex = 3, gstEvents = [] }) {
  const mountRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 350, height: 350 });

  // Handle container resizing
  useEffect(() => {
    if (!mountRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    observer.observe(mountRef.current);
    return () => observer.disconnect();
  }, []);

  // Three.js scene setup and render loop
  useEffect(() => {
    if (!mountRef.current) return;

    const { width, height } = dimensions;
    const scene = new THREE.Scene();
    
    // Smooth camera setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 6;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Clear previous children
    while (mountRef.current.firstChild) {
      mountRef.current.removeChild(mountRef.current.firstChild);
    }
    mountRef.current.appendChild(renderer.domElement);

    // --- Create 3D Earth Objects ---
    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    const R = 2.0;

    // 1. Dark Core Sphere (solid background)
    const coreGeom = new THREE.SphereGeometry(R, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x050a12 });
    const coreMesh = new THREE.Mesh(coreGeom, coreMat);
    earthGroup.add(coreMesh);

    // 2. Holographic Latitude/Longitude Wireframe Grid
    const wireGeom = new THREE.SphereGeometry(R + 0.02, 24, 24);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00c8ff,
      wireframe: true,
      transparent: true,
      opacity: 0.25
    });
    const wireMesh = new THREE.Mesh(wireGeom, wireMat);
    earthGroup.add(wireMesh);

    // 3. Dynamic Auroral Rings (North and South)
    // Auroral ring radius and height coordinates vary based on Kp index
    // Higher Kp pushes the aurora further south (lower latitude) and makes it wider/brighter
    const getAuroraParams = (kp) => {
      const latitudeDeg = Math.max(50, 75 - kp * 2.5); // Kp=0 -> 75 deg, Kp=9 -> 52 deg
      const latRad = (latitudeDeg * Math.PI) / 180;
      
      const ringY = R * Math.sin(latRad);
      const ringRadius = R * Math.cos(latRad) + 0.05;
      const opacity = Math.min(0.8, 0.25 + kp * 0.06);
      
      // Color shifts from green to reddish at extreme Kp levels
      const color = kp >= 7 ? 0xbd00ff : kp >= 4 ? 0x00ffcc : 0x39ff14;

      return { ringY, ringRadius, opacity, color };
    };

    // Helper to build a line loop circle for the aurora rings
    const createAuroraRing = () => {
      const points = [];
      const segments = 64;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta)));
      }
      const geom = new THREE.BufferGeometry().setFromPoints(points);
      const mat = new THREE.LineBasicMaterial({
        color: 0x39ff14,
        transparent: true,
        linewidth: 2,
        opacity: 0.5
      });
      return new THREE.LineLoop(geom, mat);
    };

    const auroraNorth = createAuroraRing();
    const auroraSouth = createAuroraRing();
    earthGroup.add(auroraNorth);
    earthGroup.add(auroraSouth);

    // 4. Starfield Background Particle Group
    const starsGeom = new THREE.BufferGeometry();
    const starsCount = 150;
    const starsPos = new Float32Array(starsCount * 3);
    
    for (let i = 0; i < starsCount * 3; i += 3) {
      // Random coordinates distributed on a larger sphere
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = 10 + Math.random() * 20;

      starsPos[i] = r * Math.sin(phi) * Math.cos(theta);
      starsPos[i + 1] = r * Math.sin(phi) * Math.sin(theta);
      starsPos[i + 2] = r * Math.cos(phi);
    }
    
    starsGeom.setAttribute('position', new THREE.BufferAttribute(starsPos, 3));
    const starsMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.05,
      transparent: true,
      opacity: 0.6
    });
    const starfield = new THREE.Points(starsGeom, starsMat);
    scene.add(starfield);

    // 5. Active Event Hotspots Nodes
    // Convert GPS coordinates into 3D Cartesian vectors
    const gpsToVector = (lat, lon, radius) => {
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      
      const x = -(radius * Math.sin(phi) * Math.sin(theta));
      const y = radius * Math.cos(phi);
      const z = radius * Math.sin(phi) * Math.cos(theta);
      return new THREE.Vector3(x, y, z);
    };

    const hotspotGroup = new THREE.Group();
    earthGroup.add(hotspotGroup);

    const updateHotspots = () => {
      // Clear old hotspots
      while (hotspotGroup.children.length > 0) {
        const obj = hotspotGroup.children[0];
        hotspotGroup.remove(obj);
      }

      gstEvents.forEach((evt) => {
        const pos = gpsToVector(evt.lat, evt.lon, R + 0.04);
        
        // Pin Mesh
        const pinGeom = new THREE.SphereGeometry(0.04, 8, 8);
        const pinMat = new THREE.MeshBasicMaterial({
          color: 0xbd00ff, // Neon Purple for geomagnetic alerts
          transparent: true,
          opacity: 0.9
        });
        const pin = new THREE.Mesh(pinGeom, pinMat);
        pin.position.copy(pos);
        
        // Pulsing Ring Core
        const ringGeom = new THREE.RingGeometry(0.06, 0.08, 16);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x00f0ff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.6
        });
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.position.copy(pos);
        ring.lookAt(new THREE.Vector3(0, 0, 0)); // Face core center
        
        // Store scale reference for the pulse animate cycle
        ring.userData = { pulseSpeed: 4 + Math.random() * 2, age: Math.random() * 10 };

        hotspotGroup.add(pin);
        hotspotGroup.add(ring);
      });
    };

    updateHotspots();

    // --- Interactive Rotation Handling ---
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };

    const handleMouseDown = (e) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e) => {
      if (!isDragging) return;

      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;

      earthGroup.rotation.y += deltaX * 0.005;
      earthGroup.rotation.x += deltaY * 0.005;

      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    const canvasElement = renderer.domElement;
    canvasElement.addEventListener('mousedown', handleMouseDown);
    canvasElement.addEventListener('mousemove', handleMouseMove);
    canvasElement.addEventListener('mouseup', handleMouseUp);
    canvasElement.addEventListener('mouseleave', handleMouseUp);

    // For Touch Screen devices
    const handleTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      isDragging = true;
      previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const handleTouchMove = (e) => {
      if (!isDragging || e.touches.length !== 1) return;
      const deltaX = e.touches[0].clientX - previousMousePosition.x;
      const deltaY = e.touches[0].clientY - previousMousePosition.y;

      earthGroup.rotation.y += deltaX * 0.005;
      earthGroup.rotation.x += deltaY * 0.005;

      previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    canvasElement.addEventListener('touchstart', handleTouchStart, { passive: true });
    canvasElement.addEventListener('touchmove', handleTouchMove, { passive: true });
    canvasElement.addEventListener('touchend', handleMouseUp);

    // --- Render Anim Loop ---
    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const time = clock.getElapsedTime();

      // Gentle auto-rotation when user is not dragging
      if (!isDragging) {
        earthGroup.rotation.y += 0.002;
        // Periodic tilt wave
        earthGroup.rotation.x = 0.25 + Math.sin(time * 0.05) * 0.08;
      }

      // Update Aurora rings based on Kp index inputs
      const ap = getAuroraParams(kpIndex);
      
      // Update North Ring
      auroraNorth.position.y = ap.ringY;
      auroraNorth.scale.set(ap.ringRadius, 1, ap.ringRadius);
      auroraNorth.material.color.setHex(ap.color);
      auroraNorth.material.opacity = ap.opacity + Math.sin(time * 3) * 0.08; // pulse glow

      // Update South Ring
      auroraSouth.position.y = -ap.ringY;
      auroraSouth.scale.set(ap.ringRadius, 1, ap.ringRadius);
      auroraSouth.material.color.setHex(ap.color);
      auroraSouth.material.opacity = ap.opacity + Math.sin(time * 3 + Math.PI) * 0.08;

      // Animate hotspot pulsing rings
      hotspotGroup.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.geometry instanceof THREE.RingGeometry) {
          const ud = child.userData;
          ud.age += 0.05;
          const scale = 1 + Math.abs(Math.sin(ud.age * ud.pulseSpeed)) * 1.5;
          child.scale.set(scale, scale, 1);
          child.material.opacity = Math.max(0, 0.8 - (scale - 1) / 1.5);
        }
      });

      // Twinkle starfield particles
      starfield.rotation.y = time * 0.0005;

      renderer.render(scene, camera);
    };

    animate();

    // Cleanup hook
    return () => {
      cancelAnimationFrame(animationFrameId);
      canvasElement.removeEventListener('mousedown', handleMouseDown);
      canvasElement.removeEventListener('mousemove', handleMouseMove);
      canvasElement.removeEventListener('mouseup', handleMouseUp);
      canvasElement.removeEventListener('mouseleave', handleMouseUp);
      canvasElement.removeEventListener('touchstart', handleTouchStart);
      canvasElement.removeEventListener('touchmove', handleTouchMove);
      canvasElement.removeEventListener('touchend', handleMouseUp);
      
      if (mountRef.current && renderer.domElement.parentNode) {
        mountRef.current.removeChild(renderer.domElement);
      }
      
      // Dispose resources
      coreGeom.dispose();
      coreMat.dispose();
      wireGeom.dispose();
      wireMat.dispose();
      starsGeom.dispose();
      starsMat.dispose();
      hotspotGroup.children.forEach((c) => {
        if (c instanceof THREE.Mesh) {
          c.geometry.dispose();
          c.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [dimensions, kpIndex, gstEvents]);

  return (
    <div 
      style={{ 
        width: '100%', 
        height: '100%', 
        position: 'relative', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center',
        background: 'radial-gradient(circle at center, rgba(16, 26, 44, 0.3) 0%, transparent 70%)'
      }}
    >
      <div 
        ref={mountRef} 
        style={{ 
          width: '100%', 
          height: '100%', 
          cursor: 'grab' 
        }} 
      />
      
      {/* 3D Visualizer Overlay Legends */}
      <div style={{
        position: 'absolute',
        bottom: '12px',
        left: '12px',
        fontSize: '0.62rem',
        fontFamily: 'var(--font-mono)',
        color: 'var(--text-muted)',
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        backgroundColor: 'rgba(3, 5, 8, 0.7)',
        padding: '6px 10px',
        borderRadius: '4px',
        border: '1px solid var(--border-color)'
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', backgroundColor: kpIndex >= 7 ? '#bd00ff' : kpIndex >= 4 ? '#00ffcc' : '#39ff14', borderRadius: '50%', display: 'inline-block' }} />
          Auroral Oval (Kp={kpIndex})
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', backgroundColor: '#bd00ff', borderRadius: '50%', display: 'inline-block' }} />
          Geomagnetic Hotspots
        </span>
      </div>
    </div>
  );
}
