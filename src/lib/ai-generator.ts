import { pipeline, env } from '@xenova/transformers';

// Skip local checks for browser environment
env.allowLocalModels = false;
env.useBrowserCache = true;

/**
 * Interface for generated question
 */
export interface GeneratedQuestion {
    questionText: string;
    options: string[];
    correctIndex: number;
}

/**
 * Service to handle Client-Side AI Generation using Transformers.js
 * We use a Quantized Text-Generation model (LaMini-Flan-T5 or similar)
 */
export class QuestionGenerator {
    static instance: QuestionGenerator;
    private generator: any = null;
    private isLoading = false;

    private constructor() { }

    static getInstance() {
        if (!QuestionGenerator.instance) {
            QuestionGenerator.instance = new QuestionGenerator();
        }
        return QuestionGenerator.instance;
    }

    async init() {
        if (this.generator) return;
        this.isLoading = true;

        // Load a lightweight Seq2Seq model optimized for instruction following
        // LaMini-Flan-T5-783M is excellent but ~700MB. 
        // LaMini-Flan-T5-248M is ~250MB (better for web)

        try {
            console.log("Loading AI Model (LaMini-Flan-T5-783M)...");
            // Upgraded to 783M parameter model for superior reasoning
            this.generator = await pipeline('text2text-generation', 'Xenova/LaMini-Flan-T5-783M');
            console.log("AI Model Loaded.");
        } catch (error) {
            console.error("Failed to load AI model", error);
            throw error;
        } finally {
            this.isLoading = false;
        }
    }

    async generateQuestions(topic: string, count: number = 3): Promise<GeneratedQuestion[]> {
        if (!this.generator) await this.init();

        const questions: GeneratedQuestion[] = [];
        for (let i = 0; i < count; i++) {
            const prompts = [
                `Generate a difficult multiple choice question about ${topic} with 4 options and the correct answer. Format: Question? A) .. B) .. C) .. D) .. Answer:`,
                `Create a quiz question about ${topic} including 4 options and indicate the correct one.`,
                `Write a multiple choice question for an exam about ${topic}. Include options and solution.`
            ];
            const prompt = prompts[i % prompts.length];
            try {
                const result = await this.generator(prompt, {
                    max_new_tokens: 150,
                    temperature: 0.7,
                    repetition_penalty: 1.2
                });
                const parsed = this.parseGeneratedText(result[0].generated_text);
                if (parsed) questions.push(parsed);
            } catch (e) { console.error("Generation error", e); }
        }
        return questions;
    }

    private parseGeneratedText(text: string): GeneratedQuestion | null {
        const qMatch = text.match(/^(.*?)(?:\?|:)/);
        if (!qMatch) return null;
        const questionText = text.split(/[?:\n]/)[0] + "?";
        const options: string[] = [];
        let correctIndex = 0;
        const parts = text.split(/(?:A\)|B\)|C\)|D\)|1\.|2\.|3\.|4\.)/);
        if (parts.length >= 5) {
            for (let k = 1; k <= 4; k++) options.push(parts[k].trim().replace(/[,.]$/, ''));
        } else return null;

        const lowerText = text.toLowerCase();
        if (lowerText.includes("answer: a") || lowerText.includes("correct: a")) correctIndex = 0;
        else if (lowerText.includes("answer: b") || lowerText.includes("correct: b")) correctIndex = 1;
        else if (lowerText.includes("answer: c") || lowerText.includes("correct: c")) correctIndex = 2;
        else if (lowerText.includes("answer: d") || lowerText.includes("correct: d")) correctIndex = 3;
        else {
            const ansPart = text.split(/Answer:|Correct:/i)[1];
            if (ansPart) {
                options.forEach((opt, idx) => { if (ansPart.includes(opt)) correctIndex = idx; });
            }
        }
        return { questionText, options, correctIndex };
    }
}

/**
 * Service for Client-Side Speech Recognition (Whisper)
 */
export class AudioTranscriber {
    static instance: AudioTranscriber;
    private transcriber: any = null;
    private isLoading = false;

    private constructor() { }

    static getInstance() {
        if (!AudioTranscriber.instance) {
            AudioTranscriber.instance = new AudioTranscriber();
        }
        return AudioTranscriber.instance;
    }

    async init() {
        if (this.transcriber) return;
        this.isLoading = true;
        try {
            console.log("Loading Whisper Model (Xenova/whisper-tiny)...");
            this.transcriber = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny');
            console.log("Whisper Model Loaded.");
        } catch (error) {
            console.error("Failed to load Whisper", error);
            throw error;
        } finally {
            this.isLoading = false;
        }
    }

    async transcribe(audio: Float32Array | Blob): Promise<string> {
        if (!this.transcriber) await this.init();
        try {
            // Transformers.js handles Float32Array (must be 16k usually) or Blob URLs
            const result = await this.transcriber(audio);
            return result.text; // Return transcription
        } catch (e) {
            console.error("Transcription failed", e);
            return "";
        }
    }
}
