# � Comprehensive AI & Proctoring Architecture

**System:** Omnifex Proctoring System
**Status:** Production Ready
**Architecture:** Privacy-First, Edge-Computing
**Last Updated:** January 13, 2026

---

## 1. Core Philosophy: "Edge-First AI"

The Omnifex system moves AI inference **from the server to the browser**. This architectural decision provides three critical advantages:
1.  **Strict Privacy**: No video or audio feeds are ever sent to the server. Only mathematical abstractions (vectors, risk scores) and text metadata leave the device.
2.  **Scalability**: The computational cost is distributed to the client device, allowing the system to scale to infinite users without massive GPU backend costs.
3.  **Real-Time Feedback**: Violations are detected in milliseconds (16ms per frame) rather than waiting for server round-trips.

---

## 2. Generative AI Subsystem (Client-Side)

We utilize **Transformers.js** to run quantized Large Language Models (LLMs) and Speech models directly in the browser via WebAssembly (WASM).

### A. Question Generation ("Magic Fill")
*   **Model**: `Xenova/LaMini-Flan-T5-783M`
*   **Specs**: 783 Million Parameters, Quantized INT8 (~700MB).
*   **Functionality**:
    *   Generates complex Multiple Choice Questions (MCQ) based on a simple topic input.
    *   Performs instruction following to format output as `Question`, `Options`, `Answer`.
    *   **Heuristic Parser**: A custom regex-based parser handles the chatty output of T5 models to extract structured JSON data reliably.
*   **Performance**: ~2-5 seconds per question on standard laptop CPUs.

### B. Semantic Audio Proctoring (Whisper)
*   **Model**: `Xenova/whisper-tiny`
*   **Specs**: 39 Million Parameters, English optimized (~150MB).
*   **Functionality**:
    *   Triggered only when **Voice Activity > 50% Threshold**.
    *   Records a 4-second rolling buffer of audio.
    *   Transcribes speech to text locally.
    *   **Risk Logic**: If valid speech (>2 chars) is detected, it logs a `VERBAL_ANOMALY` risk event containing the **exact transcript** (e.g., *"Hey Siri, what is ..."*).

---

## 3. Computer Vision & Proctoring Engine

### A. Dynamic Calibration Phase
Before the exam begins, the AI builds a specialized **Biometric Profile** for the student.
*   **Duration**: 100 frames (~3-5 seconds).
*   **Captures**:
    *   **Baseline Head Pose**: Captures the user's natural sitting angle (Yaw/Pitch/Roll). This prevents false positives for students who naturally sit crooked.
    *   **Face Size**: Establishes the `minFaceSize` threshold relative to the camera distance.
*   **Outcome**: All subsequent detections are compared *relative* to this profile, not absolute zero.

### B. 3D Head Pose Estimation (PnP)
Instead of simple 2D ratios, we calculate 3D Euler angles from 68 facial landmarks.
*   **math**: Solves the Perspective-n-Point (PnP) problem using facial landmarks.
*   **Metrics**:
    *   **Yaw (Left/Right)**: Deviation > 25° triggers `LOOKING_AWAY`.
    *   **Pitch (Up/Down)**: Deviation > 20° triggers `LOOKING_DOWN`.
*   **Smoothing**: Uses a rolling average buffer (n=10) to eliminate jitter and random noise.

### C. Voice Activity Detection (VAD)
*   **Method**: Fast Fourier Transform (FFT) on Web Audio API `AnalyserNode`.
*   **Spectrum**: Analyzes specific frequency bins (300Hz - 3400Hz) corresponding to human vocal range.
*   **Threshold**: Ignores low-frequency background rumbles (AC, traffic).

---

## 4. The Risk Engine State Machine

Violations are not binary; they are probabilistic. The `RiskEngine` class manages integrity over time.

### A. Scoring Logic
Each violation type adds weight to the cumulative `Risk Score` (0-100).

| Violation Type | Weight | Decay Rate |
| :--- | :--- | :--- |
| **Speaking (Verbal)** | +15 | Slow (Repairable) |
| **Multiple Faces** | +30 | Very Slow (Severe) |
| **Face Missing** | +10 | Fast (Transient) |
| **Looking Away** | +5 | Medium |
| **Tab Switch** | +20 | None (Instant Flag) |

### B. Temporal Persistence
*   **Debouncing**: A violation often must persist for >1.5 seconds or appear in >60% of frames in a window to trigger.
*   **Decay**: The Risk Score naturally decays (heals) by 0.5 points per frame if behavior returns to normal, mimicking human forgiveness.
*   **Bands**:
    *   🟢 **Green (<20)**: Normal anxiety/movement.
    *   🟡 **Amber (20-50)**: Suspicious pattern.
    *   🔴 **Red (>50)**: Critical integrity breach.

---

## 5. Professor Analysis Dashboard

The loop is closed by providing professors with high-fidelity intelligence, not just "Alerts".

*   **Risk Timeline**: A visual timeline showing exactly when the Risk Score crossed into Red.
*   **Metadata Logs**:
    *   **Transcript**: "What is the answer to..."
    *   **Angle**: "Yaw: 45°"
    *   **Duration**: "Face missing for 12s"
*   **Integrity Meter**: A holistic bar chart representing the student's overall trustworthiness for the session.

---

*This document represents the technical implementation as of Git Commit `6bdd89c`.*
