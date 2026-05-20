import React, { useState, useEffect } from 'react';
import Earth3D from './components/Earth3D';
import TelemetryGrid from './components/TelemetryGrid';
import SpaceChart from './components/SpaceChart';
import ConsoleLog from './components/ConsoleLog';

const DEFAULT_KP_HISTORY = [
  { time: Date.now() - 3600000 * 12, kp: 2.0 },
  { time: Date.now() - 3600000 * 10, kp: 3.5 },
  { time: Date.now() - 3600000 * 8, kp: 4.0 },
  { time: Date.now() - 3600000 * 6, kp: 5.5 },
  { time: Date.now() - 3600000 * 4, kp: 4.5 },
  { time: Date.now() - 3600000 * 2, kp: 3.0 },
  { time: Date.now(), kp: 3.2 }
];

const DEFAULT_FLARES = [
  { class: 'M1.5', region: '3685', duration: 18, time: new Date() },
  { class: 'C8.2', region: '3682', duration: 12, time: new Date(Date.now() - 7200000) }
];

export default function App() {
  // --- Dashboard Telemetry State ---
  const [solarWind, setSolarWind] = useState({ speed: 412, density: 4.8, bz: 1.5 });
  const [kpIndex, setKpIndex] = useState(3);
  const [kpHistory, setKpHistory] = useState(DEFAULT_KP_HISTORY);
  const [solarFlares, setSolarFlares] = useState(DEFAULT_FLARES);
  
  // Geomagnetic Storm event hotspots mapping
  const [gstEvents, setGstEvents] = useState([
    { id: '1', lat: 64.14, lon: -21.94, intensity: 3 }, // Reykjavik, Iceland
    { id: '2', lat: 69.64, lon: 18.95, intensity: 4 },  // Tromso, Norway
    { id: '3', lat: 64.83, lon: -147.71, intensity: 2 } // Fairbanks, Alaska
  ]);

  const [logs, setLogs] = useState([]);
  const [apiStatus, setApiStatus] = useState('CONNECTING'); // CONNECTING, ONLINE, SIMULATED

  // Append logs utility
  const addLog = (text, level = 'INFO') => {
    const timeStr = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev.slice(-99), { time: timeStr, text, level }]);
  };

  // --- API Bootstrapping ---
  useEffect(() => {
    const fetchNasaTelemetry = async () => {
      addLog('Initializing telemetry handshake with NASA DONKI portal...', 'INFO');
      
      const today = new Date().toISOString().split('T')[0];
      const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
      
      try {
        // Fetch Geomagnetic Storms
        const gstPromise = fetch(`https://api.nasa.gov/DONKI/GST?startDate=${sevenDaysAgo}&endDate=${today}&api_key=DEMO_KEY`);
        // Fetch Solar Flares
        const flrPromise = fetch(`https://api.nasa.gov/DONKI/FLR?startDate=${sevenDaysAgo}&endDate=${today}&api_key=DEMO_KEY`);

        const [gstRes, flrRes] = await Promise.all([gstPromise, flrPromise]);
        
        if (!gstRes.ok || !flrRes.ok) throw new Error('NASA API Limit / Response Failure');

        const gstData = await gstRes.json();
        const flrData = await flrRes.json();

        // 1. Process Geomagnetic Storms (GST)
        const parsedHistory = [];
        const parsedHotspots = [];
        
        if (Array.isArray(gstData) && gstData.length > 0) {
          gstData.forEach((storm, idx) => {
            if (storm.allObservations) {
              storm.allObservations.forEach((obs) => {
                parsedHistory.push({
                  time: new Date(obs.observedTime).getTime(),
                  kp: parseFloat(obs.kpIndex)
                });
              });
            }
            // Add a mock coordinate point for this storm
            parsedHotspots.push({
              id: storm.gstID || idx.toString(),
              lat: 55 + Math.random() * 15,
              lon: -180 + Math.random() * 360,
              intensity: 3
            });
          });
        }

        // Sort timeline chronologically
        parsedHistory.sort((a, b) => a.time - b.time);
        
        // 2. Process Solar Flares (FLR)
        const parsedFlares = [];
        if (Array.isArray(flrData) && flrData.length > 0) {
          flrData.slice(0, 10).forEach((flr) => {
            parsedFlares.push({
              class: flr.classType || 'C1.0',
              region: flr.activeRegionNum ? flr.activeRegionNum.toString() : 'N/A',
              duration: 15, // default approximation
              time: new Date(flr.peakTime)
            });
          });
        }

        // Update states with NASA API data
        if (parsedHistory.length > 0) {
          setKpHistory(parsedHistory.slice(-15));
          const latestKp = parsedHistory[parsedHistory.length - 1].kp;
          setKpIndex(latestKp);
          
          // Generate Solar Wind relative to actual Kp
          setSolarWind({
            speed: 360 + latestKp * 40 + Math.random() * 15,
            density: 3.5 + latestKp * 0.7,
            bz: 4.0 - latestKp * 1.6
          });
        }

        if (parsedHotspots.length > 0) {
          setGstEvents(parsedHotspots.slice(0, 5));
        }

        if (parsedFlares.length > 0) {
          setSolarFlares(parsedFlares);
        }

        setApiStatus('ONLINE');
        addLog('NASA DONKI satellite connection established. Live data sync complete.', 'SUCCESS');
        addLog(`Geomagnetic storm levels holding at Kp-${kpIndex}.`, 'INFO');
      } catch (err) {
        console.warn('NASA API loading failed. Launching cosmic telemetry simulation:', err);
        setApiStatus('SIMULATED');
        addLog('NASA API connection rate-limited or offline. Transitioning to local simulation.', 'WARN');
        addLog('Deep space mock receiver online.', 'SUCCESS');
      }
    };

    fetchNasaTelemetry();
  }, []);

  // --- Live Telemetry Simulation Tick Loop ---
  useEffect(() => {
    const simulationInterval = setInterval(() => {
      const now = new Date();

      setSolarWind((prevWind) => {
        // Ticking wind speed with realistic fluctuations
        const changeSpeed = (Math.random() - 0.49) * 4;
        const nextSpeed = Math.max(300, Math.min(950, prevWind.speed + changeSpeed));
        
        const changeDensity = (Math.random() - 0.5) * 0.15;
        const nextDensity = Math.max(1.0, Math.min(25.0, prevWind.density + changeDensity));

        const changeBz = (Math.random() - 0.52) * 0.25; // slight downward drift bias
        const nextBz = Math.max(-12.0, Math.min(10.0, prevWind.bz + changeBz));

        // Periodically adjust Kp index based on Solar Wind Speed and magnetic field Bz
        setKpIndex((prevKp) => {
          let computedKp = prevKp;
          
          // If Bz dips below 0 or wind speed climbs, elevate Kp index
          if (nextBz < -4.0 && nextSpeed > 600) {
            computedKp = Math.min(9.0, prevKp + 0.5);
          } else if (nextBz > 2.0 && nextSpeed < 450) {
            computedKp = Math.max(1.0, prevKp - 0.5);
          } else {
            // Random micro-fluctuations
            if (Math.random() < 0.15) {
              computedKp = Math.max(1.0, Math.min(9.0, prevKp + (Math.random() > 0.5 ? 0.5 : -0.5)));
            }
          }

          // If Kp Index changed, append to history
          if (computedKp !== prevKp) {
            setKpHistory((prevHist) => {
              const updatedHist = [...prevHist, { time: now.getTime(), kp: computedKp }];
              if (updatedHist.length > 25) updatedHist.shift();
              return updatedHist;
            });

            // Log Kp shift events
            if (computedKp >= 5) {
              addLog(`MAGNETOSPHERE CRITICAL: Geomagnetic storm index elevated to Kp-${computedKp}`, 'ALERT');
            } else if (computedKp !== prevKp) {
              addLog(`Planetary Kp index shifted to ${computedKp}`, 'INFO');
            }
          }

          return computedKp;
        });

        // Trigger random Space Weather events inside the tick loop
        const roll = Math.random();
        
        // 1. Solar Flare Event (2% chance per tick)
        if (roll < 0.02) {
          const classes = ['C9.1', 'M1.2', 'M4.8', 'M9.2', 'X1.1', 'X2.5'];
          const pickedClass = classes[Math.floor(Math.random() * classes.length)];
          const region = (3600 + Math.floor(Math.random() * 99)).toString();
          const duration = 10 + Math.floor(Math.random() * 25);
          
          const newFlare = { class: pickedClass, region, duration, time: now };
          setSolarFlares((prev) => [newFlare, ...prev.slice(0, 9)]);

          const isMajor = pickedClass.startsWith('M') || pickedClass.startsWith('X');
          addLog(
            `SOLAR FLARE DETECTED: ${pickedClass} class peak eruption registered in Active Region AR-${region}`,
            isMajor ? 'ALERT' : 'WARN'
          );

          // If it's a major flare, instantly trigger geomagnetic disturbance with delay
          if (pickedClass.startsWith('X')) {
            addLog(`Coronal Mass Ejection (CME) heading Earthward. Magnetometer ETA 48 hours.`, 'WARN');
          }
        }

        // 2. High Speed Stream Warning (1% chance per tick)
        if (roll > 0.985 && roll < 0.995) {
          addLog(`Elevated high speed coronal stream crossing satellite sensor arrays.`, 'WARN');
        }

        return { speed: nextSpeed, density: nextDensity, bz: nextBz };
      });

    }, 2000);

    return () => clearInterval(simulationInterval);
  }, [kpIndex]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      width: '100vw',
      padding: '10px',
      gap: '10px',
      boxSizing: 'border-box',
      backgroundColor: '#030508'
    }}>
      
      {/* 🚀 Header bar */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 14px',
        backgroundColor: 'var(--bg-panel)',
        border: '1px solid var(--border-color)',
        borderRadius: '6px',
        height: '46px',
        flexShrink: 0
      }}>
        {/* Portal branding */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h1 className="mono-text" style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--neon-cyan)' }}>
            ORBITAL.IO
          </h1>
          <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            NASA SPACE WEATHER PORTAL
          </span>
        </div>

        {/* Global Connection Health indicator */}
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center', fontSize: '0.68rem', fontFamily: 'var(--font-mono)' }}>
          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '2px 8px',
            borderRadius: '20px',
            background: apiStatus === 'ONLINE' ? 'rgba(57, 255, 20, 0.1)' : 'rgba(255, 108, 0, 0.1)',
            color: apiStatus === 'ONLINE' ? 'var(--neon-green)' : 'var(--neon-orange)',
            border: apiStatus === 'ONLINE' ? '1px solid rgba(57, 255, 20, 0.2)' : '1px solid rgba(255, 108, 0, 0.2)'
          }}>
            <span className={apiStatus === 'ONLINE' ? 'pulse-indicator-green' : 'pulse-indicator-orange'} style={{ width: '5px', height: '5px' }} />
            NASA SATELLITE: {apiStatus}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>
            SYSTEM DATE: {nowDateString()} UTC
          </span>
        </div>
      </header>

      {/* 📊 Main high density grid */}
      <div style={{
        display: 'flex',
        flex: 1,
        minHeight: 0,
        gap: '10px',
        width: '100%'
      }}>
        
        {/* COLUMN 1: Three.js 3D Earth visualization card */}
        <div className="dashboard-card" style={{ flex: '1.2 1 350px', height: '100%', minWidth: 0 }}>
          <div className="card-header">
            <span>Aurora auroral oval mapping visualizer</span>
            <span style={{ color: 'var(--neon-cyan)' }}>3D WebGL render</span>
          </div>
          <Earth3D kpIndex={kpIndex} gstEvents={gstEvents} />
        </div>

        {/* COLUMN 2: Telemetry dashboard diagnostics */}
        <div style={{
          flex: '1 1 300px',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          gap: '10px',
          minWidth: 0
        }}>
          {/* Readout meters */}
          <TelemetryGrid 
            solarWind={solarWind} 
            kpIndex={kpIndex} 
            solarFlares={solarFlares} 
          />

          {/* Canvas magnetometer chart */}
          <SpaceChart history={kpHistory} />

          {/* Console logger log box */}
          <ConsoleLog logs={logs} />
        </div>

      </div>
    </div>
  );
}

// Simple date parser helper
function nowDateString() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${(d.getUTCMonth()+1).toString().padStart(2,'0')}-${d.getUTCDate().toString().padStart(2,'0')} | ${d.getUTCHours().toString().padStart(2,'0')}:${d.getUTCMinutes().toString().padStart(2,'0')}:${d.getUTCSeconds().toString().padStart(2,'0')}`;
}
