# Orbital.io — NASA Space Weather & Aurora Portal

A high-density space telemetry dashboard visualizing geomagnetic storm activity, solar wind currents, and active solar flares in real-time. The portal interfaces with live satellite tracking streams or runs local-first physics simulations to map current auroral oval expansions over Earth.

---

## Features

### 🌍 3D WebGL Auroral Oval Globe
*   Built on a custom **Three.js** canvas depicting Earth's rotation, terrain grids, and atmosphere.
*   Maps planetary auroral ovals (North and South poles) which dynamically scale, brighten, and change color (green to critical red) based on the **Planetary Kp-index**.
*   Plots real-time coordinate pins for Geomagnetic Storm (GST) event epicenters.

### 🛰️ NASA DONKI API Integration
*   Synchronizes with NASA's **Database Of Solar Electromagnetic Disturbances (DONKI)** REST API endpoints.
*   Pulls actual telemetry for active solar flares (`FLR`) and planetary geomagnetic storm indicators (`GST`).
*   **Automatic Fallback Simulator:** If the NASA API is rate-limited or the application is offline, the interface seamlessly engages a local physics simulation mimicking cosmic particles, CME (Coronal Mass Ejection) trajectories, and solar wind shifts.

### 📊 Space Weather Telemetry Readings
*   **Solar Wind Speed (km/s):** Evaluates solar current velocity.
*   **Solar Wind Density (p/cm³):** Measures particle count.
*   **IMF Bz (nT):** Tracks the interplanetary magnetic field vector (which prompts critical storms when dipping south).
*   **Planetary Kp-Index:** Displays planetary storm levels from calm `Kp-1` up to severe `Kp-9`.

### 📈 Live Magnetometer Timeline Chart
*   Renders a continuous historical line graph on canvas mapping Kp-Index shifts over a rolling 24-hour log.

### 💻 Deep Space Event Terminal Logger
*   A running log console that outputs real-time alerts, coronal hole stream crossings, and warning logs during critical magnetosphere shifts.

---

## Project Structure

```text
nasa-space-portal/
├── index.html            # Core layout and CSS bindings
├── package.json          # Vite compiler config & dependencies (React, Three.js)
├── vite.config.js        # Vite dev config
├── src/
│   ├── main.jsx          # Entry point
│   ├── App.jsx           # Master telemetry dashboard shell & simulation loops
│   ├── index.css         # Neon terminal styling system
│   └── components/
│       ├── Earth3D.jsx       # Three.js 3D WebGL Earth globe & aurora ovals
│       ├── TelemetryGrid.jsx # Interactive numeric reading readouts
│       ├── SpaceChart.jsx    # Historical magnetometer canvas chart
│       └── ConsoleLog.jsx    # Real-time satellite system logger console
```

---

## Installation & Local Launch

1.  **Open the directory:**
    ```bash
    cd C:\Users\dell\.gemini\antigravity\scratch\nasa-space-portal
    ```

2.  **Install dependencies:**
    Ensure Node.js is installed, then run:
    ```bash
    npm install
    ```

3.  **Start the hot-reloading development server:**
    ```bash
    npm run dev
    ```
    Open the server URL printed in the terminal (usually `http://localhost:5173` or `http://localhost:3000`).

4.  **Production build compilation:**
    ```bash
    npm run build
    ```
    Creates compiled and minified static assets in the `dist/` folder.
