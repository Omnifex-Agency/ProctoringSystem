// Scoring Weights
export const RISK_WEIGHTS = {
    MULTIPLE_FACES: 30,
    FACE_MISSING: 20,
    TAB_SWITCH: 15,
    LOOKING_AWAY: 10,
    LOOKING_DOWN: 10,
    SPEAKING: 10,
    IMPROPER_LIGHTING: 5,
    PHONE_DETECTED: 50
};

// Thresholds (Simulated Persistence)
// We check if the last N frames contain M violations
export interface RiskState {
    score: number;
    band: 'GREEN' | 'AMBER' | 'RED';
    activeViolations: string[];
}

export class RiskEngine {
    private history: { timestamp: number; violations: string[] }[] = [];
    private currentScore: number = 0;

    // Decay factor: How much score drops per second of good behavior
    private readonly DECAY_RATE = 0.5;
    private lastUpdate = Date.now();

    /**
     * Updates the risk score based on current frame violations.
     * @param violations List of violations detected in THIS frame
     */
    update(violations: string[]): RiskState {
        const now = Date.now();
        const dt = (now - this.lastUpdate) / 1000; // seconds
        this.lastUpdate = now;

        // 1. Add instant impact of current violations
        let impact = 0;
        violations.forEach(v => {
            // We apply a fractional weight per frame (assuming 1FPS approx or handled by caller)
            // Ideally, this should be "If sustained". 
            // Simplified: We assume this is called once per second approx.
            const weight = (RISK_WEIGHTS as any)[v] || 5;
            impact += weight;
        });

        // 2. Apply Decay (Healing) if no violations
        if (violations.length === 0) {
            this.currentScore = Math.max(0, this.currentScore - (this.DECAY_RATE * dt));
        } else {
            // Add new risk, cap at 100
            this.currentScore = Math.min(100, this.currentScore + impact);
        }

        // 3. Determine Band
        let band: 'GREEN' | 'AMBER' | 'RED' = 'GREEN';
        if (this.currentScore >= 50) band = 'RED';
        else if (this.currentScore >= 20) band = 'AMBER';

        return {
            score: Math.round(this.currentScore),
            band,
            activeViolations: violations
        };
    }

    reset() {
        this.currentScore = 0;
        this.history = [];
    }
}
