import React from 'react';

export default function TelemetryGrid({ solarWind = {}, kpIndex = 3, solarFlares = [] }) {
  const { speed = 400, density = 5.0, bz = 2.0 } = solarWind;

  // Determine Kp storm severity level description
  const getKpSeverity = (kp) => {
    if (kp >= 8) return { label: 'G4/G5 Extreme Storm', color: 'var(--neon-purple)' };
    if (kp >= 5) return { label: 'G1/G3 Active Storm', color: 'var(--neon-orange)' };
    if (kp >= 4) return { label: 'Elevated Activity', color: 'var(--neon-cyan)' };
    return { label: 'Quiet / Normal', color: 'var(--neon-green)' };
  };

  const severity = getKpSeverity(kpIndex);
  
  // Calculate Aurora visibility probability (approximation based on Kp)
  const auroraProb = Math.min(100, Math.round((kpIndex / 9) * 100));

  // Extract latest flare details
  const latestFlare = solarFlares.length > 0 ? solarFlares[0] : { class: 'Quiet', region: 'N/A', duration: 0 };
  const isSolarFlareActive = latestFlare.class.startsWith('M') || latestFlare.class.startsWith('X');

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '10px',
      width: '100%',
      flexShrink: 0
    }}>
      
      {/* 🌪️ SOLAR WIND CARD */}
      <div className="dashboard-card" style={{ padding: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontWeight: 'bold', textTransform: 'uppercase' }}>
            Solar Wind Telemetry
          </span>
          <span className="pulse-indicator-cyan" />
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="digital-gauge">
            <span className="digital-gauge-label">Wind Velocity</span>
            <span className="digital-gauge-value mono-text" style={{ color: speed > 600 ? 'var(--neon-orange)' : 'var(--neon-cyan)' }}>
              {Math.round(speed).toLocaleString()} <span className="digital-gauge-unit">km/s</span>
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <div className="digital-gauge" style={{ flex: 1 }}>
              <span className="digital-gauge-label">Density</span>
              <span className="digital-gauge-value mono-text" style={{ fontSize: '1.1rem' }}>
                {density.toFixed(1)} <span className="digital-gauge-unit">p/cm³</span>
              </span>
            </div>
            
            <div className="digital-gauge" style={{ flex: 1 }}>
              <span className="digital-gauge-label">IMF Vector Bz</span>
              <span className="digital-gauge-value mono-text" style={{ fontSize: '1.1rem', color: bz < -2.0 ? 'var(--neon-orange)' : 'var(--neon-green)' }}>
                {bz > 0 ? '+' : ''}{bz.toFixed(1)} <span className="digital-gauge-unit">nT</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 🧲 GEOMAGNETIC ACTIVITY (KP INDEX) CARD */}
      <div className="dashboard-card" style={{ padding: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontWeight: 'bold', textTransform: 'uppercase' }}>
            Geomagnetic Magnetometer
          </span>
          <span className={kpIndex >= 5 ? 'pulse-indicator-orange' : 'pulse-indicator-green'} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="digital-gauge">
            <span className="digital-gauge-label">Planetary Kp Index</span>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span className="digital-gauge-value mono-text" style={{ color: severity.color, fontSize: '1.6rem' }}>
                Kp-{kpIndex} <span className="digital-gauge-unit">/ 9</span>
              </span>
              <span style={{
                fontSize: '0.58rem',
                fontFamily: 'var(--font-mono)',
                backgroundColor: `${severity.color}15`,
                color: severity.color,
                border: `1px solid ${severity.color}30`,
                padding: '2px 6px',
                borderRadius: '3px',
                textTransform: 'uppercase',
                fontWeight: 'bold'
              }}>
                {severity.label}
              </span>
            </div>
          </div>

          {/* Simple horizontal bar scale for Kp Index */}
          <div style={{ display: 'flex', height: '6px', backgroundColor: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
            {Array.from({ length: 9 }).map((_, idx) => (
              <div 
                key={idx} 
                style={{ 
                  flex: 1, 
                  backgroundColor: idx < kpIndex ? (idx >= 7 ? 'var(--neon-purple)' : idx >= 4 ? 'var(--neon-orange)' : 'var(--neon-green)') : 'transparent',
                  borderRight: '1px solid var(--bg-panel)' 
                }} 
              />
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', fontFamily: 'var(--font-mono)' }}>
            <span style={{ color: 'var(--text-muted)' }}>Aurora Prob:</span>
            <span style={{ color: severity.color, fontWeight: 'bold' }}>{auroraProb}%</span>
          </div>
        </div>
      </div>

      {/* ☀️ SOLAR FLARES MONITOR CARD */}
      <div className="dashboard-card" style={{ padding: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontWeight: 'bold', textTransform: 'uppercase' }}>
            Solar Flares (X-Ray Flux)
          </span>
          <span className={isSolarFlareActive ? 'pulse-indicator-orange' : 'pulse-indicator-cyan'} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="digital-gauge">
            <span className="digital-gauge-label">Peak Flux Class</span>
            <span className="digital-gauge-value mono-text" style={{ color: isSolarFlareActive ? 'var(--neon-orange)' : 'var(--neon-cyan)' }}>
              {latestFlare.class} <span className="digital-gauge-unit">Class</span>
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <div className="digital-gauge" style={{ flex: 1 }}>
              <span className="digital-gauge-label">Active Region</span>
              <span className="digital-gauge-value mono-text" style={{ fontSize: '1.1rem' }}>
                AR-{latestFlare.region}
              </span>
            </div>
            
            <div className="digital-gauge" style={{ flex: 1 }}>
              <span className="digital-gauge-label">Duration</span>
              <span className="digital-gauge-value mono-text" style={{ fontSize: '1.1rem' }}>
                {latestFlare.duration} <span className="digital-gauge-unit">min</span>
              </span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
