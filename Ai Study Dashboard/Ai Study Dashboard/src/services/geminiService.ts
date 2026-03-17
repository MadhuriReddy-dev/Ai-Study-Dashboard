import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getStudySuggestions(tasks: any[], sessions: any[]) {
  const model = ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `As a study productivity AI, analyze these tasks and sessions:
    Tasks: ${JSON.stringify(tasks)}
    Sessions: ${JSON.stringify(sessions)}
    
    Provide 3 concise, actionable study tips to improve focus and productivity.`,
    config: {
      systemInstruction:
        "You are a helpful study productivity assistant. Keep suggestions brief and encouraging.",
    },
  });

  const response = await model;
  return response.text;
}
