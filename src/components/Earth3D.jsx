import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// Vector coordinates mapping out simplified global continents
const LAND_POLYGONS = [
  // North America
  [[-168, 65], [-150, 70], [-120, 72], [-100, 68], [-80, 62], [-74, 68], [-60, 60], [-55, 52], [-70, 48], [-60, 45], [-80, 25], [-98, 26], [-105, 19], [-85, 12], [-80, 8], [-83, 8], [-90, 15], [-105, 20], [-110, 22], [-115, 32], [-125, 48], [-165, 54], [-168, 65]],
  // Greenland
  [[-70, 70], [-60, 83], [-30, 83], [-18, 75], [-40, 60], [-55, 60], [-70, 70]],
  // South America
  [[-80, 12], [-72, 10], [-60, 5], [-50, -5], [-35, -6], [-40, -20], [-60, -45], [-70, -53], [-76, -54], [-73, -40], [-80, -15], [-81, -5], [-80, 12]],
  // Africa
  [[-17, 32], [-5, 36], [10, 37], [20, 32], [32, 31], [34, 27], [43, 12], [51, 11], [46, -20], [40, -34], [18, -34], [10, 5], [-17, 15], [-17, 32]],
  // Eurasia
  [[-10, 62], [10, 60], [10, 68], [25, 71], [30, 70], [60, 75], [80, 77], [100, 77], [140, 77], [170, 68], [180, 65], [170, 60], [140, 50], [140, 35], [120, 30], [108, 12], [105, 2], [97, 10], [80, 6], [75, 10], [72, 22], [68, 8], [48, 12], [43, 22], [35, 30], [35, 15], [12, 12], [28, 40], [20, 48], [5, 48], [-5, 42], [-9, 39], [-10, 62]],
  // United Kingdom
  [[-6, 50], [-2, 50], [-2, 58], [-6, 58], [-6, 50]],
  // Japan
  [[130, 30], [140, 38], [142, 43], [145, 45], [140, 40], [130, 30]],
  // Madagascar
  [[47, -25], [49, -12], [44, -15], [43, -25], [47, -25]],
  // Australia
  [[113, -26], [130, -20], [136, -12], [143, -10], [153, -28], [147, -35], [140, -38], [115, -34], [113, -26]],
  // Antarctica
  [[-180, -75], [180, -75], [180, -90], [-180, -90]]
];

// Generates highly realistic procedural color texture representing biomes (ice caps, forests, deserts)
const createEarthMapTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  
  // 1. Deep Ocean Background: Royal-to-midnight blue gradient
  const waterGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  waterGrad.addColorStop(0, '#020d20');   // Polar cold dark ocean
  waterGrad.addColorStop(0.3, '#0b2347');  // Deep temperate ocean
  waterGrad.addColorStop(0.5, '#12396b');  // Lighter equatorial blue (shallow shelf hint)
  waterGrad.addColorStop(0.7, '#0b2347');  // Southern oceans
  waterGrad.addColorStop(1, '#020d20');   // Antarctic ice ocean
  
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // 2. Helper to convert lat/lon to Canvas coordinates
  const mapCoords = (lon, lat) => {
    const x = ((lon + 180) / 360) * canvas.width;
    const y = ((90 - lat) / 180) * canvas.height;
    return { x, y };
  };

  // 3. Climate/Vegetation vertical gradient to color landmasses naturally
  const landGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  landGrad.addColorStop(0, '#ffffff');      // North Pole ice cap
  landGrad.addColorStop(0.08, '#f0f3f6');    // Tundra edge
  landGrad.addColorStop(0.18, '#325828');   // Northern coniferous forests (dark green)
  landGrad.addColorStop(0.35, '#3b6c2a');   // Temperate green
  landGrad.addColorStop(0.48, '#c9ae82');   // Desert belt (Sahara/Gobi) (sandy gold/brown)
  landGrad.addColorStop(0.52, '#184711');   // Lush equatorial rain forests (deep green)
  landGrad.addColorStop(0.65, '#2e5b22');   // Southern temperate regions
  landGrad.addColorStop(0.85, '#eef2f7');   // Southern ice shelves
  landGrad.addColorStop(0.9, '#ffffff');    // Antarctic glacier ice sheet

  ctx.fillStyle = landGrad;

  // Render landmasses
  const drawPolygon = (poly) => {
    if (poly.length < 2) return;
    ctx.beginPath();
    const start = mapCoords(poly[0][0], poly[0][1]);
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i < poly.length; i++) {
      const p = mapCoords(poly[i][0], poly[i][1]);
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fill();
  };

  LAND_POLYGONS.forEach(drawPolygon);
  
  return new THREE.CanvasTexture(canvas);
};

// Generates roughness mapping canvas: water is super shiny (roughness 0.12), land is matte (roughness 0.85)
const createEarthRoughnessTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  
  // Water is dark (low roughness -> very shiny specular reflections)
  ctx.fillStyle = '#222222';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Land is light gray (high roughness -> matte diffuse scattering)
  ctx.fillStyle = '#d9d9d9';
  
  const mapCoords = (lon, lat) => {
    const x = ((lon + 180) / 360) * canvas.width;
    const y = ((90 - lat) / 180) * canvas.height;
    return { x, y };
  };

  const drawPolygon = (poly) => {
    if (poly.length < 2) return;
    ctx.beginPath();
    const start = mapCoords(poly[0][0], poly[0][1]);
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i < poly.length; i++) {
      const p = mapCoords(poly[i][0], poly[i][1]);
      ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fill();
  };

  LAND_POLYGONS.forEach(drawPolygon);
  
  return new THREE.CanvasTexture(canvas);
};

// Generates procedural swirling clouds to overlay on top of the planet
const createEarthCloudsTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw soft cloud formations
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * canvas.width;
    const y = 80 + Math.random() * (canvas.height - 160); // Keep clouds away from extreme poles
    const radius = 30 + Math.random() * 85;
    
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    grad.addColorStop(0.4, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw cloud bands / jet streams
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 14;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    const y = 100 + Math.random() * 312;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      canvas.width * 0.25, y + (Math.random() - 0.5) * 90,
      canvas.width * 0.75, y + (Math.random() - 0.5) * 90,
      canvas.width, y
    );
    ctx.stroke();
  }
  
  return new THREE.CanvasTexture(canvas);
};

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

    // 1. Realistic Core Earth Sphere
    const coreGeom = new THREE.SphereGeometry(R, 64, 64);
    const texture = createEarthMapTexture();
    const roughnessTexture = createEarthRoughnessTexture();
    const coreMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughnessMap: roughnessTexture,
      roughness: 1.0,
      bumpMap: texture,
      bumpScale: 0.02,
      metalness: 0.05
    });
    const coreMesh = new THREE.Mesh(coreGeom, coreMat);
    earthGroup.add(coreMesh);

    // 2. Realistic Swirling Clouds Layer
    const cloudGeom = new THREE.SphereGeometry(R + 0.015, 64, 64);
    const cloudTexture = createEarthCloudsTexture();
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudTexture,
      transparent: true,
      opacity: 0.7,
      depthWrite: false
    });
    const cloudMesh = new THREE.Mesh(cloudGeom, cloudMat);
    earthGroup.add(cloudMesh);

    // 3. Holographic Latitude/Longitude Wireframe Grid
    const wireGeom = new THREE.SphereGeometry(R + 0.025, 24, 24);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00c8ff,
      wireframe: true,
      transparent: true,
      opacity: 0.08
    });
    const wireMesh = new THREE.Mesh(wireGeom, wireMat);
    earthGroup.add(wireMesh);

    // Add cinematic orbital lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff5ea, 1.5);
    sunLight.position.set(5, 3, 5); // Sun source
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x00c8ff, 0.45);
    fillLight.position.set(-5, -3, -5); // Soft blue light from deep space
    scene.add(fillLight);

    // 4. Dynamic Auroral Rings (North and South)
    // Auroral ring radius and height coordinates vary based on Kp index
    const getAuroraParams = (kp) => {
      const latitudeDeg = Math.max(50, 75 - kp * 2.5); // Kp=0 -> 75 deg, Kp=9 -> 52 deg
      const latRad = (latitudeDeg * Math.PI) / 180;
      
      const ringY = R * Math.sin(latRad);
      const ringRadius = R * Math.cos(latRad) + 0.05;
      const opacity = Math.min(0.8, 0.25 + kp * 0.06);
      
      // Color shifts from green to purple/red at extreme Kp levels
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

    // 5. Starfield Background Particle Group
    const starsGeom = new THREE.BufferGeometry();
    const starsCount = 150;
    const starsPos = new Float32Array(starsCount * 3);
    
    for (let i = 0; i < starsCount * 3; i += 3) {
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

    // 6. Active Event Hotspots Nodes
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
      while (hotspotGroup.children.length > 0) {
        const obj = hotspotGroup.children[0];
        hotspotGroup.remove(obj);
      }

      gstEvents.forEach((evt) => {
        const pos = gpsToVector(evt.lat, evt.lon, R + 0.04);
        
        // Pin Mesh
        const pinGeom = new THREE.SphereGeometry(0.04, 8, 8);
        const pinMat = new THREE.MeshBasicMaterial({
          color: 0xbd00ff,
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
        ring.lookAt(new THREE.Vector3(0, 0, 0));
        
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

      // Gentle auto-rotation
      if (!isDragging) {
        earthGroup.rotation.y += 0.002;
        earthGroup.rotation.x = 0.25 + Math.sin(time * 0.05) * 0.08;
      }

      // Rotate clouds slightly relative to land
      cloudMesh.rotation.y += 0.0006;

      // Update Aurora rings based on Kp index inputs
      const ap = getAuroraParams(kpIndex);
      
      auroraNorth.position.y = ap.ringY;
      auroraNorth.scale.set(ap.ringRadius, 1, ap.ringRadius);
      auroraNorth.material.color.setHex(ap.color);
      auroraNorth.material.opacity = ap.opacity + Math.sin(time * 3) * 0.08;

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
      cloudGeom.dispose();
      cloudMat.dispose();
      wireGeom.dispose();
      wireMat.dispose();
      starsGeom.dispose();
      starsMat.dispose();
      texture.dispose();
      roughnessTexture.dispose();
      cloudTexture.dispose();
      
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
