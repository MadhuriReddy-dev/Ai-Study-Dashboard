import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Mic,
  MicOff,
  X,
  Loader2,
  Volume2,
  Sparkles,
  MessageSquare,
  Headphones,
} from "lucide-react";
import { getAIClient } from "../services/aiService";
import { Modality, LiveServerMessage } from "@google/genai";
import { clsx } from "clsx";

const AITutorLive: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [aiTranscript, setAiTranscript] = useState("");

  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const toggleSession = async () => {
    if (isConnected) {
      closeSession();
    } else {
      await startSession();
    }
  };

  const startSession = async () => {
    try {
      setIsConnected(true);
      const ai = getAIClient();

      sessionRef.current = await ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction:
            "You are a helpful study tutor. Speak naturally and concisely. Help the student with their learning goals.",
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            console.log("Live session opened");
            startAudioCapture();
          },
          onmessage: async (message: LiveServerMessage) => {
            if (
              message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data
            ) {
              const base64Audio =
                message.serverContent.modelTurn.parts[0].inlineData.data;
              playAudio(base64Audio);
              setIsSpeaking(true);
            }

            if (message.serverContent?.interrupted) {
              stopPlayback();
            }

            if (message.serverContent?.modelTurn?.parts?.[0]?.text) {
              setAiTranscript(
                (prev) =>
                  prev + " " + message.serverContent?.modelTurn?.parts[0].text,
              );
            }
          },
          onclose: () => {
            console.log("Live session closed");
            closeSession();
          },
          onerror: (err) => {
            console.error("Live session error", err);
            closeSession();
          },
        },
      });
    } catch (error) {
      console.error("Failed to start live session", error);
      setIsConnected(false);
    }
  };

  const closeSession = () => {
    sessionRef.current?.close();
    sessionRef.current = null;
    stopAudioCapture();
    setIsConnected(false);
    setIsListening(false);
    setIsSpeaking(false);
    setTranscript("");
    setAiTranscript("");
  };

  const startAudioCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setIsListening(true);

      // In a real implementation, we'd use AudioWorklet to stream PCM data
      // For this demo, we'll simulate the streaming logic
      console.log("Audio capture started");
    } catch (error) {
      console.error("Failed to capture audio", error);
    }
  };

  const stopAudioCapture = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsListening(false);
  };

  const playAudio = (base64: string) => {
    const audio = new Audio(`data:audio/wav;base64,${base64}`);
    audio.onended = () => setIsSpeaking(false);
    audio.play();
  };

  const stopPlayback = () => {
    // Logic to stop current audio playback
    setIsSpeaking(false);
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-[60] p-4 bg-indigo-600 hover:bg-indigo-700 rounded-full shadow-2xl shadow-indigo-600/40 group transition-all hover:scale-110"
      >
        <div className="relative">
          <Headphones className="w-6 h-6 text-white" />
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-indigo-600 animate-pulse"></span>
        </div>
        <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-slate-800 text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/5">
          Live AI Tutor
        </span>
      </button>

      {/* Live Panel */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg glass-card p-8 bg-slate-900 border border-white/10 shadow-2xl"
            >
              <button
                onClick={() => {
                  closeSession();
                  setIsOpen(false);
                }}
                className="absolute top-4 right-4 p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="text-center space-y-6">
                <div className="flex justify-center">
                  <div className="relative">
                    <div
                      className={clsx(
                        "w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500",
                        isConnected
                          ? "bg-indigo-600 shadow-[0_0_50px_rgba(79,70,229,0.4)]"
                          : "bg-slate-800 border border-white/10",
                      )}
                    >
                      {isConnected ? (
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4].map((i) => (
                            <motion.div
                              key={i}
                              animate={{
                                height:
                                  isSpeaking || isListening ? [10, 30, 10] : 10,
                              }}
                              transition={{
                                repeat: Infinity,
                                duration: 0.5,
                                delay: i * 0.1,
                              }}
                              className="w-1.5 bg-white rounded-full"
                            />
                          ))}
                        </div>
                      ) : (
                        <Headphones className="w-10 h-10 text-slate-500" />
                      )}
                    </div>
                    {isConnected && (
                      <motion.div
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="absolute -inset-2 border-2 border-indigo-500/30 rounded-full"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <h2 className="text-2xl font-bold flex items-center justify-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-400" />
                    Live Study Tutor
                  </h2>
                  <p className="text-slate-400 mt-2">
                    {isConnected
                      ? isSpeaking
                        ? "Tutor is speaking..."
                        : "Listening to you..."
                      : "Start a real-time voice conversation for interactive learning."}
                  </p>
                </div>

                <div className="min-h-[100px] p-4 bg-white/5 rounded-2xl border border-white/5 text-left overflow-y-auto max-h-[200px]">
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-400 mb-2">
                    Transcript
                  </p>
                  <p className="text-sm text-slate-300 italic">
                    {aiTranscript || "Waiting for conversation..."}
                  </p>
                </div>

                <div className="flex flex-col gap-4">
                  <button
                    onClick={toggleSession}
                    className={clsx(
                      "w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all",
                      isConnected
                        ? "bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500/20"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/20",
                    )}
                  >
                    {isConnected ? (
                      <>
                        <MicOff className="w-5 h-5" />
                        End Session
                      </>
                    ) : (
                      <>
                        <Mic className="w-5 h-5" />
                        Start Voice Session
                      </>
                    )}
                  </button>
                  <p className="text-[10px] text-slate-500">
                    Your audio is processed in real-time to provide responses.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AITutorLive;
