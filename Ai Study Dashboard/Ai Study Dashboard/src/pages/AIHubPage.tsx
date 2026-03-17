import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Image as ImageIcon,
  Video,
  Mic,
  FileText,
  Upload,
  Play,
  Download,
  Loader2,
  ChevronRight,
  Volume2,
  Brain,
} from "lucide-react";
import {
  analyzeStudyMaterial,
  generateStudyVideo,
  pollVideoOperation,
  fetchVideoContent,
  generateTTS,
} from "../services/aiService";
import { clsx } from "clsx";

const AIHubPage: React.FC = () => {
  const [activeTool, setActiveTool] = useState<
    "image" | "video" | "tts" | "analyze"
  >("analyze");
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tools = [
    {
      id: "analyze",
      name: "Smart Analysis",
      icon: Brain,
      desc: "Analyze study materials, notes, or diagrams.",
    },
    {
      id: "image",
      name: "Image Insights",
      icon: ImageIcon,
      desc: "Extract key information from images.",
    },
    {
      id: "video",
      name: "Veo Video Gen",
      icon: Video,
      desc: "Generate study visualizations from prompts.",
    },
    {
      id: "tts",
      name: "Audio Study",
      icon: Volume2,
      desc: "Convert text to high-quality speech.",
    },
  ];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = (reader.result as string).split(",")[1];
      try {
        setIsProcessing(true);
        const analysis = await analyzeStudyMaterial(
          base64,
          file.type,
          "Explain this study material in detail and summarize key points.",
        );
        setResult(analysis);
      } catch (error) {
        console.error(error);
      } finally {
        setIsProcessing(false);
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVideoGen = async (prompt: string) => {
    try {
      setIsProcessing(true);
      const op = await generateStudyVideo(prompt);
      const finishedOp = await pollVideoOperation(op);
      const downloadLink =
        finishedOp.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const blob = await fetchVideoContent(downloadLink);
        setVideoUrl(URL.createObjectURL(blob));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTTS = async (text: string) => {
    try {
      setIsProcessing(true);
      const base64 = await generateTTS(text);
      if (base64) {
        setAudioUrl(`data:audio/mpeg;base64,${base64}`);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-full flex flex-col space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Sparkles className="text-indigo-500" />
            AI Hub
          </h1>
          <p className="text-slate-400 mt-1">
            Advanced AI tools to supercharge your learning.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Tools */}
        <div className="lg:col-span-1 space-y-3">
          {tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => {
                setActiveTool(tool.id as any);
                setResult(null);
                setVideoUrl(null);
                setAudioUrl(null);
              }}
              className={clsx(
                "w-full p-4 rounded-2xl border transition-all text-left flex items-start gap-4",
                activeTool === tool.id
                  ? "bg-indigo-600/10 border-indigo-600/50 text-white shadow-lg shadow-indigo-600/10"
                  : "bg-slate-800/50 border-white/5 text-slate-400 hover:bg-white/5 hover:border-white/10",
              )}
            >
              <div
                className={clsx(
                  "p-2 rounded-xl",
                  activeTool === tool.id
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-700 text-slate-400",
                )}
              >
                <tool.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-sm">{tool.name}</p>
                <p className="text-xs opacity-60 mt-0.5">{tool.desc}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Tool Content */}
        <div className="lg:col-span-3">
          <motion.div
            key={activeTool}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-card p-8 min-h-[500px] flex flex-col"
          >
            {activeTool === "analyze" && (
              <div className="space-y-6">
                <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-3xl bg-white/5">
                  <Upload className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-2">
                    Upload Study Material
                  </h3>
                  <p className="text-slate-400 mb-6">
                    PDFs, Images, or Text files are supported.
                  </p>
                  <input
                    type="file"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept="image/*,application/pdf"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading || isProcessing}
                    className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold transition-all flex items-center gap-2 mx-auto disabled:opacity-50"
                  >
                    {uploading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Upload className="w-5 h-5" />
                    )}
                    Select File
                  </button>
                </div>

                {result && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 bg-white/5 rounded-2xl border border-white/10"
                  >
                    <h4 className="font-bold mb-4 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-indigo-400" />
                      Analysis Result
                    </h4>
                    <div className="prose prose-invert max-w-none text-slate-300 whitespace-pre-wrap">
                      {result}
                    </div>
                  </motion.div>
                )}
              </div>
            )}

            {activeTool === "video" && (
              <div className="space-y-6">
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                  <h3 className="text-xl font-bold mb-4">
                    Generate Study Visualization
                  </h3>
                  <textarea
                    className="w-full bg-slate-900/50 border border-white/10 rounded-xl p-4 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Describe the visualization you want to generate (e.g., A 3D model of a DNA double helix rotating slowly)..."
                    rows={4}
                    id="video-prompt"
                  />
                  <button
                    onClick={() => {
                      const prompt = (
                        document.getElementById(
                          "video-prompt",
                        ) as HTMLTextAreaElement
                      ).value;
                      if (prompt) handleVideoGen(prompt);
                    }}
                    disabled={isProcessing}
                    className="mt-4 px-8 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Play className="w-5 h-5" />
                    )}
                    Generate Video
                  </button>
                </div>

                {videoUrl && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="rounded-2xl overflow-hidden border border-white/10 bg-black aspect-video"
                  >
                    <video src={videoUrl} controls className="w-full h-full" />
                  </motion.div>
                )}
              </div>
            )}

            {activeTool === "tts" && (
              <div className="space-y-6">
                <div className="bg-white/5 p-6 rounded-2xl border border-white/10">
                  <h3 className="text-xl font-bold mb-4">
                    Text to Study Speech
                  </h3>
                  <textarea
                    className="w-full bg-slate-900/50 border border-white/10 rounded-xl p-4 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Paste the text you want to convert to speech..."
                    rows={6}
                    id="tts-text"
                  />
                  <button
                    onClick={() => {
                      const text = (
                        document.getElementById(
                          "tts-text",
                        ) as HTMLTextAreaElement
                      ).value;
                      if (text) handleTTS(text);
                    }}
                    disabled={isProcessing}
                    className="mt-4 px-8 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                    Generate Audio
                  </button>
                </div>

                {audioUrl && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-indigo-600/10 rounded-xl border border-indigo-600/20 flex items-center gap-4"
                  >
                    <div className="p-3 bg-indigo-600 rounded-full">
                      <Volume2 className="w-6 h-6" />
                    </div>
                    <audio src={audioUrl} controls className="flex-1" />
                  </motion.div>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default AIHubPage;
