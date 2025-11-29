import { GoogleGenAI, Type } from "@google/genai";
import { AudioParams } from "../types";
import { DEFAULT_PARAMS } from "../constants";

const getGeminiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("Gemini API Key is missing");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateAudioSettings = async (userPrompt: string): Promise<AudioParams | null> => {
  const client = getGeminiClient();
  if (!client) return null;

  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Act as a professional audio engineer. Based on the user's description, provide a JSON configuration for an audio equalizer and effects processor.
      
      User Description: "${userPrompt}"
      
      Return a strict JSON object with these fields only:
      - gain (number, 0.5 to 1.5, default 1.0)
      - playbackRate (number, 0.5 to 1.5, default 1.0)
      - lowGain (number, -15 to 15, default 0) for Bass
      - midGain (number, -15 to 15, default 0) for Mids
      - highGain (number, -15 to 15, default 0) for Treble
      - reverbMix (number, 0.0 to 0.8, default 0) for Reverb amount
      
      Focus on achieving the described "vibe" or technical correction.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            gain: { type: Type.NUMBER },
            playbackRate: { type: Type.NUMBER },
            lowGain: { type: Type.NUMBER },
            midGain: { type: Type.NUMBER },
            highGain: { type: Type.NUMBER },
            reverbMix: { type: Type.NUMBER },
          },
          required: ["gain", "playbackRate", "lowGain", "midGain", "highGain", "reverbMix"],
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      return {
        ...DEFAULT_PARAMS,
        ...data
      };
    }
    return null;

  } catch (error) {
    console.error("Gemini API Error:", error);
    return null;
  }
};
