export interface FaceLandmarks {
    getNose(): any[];
    getJawOutline(): any[];
    getMouth(): any[];
    getLeftEye(): any[];
    getRightEye(): any[];
    positions: { x: number; y: number }[];
}

export interface HeadPose {
    yaw: number;   // Left/Right rotation (-90 to 90)
    pitch: number; // Up/Down tilt (-90 to 90)
    roll: number;  // Head tilt sideways (-90 to 90)
}

/**
 * Estimates 3D Head Pose (Yaw, Pitch, Roll) from 2D Face Landmarks using geometric ratios.
 * This is a heuristic approximation suitable for proctoring without a full 3D model.
 */
export function estimateHeadPose(landmarks: FaceLandmarks): HeadPose {
    const nose = landmarks.getNose();
    const jaw = landmarks.getJawOutline();
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();

    const noseTip = nose[3];
    const leftCheek = jaw[0];
    const rightCheek = jaw[16];
    const chin = jaw[8];

    // --- YAW (Turning Left/Right) ---
    // Calculate distance from nose to left/right edges of face
    const distToLeft = Math.abs(noseTip.x - leftCheek.x);
    const distToRight = Math.abs(noseTip.x - rightCheek.x);
    // Yaw Ratio: 0 (Left Profile) <-> 0.5 (Front) <-> 1 (Right Profile) approximately
    // Real mapping: (R - L) / (R + L) gives range -1 to 1.
    const yawRatio = (distToRight - distToLeft) / (distToRight + distToLeft);
    // Map to approx degrees: multiply by ~90 (heuristic)
    const yaw = yawRatio * 90;

    // --- PITCH (Looking Up/Down) ---
    // Compare nose vertical position relative to eye-line and chin
    const eyeMidY = (leftEye[0].y + rightEye[3].y) / 2;
    const faceHeight = chin.y - eyeMidY;
    const noseDistToEye = noseTip.y - eyeMidY;

    // Normal Ratio: Nose is typically 35-40% down from eyes to chin.
    // > 45% -> Looking Down. < 25% -> Looking Up.
    const pitchRatio = noseDistToEye / faceHeight;
    // Normalize: (Ratio - 0.4) * Scale
    const pitch = (pitchRatio - 0.38) * 150; // Inverted: Positive = Down, Negative = Up

    // --- ROLL (Tilt Sideways) ---
    // Angle of the eye line
    const dx = rightEye[3].x - leftEye[0].x;
    const dy = rightEye[3].y - leftEye[0].y;
    const roll = Math.atan2(dy, dx) * (180 / Math.PI);

    return { yaw, pitch, roll };
}

/**
 * Checks if a value deviates significantly from a baseline.
 */
export function isDeviation(current: number, baseline: number, threshold: number): boolean {
    return Math.abs(current - baseline) > threshold;
}

/**
 * Smoothing function for pose data to reduce jitter.
 */
export function smoothPose(history: HeadPose[], windowSize: number = 5): HeadPose {
    if (history.length === 0) return { yaw: 0, pitch: 0, roll: 0 };

    const slice = history.slice(-windowSize);
    const sum = slice.reduce((acc, curr) => ({
        yaw: acc.yaw + curr.yaw,
        pitch: acc.pitch + curr.pitch,
        roll: acc.roll + curr.roll
    }), { yaw: 0, pitch: 0, roll: 0 });

    return {
        yaw: sum.yaw / slice.length,
        pitch: sum.pitch / slice.length,
        roll: sum.roll / slice.length
    };
}
