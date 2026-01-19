# Privacy-First Edge Proctoring: Technical Architecture & Design

**Version:** 2.0  
**Role:** Senior AI Systems Architect  
**Principle:** "Intelligence at the Edge, Integrity in the Cloud"

---

## 1. Core Architectural Pillars

The system operates on a strictly **Edge-First** philosophy. All biometric processing, anomaly detection, and risk scoring occur within the user's browser runtime. The server acts only as a secure ledger for exam state, metadata logs, and session management.

### 1.1 Privacy-First Data Flow

```mermaid
graph TD
    Client[Student Browser]
    WebWorker[Web Worker Thread<br/>(TensorFlow.js / WASM)]
    Server[Secure Server]
    Proctor[Proctor Dashboard]

    subgraph "Local Device (Trust Boundary)"
        Client -- "Video Frame (RGBA)" --> WebWorker
        WebWorker -- "Inference" --> WebWorker
        WebWorker -- "Metadata / Risk Score" --> Client
    end

    Client -- "Log: {type:'LOOK_AWAY', duration:2s, conf:0.9}" --> Server
    Server -- "Aggregation" --> Proctor
```

**Key constraints:**
*   **Video Retention:** `0s`. Frames are processed in memory and discarded immediately.
*   **Biometrics:** No face embeddings or fingerprints are stored server-side.
*   **Evidence:** In high-risk events (e.g., Score > 50), a **Privacy-Preserving Artifact** (e.g., a stick-figure landmark overlay or a heavily blurred thumbnail) can be optionally generated and encrypted.

---

## 2. The Vision Intelligence Pipeline

The pipeline is designed to eliminate the "twitchy" false positives common in first-gen proctoring tools. It moves from *stateless triggers* to *stateful behavioral analysis*.

### Phase 1: The Calibration Handshake (Mandatory)
Before the exam begins, the system establishes a baseline for the specific user's environment.

*   **Duration:** 10-15 seconds.
*   **Metrics Captured:**
    1.  **Neutral Head Pose (P0):** Reference Yaw, Pitch, Roll.
    2.  **Lighting Quality:** Mean luminance of the face region.
    3.  **Face Scale:** Ratio of face-width to frame-width (e.g., must be > 15%).
    4.  **Signal Noise:** Variance in landmark stability.

*   **Outcome:** `UserCalibrationProfile` object stored in React State. All subsequent detections are `Current - Baseline`.

### Phase 2: Detecting "Real" Anomalies
We replace raw thresholding with **Temporal Persistence Rules**.

| Detection Type | Logic | Thresholds (Relative) | Persistence |
| :--- | :--- | :--- | :--- |
| **Looking Away (Yaw)** | 3D Head Pose Estimation | `Yaw > ±25°` | > 1.5s continuous |
| **Looking Down (Pitch)** | 3D Head Pose Estimation | `Pitch < -20°` | > 1.5s continuous |
| **Speaking** | **Fusion**: VAD + Mouth Motion | `VAD_Signal && MouthFreq > 5Hz` | > 1.0s overlap |
| **Person Count** | Multi-face detection | `Count != 1` | > 3 frames (smoothed) |
| **Absence** | Face Detection Confidence | `Conf < 0.4` | > 3.0s |

### Phase 3: The Risk Scoring Engine
Violations are not binary ("Cheat" vs "Clean"). They are cumulative risk signals.

**Risk Formula:**
`CurrentRisk = Σ (Weight * EventSeverity) - Decay(Time)`

**Weights:**
*   `MULTIPLE_FACES`: **30** (Critical)
*   `ABSENCE`: **20** (High)
*   `TAB_SWITCH`: **15** (Medium)
*   `LOOK_AWAY`: **10** (Low/Common)
*   `SPEAKING`: **10** (Ambiguous)

**Risk Bands:**
*   **GREEN (0-19):** Normal behavior.
*   **AMBER (20-49):** "Monitor". Proctor notified.
*   **RED (50+):** "Review". Violation logged. Exam potentially paused.

---

## 3. Technology Stack & Implementation

### 3.1 Inference Engine
*   **Runtime:** `Face-api.js` (TensorFlow.js backend).
*   **Concurrency:** **Web Workers** are mandatory to prevent UI thread blocking.
*   **Backend:**
    *   `WebGL` (Preferred, GPU accelerated).
    *   `WASM` (Fallback for low-end devices).

### 3.2 Adaptive Polling
To save battery and CPU:
*   **Standard Mode:** Analyze every 1000ms.
*   **Suspicious Mode:** If `Risk > 10`, increase rate to 200ms for 5 seconds to capture granular data.
*   **Lighting Check:** Every 5s, check average pixel intensity. If `< 40` (0-255), prompt "Increase Lighting".

### 3.3 Audio-Visual Correlation
Speech detection is notoriously prone to false positives (coughing, background noise).
*   **Solution:** We use **Browser VAD** (Voice Activity Detection) libraries (e.g., `rikai` or `onnx-vad`).
*   **Rule:** A violation is only logged if:
    ```javascript
    if (AudioEnergy > Threshold && IsSpeechFrequency(audio) && MouthMotion > Threshold) {
       return TRUE;
    }
    ```

---

## 4. Anti-Circumvention Strategies

We stop chasing the "cat and mouse" game of blocking DevTools and instead focus on behavioral consistency.

1.  **Virtual Cam Detection (Simple):** Check if the video stream lacks noise/grain (perfectly static pixels) over 5 seconds.
2.  **Re-Entry Protocol:** If a user Alt-Tabs or exits Fullscreen:
    *   Exam Pauses instantly.
    *   Screen blur applied.
    *   **Requirement:** User must face the camera for 3 seconds (Stable Pose) to resume.
3.  **Session Binding:** The `CalibrationProfile` effectively signatures the user. If the person swapping even slightly resembles someone else, the `FaceMatch` confidence vs. baseline will drop (though not strictly biometric auth, it acts as a soft lock).

---

## 5. Review & Audit Experience

The Proctor Dashboard does not show a live video feed grid (privacy risk, bandwidth heavy). Instead:

*   **The Timeline View:** A horizontal scrutiny timeline showing color-coded segments (Green/Red).
*   **The Evidence Log:**
    *   `10:05:22` - **Speaking** (Confidence: 85%, Duration: 4s)
    *   `10:12:45` - **Multiple Faces** (Duration: 2s)
*   **Playback (Metadata):** Proctors can see a "reconstruction" where the system replays the landmark wireframe movements, preserving privacy while proving the violation (e.g., showing the wireframe head turning completely away).

---

## 6. Conclusion

This architecture shifts the paradigm from "Surveillance" to "Assisted Integrity". By processing at the edge, we respect user privacy, reduce server costs to near-zero, and provide a scientifically robust method for detecting misconduct that stands up to scrutiny.

*Architected by Senior AI Systems Engineer.*
