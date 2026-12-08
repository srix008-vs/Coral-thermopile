# Sound Assets Note

Coral Thermopile (G0659) uses a zero-latency procedural Web Audio API synthesizer built directly into `game.js` (`SoundEngine`) so all underwater ambience, sonar warnings, ember chimes, thermopile pulses, and door unlocks play reliably across desktop, mobile iOS/Android, VS Code Live Server, and direct `file://` execution without CORS blocks or external asset latency.
