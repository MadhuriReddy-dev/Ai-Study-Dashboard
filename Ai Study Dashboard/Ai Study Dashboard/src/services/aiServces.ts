import {
  GoogleGenAI,
  Type,
  ThinkingLevel,
  Modality,
  VideoGenerationReferenceType,
} from "@google/genai";

// Note: API_KEY is handled by the platform and injected into process.env.API_KEY
// For Veo and Gemini 3 Pro/Flash Image, we use the platform's key selection dialog.

export const getAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    throw new Error(
      "Gemini API Key not found. Please configure it in Settings.",
    );
  }
  return new GoogleGenAI({ apiKey });
};

export const generateStudyPlan = async (subject: string, goals: string) => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Create a detailed study plan for ${subject}. Goals: ${goals}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
    },
  });
  return response.text;
};

export const chatWithGemini = async (message: string, history: any[] = []) => {
  const ai = getAIClient();
  const chat = ai.chats.create({
    model: "gemini-3.1-pro-preview",
    config: {
      systemInstruction:
        "You are an expert study tutor. Help the student with their queries using accurate information.",
      tools: [{ googleSearch: {} }],
    },
  });

  // Note: sendMessage doesn't support history directly in this SDK version's simple call,
  // but we can manage it if needed. For now, simple message.
  const response = await chat.sendMessage({ message });
  return {
    text: response.text,
    sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks,
  };
};

export const analyzeStudyMaterial = async (
  base64Data: string,
  mimeType: string,
  prompt: string,
) => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: {
      parts: [{ inlineData: { data: base64Data, mimeType } }, { text: prompt }],
    },
  });
  return response.text;
};

export const generateTTS = async (text: string) => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: "Kore" },
        },
      },
    },
  });

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  return base64Audio;
};

export const generateStudyVideo = async (
  prompt: string,
  aspectRatio: "16:9" | "9:16" = "16:9",
  imageBase64?: string,
) => {
  const ai = getAIClient();

  const config: any = {
    numberOfVideos: 1,
    resolution: "720p",
    aspectRatio,
  };

  let operation;
  if (imageBase64) {
    operation = await ai.models.generateVideos({
      model: "veo-3.1-fast-generate-preview",
      prompt,
      image: {
        imageBytes: imageBase64,
        mimeType: "image/png",
      },
      config,
    });
  } else {
    operation = await ai.models.generateVideos({
      model: "veo-3.1-fast-generate-preview",
      prompt,
      config,
    });
  }

  return operation;
};

export const pollVideoOperation = async (operation: any) => {
  const ai = getAIClient();
  let currentOp = operation;
  while (!currentOp.done) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    currentOp = await ai.operations.getVideosOperation({
      operation: currentOp,
    });
  }
  return currentOp;
};

export const summarizeNote = async (content: string) => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: `Summarize the following study note concisely: ${content}`,
  });
  return response.text;
};

export const transcribeAudio = async (base64Data: string) => {
  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType: "audio/wav" } },
        { text: "Transcribe this audio exactly." },
      ],
    },
  });
  return response.text;
};

export const fetchVideoContent = async (downloadLink: string) => {
  const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
  const response = await fetch(downloadLink, {
    method: "GET",
    headers: {
      "x-goog-api-key": apiKey!,
    },
  });
  return response.blob();
};
