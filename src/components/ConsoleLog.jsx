import React, { useEffect, useRef } from 'react';

export default function ConsoleLog({ logs = [] }) {
  const containerRef = useRef(null);

  // Auto-scroll to bottom on new log additions
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  // Determine line style based on log level
  const getLogStyle = (level) => {
    switch (level) {
      case 'WARN':
        return { color: 'var(--neon-orange)' };
      case 'ALERT':
        return { color: 'var(--neon-purple)', fontWeight: 'bold' };
      case 'SUCCESS':
        return { color: 'var(--neon-green)' };
      case 'INFO':
      default:
        return { color: 'var(--neon-cyan)' };
    }
  };

  return (
    <div className="dashboard-card" style={{ flex: '1 1 150px', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="card-header">
        <span>Space Weather telemetry logs</span>
        <span style={{ color: 'var(--text-muted)' }}>stdout CLI stream</span>
      </div>

      <div
        ref={containerRef}
        style={{
          flex: 1,
          backgroundColor: '#030508',
          padding: '10px 14px',
          overflowY: 'auto',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.68rem',
          lineHeight: '1.45',
          wordBreak: 'break-all'
        }}
      >
        {logs.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '20px' }}>
            CONNECTING TO DEEP SPACE TELEMETRY FEED...
          </div>
        ) : (
          logs.map((log, idx) => (
            <div key={idx} style={{ marginBottom: '4px', display: 'flex', gap: '8px' }}>
              <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                [{log.time}]
              </span>
              <span style={getLogStyle(log.level)}>
                {log.text}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
