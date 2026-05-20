import React, { useEffect, useRef, useState } from 'react';

export default function SpaceChart({ history = [] }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 500, height: 250 });
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Update canvas size on resize
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({ width: Math.max(width, 300), height: Math.max(height, 180) });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Draw chart inside useEffect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = dimensions;
    const dpr = window.devicePixelRatio || 1;
    
    // Scale for high density screens
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Background clear
    ctx.fillStyle = '#0a0f16';
    ctx.fillRect(0, 0, width, height);

    if (history.length === 0) {
      ctx.fillStyle = '#627b99';
      ctx.font = '12px "Fira Code", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NO MAGNETOMETER TELEMETRY DATA', width / 2, height / 2);
      return;
    }

    // Paddings
    const paddingLeft = 35;
    const paddingRight = 15;
    const paddingTop = 25;
    const paddingBottom = 30;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    // Helper functions for coordinate scaling
    const getX = (idx) => {
      if (history.length <= 1) return paddingLeft + chartWidth / 2;
      return paddingLeft + (idx / (history.length - 1)) * chartWidth;
    };

    const getY = (kp) => {
      // Scale Kp index from 0 to 9
      const ratio = kp / 9.0;
      return paddingTop + chartHeight - ratio * chartHeight;
    };

    // Draw Grid Lines (Horizontal Kp levels)
    ctx.strokeStyle = 'rgba(23, 36, 54, 0.4)';
    ctx.lineWidth = 1;
    ctx.font = '8px "Fira Code", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const KpThresholds = [0, 3, 5, 7, 9];
    KpThresholds.forEach((kp) => {
      const y = getY(kp);
      
      ctx.beginPath();
      ctx.moveTo(paddingLeft, y);
      ctx.lineTo(paddingLeft + chartWidth, y);
      ctx.stroke();

      // Labels on Y axis
      let color = 'var(--text-muted)';
      if (kp >= 7) color = '#bd00ff'; // Purple
      else if (kp >= 5) color = '#ff6c00'; // Orange
      else if (kp >= 3) color = '#00f0ff'; // Cyan
      ctx.fillStyle = color;
      
      ctx.fillText(`Kp-${kp}`, paddingLeft - 8, y);
    });

    // Draw Line and Gradient Area
    ctx.beginPath();
    history.forEach((pt, idx) => {
      const x = getX(idx);
      const y = getY(pt.kp);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    // Save path for stroke
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Create area gradient filling underneath
    const grad = ctx.createLinearGradient(0, paddingTop, 0, paddingTop + chartHeight);
    grad.addColorStop(0, 'rgba(0, 240, 255, 0.25)');
    grad.addColorStop(1, 'rgba(0, 240, 255, 0.0)');
    
    // Complete closed shape for gradient area filling
    ctx.lineTo(getX(history.length - 1), paddingTop + chartHeight);
    ctx.lineTo(getX(0), paddingTop + chartHeight);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Draw Points on line
    history.forEach((pt, idx) => {
      const x = getX(idx);
      const y = getY(pt.kp);
      
      let pColor = '#00f0ff';
      if (pt.kp >= 7) pColor = '#bd00ff';
      else if (pt.kp >= 5) pColor = '#ff6c00';

      ctx.fillStyle = pColor;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Inner dot
      ctx.fillStyle = '#0a0f16';
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw Crosshairs and Hover Tooltip
    if (hoveredPoint !== null && history[hoveredPoint]) {
      const pt = history[hoveredPoint];
      const x = getX(hoveredPoint);
      const y = getY(pt.kp);

      // Dash crosshairs
      ctx.strokeStyle = 'rgba(189, 0, 255, 0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);

      // Vertical line
      ctx.beginPath();
      ctx.moveTo(x, paddingTop);
      ctx.lineTo(x, paddingTop + chartHeight);
      ctx.stroke();

      // Horizontal line
      ctx.beginPath();
      ctx.moveTo(paddingLeft, y);
      ctx.lineTo(paddingLeft + chartWidth, y);
      ctx.stroke();

      ctx.setLineDash([]); // Reset line dash

      // Pulse circle on active point
      ctx.strokeStyle = '#bd00ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.stroke();

      // Draw tooltip values inside header
      ctx.fillStyle = '#bd00ff';
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [dimensions, history, hoveredPoint]);

  // Find nearest point on hover
  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas || history.length === 0) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const paddingLeft = 35;
    const paddingRight = 15;
    const chartWidth = dimensions.width - paddingLeft - paddingRight;

    // Map mouse X to closest point index
    const relativeX = x - paddingLeft;
    const fraction = relativeX / chartWidth;
    const index = Math.round(fraction * (history.length - 1));

    if (index >= 0 && index < history.length) {
      setHoveredPoint(index);
      setMousePos({ x, y });
    } else {
      setHoveredPoint(null);
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  const activePoint = hoveredPoint !== null ? history[hoveredPoint] : history[history.length - 1];

  return (
    <div 
      ref={containerRef} 
      className="dashboard-card" 
      style={{ 
        flex: '1 1 200px', 
        height: '100%',
        position: 'relative' 
      }}
    >
      <div className="card-header">
        <span>Magnetosphere Activity Timeline (24h)</span>
        {activePoint && (
          <span className="mono-text" style={{ color: 'var(--neon-cyan)', textTransform: 'none' }}>
            Time: {new Date(activePoint.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} | Kp: <span style={{ color: activePoint.kp >= 5 ? 'var(--neon-orange)' : 'var(--neon-cyan)', fontWeight: 'bold' }}>{activePoint.kp.toFixed(1)}</span>
          </span>
        )}
      </div>

      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          width: '100%',
          height: 'calc(100% - 31px)',
          display: 'block',
          cursor: 'crosshair'
        }}
      />
    </div>
  );
}
