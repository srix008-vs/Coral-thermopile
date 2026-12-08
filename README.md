# CORAL THERMOPILE (G0659)

A polished, mobile-friendly **2D underwater survival puzzle game** built with **HTML5 Canvas**, **CSS3**, and **Vanilla ES6 JavaScript** — zero external game engines or frameworks required.

---

## 1. Story

You are an underwater reef engineer trapped deep inside **Sector G0659**, an ancient bioluminescent coral shelf. The reef's thermal energy grid has collapsed because shifting ocean currents continuously reverse between **EBB** and **FLOOD** intervals.

Explore the submerged chambers, harvest **Cooling Embers**, rotate **Atoll-Current Thermopile** nodes to redirect thermal beams, manage your oxygen supply, avoid **Calcifying Tide Barriers**, power open locked **Auxiliary Doors**, and escape through the **Final Reef Gateway**.

---

## 2. Objectives

1. **Survive** by monitoring your suit's **Hull Health** and **Oxygen (O₂)** meter (replenish O₂ at glowing Bubble Vents or collect O₂ pods).
2. **Harvest Cooling Embers** (`◆`) scattered across thermal coral formations.
3. **Align Thermopile Networks** by rotating relay and splitter nodes so thermal beams reach locked bulkheads.
4. **Adapt to EBB & FLOOD Currents**, watching how current-coupled nodes (`⇄`) reverse horizontal flow when the tide flips.
5. **Avoid Calcifying Tide Barriers** before their countdown hits zero, or route around them via alternative reef tunnels.
6. **Unlock Auxiliary Doors & Escape** through the Reef Gateway across all 5 progressive chambers.

---

## 3. Gameplay Mechanics

### Atoll-Current Thermopile Network
- **Thermal Sources (`⚡`)** emit continuous energy beams along their output direction.
- **Relay Nodes** & **Splitter Nodes** track live **temperature (°C)**, **energy capacity (`100`)**, **connection status**, and **direction (`N/S/E/W`)**.
- **Current-Coupled Nodes (`⇄`)** automatically reverse horizontal output (`East ↔ West`) whenever the ocean flips between **EBB** and **FLOOD**.

### Ebb & Flood Current System
- **EBB Phase**: Water flows **Right → Left**, gently drifting your diver leftward and enabling EBB-aligned doors & sluices (`E`).
- **FLOOD Phase**: Water flows **Left → Right**, reversing current-coupled thermopile nodes and opening FLOOD sluices (`F`) while sealing EBB-only chutes.
- A **3-second sonar warning** and visual badge pulse alert you before every reversal.

### Cooling Embers & Auxiliary Doors
- Each locked bulkhead displays its required **Cooling Embers**, **Thermopile Power status**, and **Current Phase** (`EBB`, `FLOOD`, or `ANY`).
- Collect embers and activate doors once all conditions are satisfied.

### Calcifying Tide Barriers
- Magenta crystalline barriers grow over a visible countdown timer.
- Once fully calcified (`SOLID`), they block passage and deal hull damage on contact before fracturing back down—forcing fast timing or alternative reef routes.

### Survival, Checkpoints & LocalStorage
- Stepping onto **Checkpoint (`CP`)** beacons saves your mid-level progress (position, unlocked doors, embers, node orientations) so you can retry from the checkpoint if your suit fails.
- Unlocked levels, best completion times, sound mute state, and touch control preferences persist automatically in **LocalStorage**.

---

## 4. Controls

### Desktop
| Key | Action |
| :--- | :--- |
| **W A S D** or **Arrow Keys** | Swim / Move |
| **E** | Collect Cooling Embers & Resources |
| **R** | Rotate nearby Thermopile Node |
| **Space** | Activate / Unlock Auxiliary Door (or interact) |
| **P** or **Esc** | Pause / Resume |

### Mobile (Touch Controls)
- **Left Virtual Joystick (`SWIM`)**: Smooth analog directional swimming.
- **Collect (`◆`)**: Harvest nearby Cooling Embers or pickups.
- **Rotate (`↻`)**: Rotate nearby Thermopile Node.
- **Activate (`⚡`)**: Unlock Auxiliary Doors or activate Gateway.
- **Top-right `⏸` button**: Open mobile Pause Menu.
*(Touch controls appear automatically on touch devices and can also be forced `ON` or `OFF` in Settings.)*

---

## 5. Progressive Levels

1. **Level 1 – GLOWING SHELF**: Learn underwater movement, O₂ bubble vents, Cooling Ember harvesting, rotating relay nodes, and EBB current door activation.
2. **Level 2 – REVERSING CHANNEL**: Introduces full **EBB ↔ FLOOD** cycles, tide sluices, and current-coupled reversing nodes (`⇄`) across two chambers.
3. **Level 3 – CALCIFYING PASSAGE**: Introduces growing **Calcifying Tide Barriers** with live countdowns and alternative upper/lower reef tunnels.
4. **Level 4 – THERMAL NETWORK**: Multi-branch **Splitter Nodes**, three sequential Auxiliary Doors, reversing currents, and tight ember management.
5. **Level 5 – THE ANCIENT REEF CORE**: Rapid 13-second current reversals, multiple calcifying barriers, four thermal zones, and a powered **Ancient Reef Gateway** finale.

---

## 6. Technologies Used

- **HTML5** (Semantic structure & Canvas element)
- **CSS3** (Responsive layout, glassmorphic HUD, animations, mobile viewport safe-areas)
- **JavaScript ES6** (`requestAnimationFrame` delta-time loop, collision physics, BFS thermopile network solver, procedural Web Audio API synthesizer, LocalStorage persistence)

---

## 7. Project Folder Structure

```text
coral-thermopile/
├── index.html
├── style.css
├── game.js
├── assets/
│   ├── images/
│   │   └── coral-emblem.svg
│   ├── sounds/
│   │   └── README.md
│   └── sprites/
│       └── reef-sprites.svg
└── README.md
```

---

## 8. How to Run

### Option A: Open Directly
Double-click `index.html` to open it in any modern desktop or mobile browser.

### Option B: VS Code Live Server (Recommended)
1. Open the `coral-thermopile` folder in **Visual Studio Code**.
2. Install/enable the **Live Server** extension.
3. Right-click `index.html` and select **Open with Live Server**.

---

## 9. Mobile Gameplay Instructions

- Playable in both **portrait** and **landscape** orientations on iOS Safari and Android Chrome.
- Page scrolling and pinch-zoom are disabled during active dives so joystick dragging stays responsive.
- Tap **Settings → On-Screen Touch Controls** (`AUTO` / `ON` / `OFF`) if you want to customize touch overlay visibility.
