import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Upload, Play, Pause, Download, Wand2, Music, AlertCircle, Loader2 } from 'lucide-react';
import { useAudioEngine } from './hooks/useAudioEngine';
import Visualizer from './components/Visualizer';
import ControlPanel from './components/ControlPanel';
import ConverterTools from './components/ConverterTools';
import { AudioParams, AppState } from './types';
import { DEFAULT_PARAMS, GENRE_PRESETS } from './constants';
import { generateAudioSettings } from './services/geminiService';

const App: React.FC = () => {
  const [params, setParams] = useState<AudioParams>(DEFAULT_PARAMS);
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [fileName, setFileName] = useState<string>("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const engine = useAudioEngine();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timelineRef = useRef<number>();

  // Sync params with engine
  useEffect(() => {
    engine.updateParams(params);
  }, [params, engine]);

  // Timeline loop
  useEffect(() => {
    const updateTime = () => {
      if (isPlaying) {
        setCurrentTime(engine.getCurrentTime());
        timelineRef.current = requestAnimationFrame(updateTime);
      }
    };
    if (isPlaying) {
      updateTime();
    } else {
      if (timelineRef.current) cancelAnimationFrame(timelineRef.current);
    }
    return () => {
      if (timelineRef.current) cancelAnimationFrame(timelineRef.current);
    };
  }, [isPlaying, engine]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setAppState(AppState.LOADING);
      setFileName(file.name);
      setErrorMsg(null);
      
      const arrayBuffer = await file.arrayBuffer();
      await engine.loadBuffer(arrayBuffer);
      
      setDuration(engine.getDuration());
      setAppState(AppState.READY);
      setIsPlaying(false);
      setCurrentTime(0);
    } catch (err) {
      console.error(err);
      setAppState(AppState.ERROR);
      setErrorMsg("Failed to decode audio file. Please try a valid MP3/WAV.");
    }
  };

  const togglePlay = () => {
    if (appState !== AppState.READY && appState !== AppState.PLAYING) return;

    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
    } else {
      engine.play();
      setIsPlaying(true);
      setAppState(AppState.PLAYING);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    engine.seek(time);
  };

  const handleExport = async () => {
    if (appState === AppState.EXPORTING) return;
    
    // Pause playback during export to save resources
    const wasPlaying = isPlaying;
    if (wasPlaying) {
        engine.pause();
        setIsPlaying(false);
    }

    setAppState(AppState.EXPORTING);
    try {
      const blob = await engine.exportAudio(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `processed_${fileName || 'audio'}.wav`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg("Export failed. Try a shorter file or different parameters.");
    } finally {
      setAppState(AppState.READY);
    }
  };

  const handleAIPrompt = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setErrorMsg(null);
    try {
      const newParams = await generateAudioSettings(aiPrompt);
      if (newParams) {
        setParams(newParams);
      } else {
        setErrorMsg("AI could not generate settings. Check API Key or try a different prompt.");
      }
    } catch (err) {
      setErrorMsg("AI Service Error.");
    } finally {
      setAiLoading(false);
    }
  };

  const applyPreset = (presetName: string) => {
    setParams(GENRE_PRESETS[presetName]);
  };

  // Format time helper
  const fmtTime = (s: number) => {
    const min = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-50 pb-20">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Music size={18} className="text-white" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              SonicForge AI
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <input 
              type="file" 
              accept="audio/*" 
              onChange={handleFileUpload} 
              className="hidden" 
              ref={fileInputRef} 
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-medium transition-colors border border-slate-700"
            >
              <Upload size={16} />
              <span className="hidden sm:inline">Upload Audio</span>
            </button>
            <button 
              onClick={handleExport}
              disabled={appState === AppState.IDLE || appState === AppState.LOADING || appState === AppState.EXPORTING}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-lg
                ${appState === AppState.EXPORTING 
                  ? 'bg-yellow-500/20 text-yellow-500 cursor-not-allowed' 
                  : (appState === AppState.IDLE ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-white shadow-cyan-500/20')}
              `}
            >
              {appState === AppState.EXPORTING ? (
                <><Loader2 size={16} className="animate-spin" /> Processing...</>
              ) : (
                <><Download size={16} /> Export WAV</>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-12">
        
        {/* Editor Section */}
        <div className="space-y-8">
          {/* Error Banner */}
          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-lg flex items-center gap-3">
              <AlertCircle size={20} />
              {errorMsg}
            </div>
          )}

          {/* Visualizer & Transport */}
          <section className="space-y-4">
            <Visualizer analyser={engine.getAnalyser()} isPlaying={isPlaying} />
            
            {/* Transport Controls */}
            <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col sm:flex-row items-center gap-4">
               <button 
                 onClick={togglePlay}
                 disabled={appState === AppState.IDLE || appState === AppState.LOADING}
                 className="w-12 h-12 flex items-center justify-center rounded-full bg-white text-slate-900 hover:scale-105 transition-transform disabled:opacity-50 disabled:scale-100"
               >
                 {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
               </button>
               
               <div className="flex-1 w-full flex items-center gap-3">
                 <span className="text-xs font-mono text-slate-400 w-10 text-right">{fmtTime(currentTime)}</span>
                 <input 
                   type="range" 
                   min={0} 
                   max={duration || 100} 
                   value={currentTime} 
                   onChange={handleSeek}
                   disabled={appState === AppState.IDLE}
                   className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-none"
                 />
                 <span className="text-xs font-mono text-slate-400 w-10">{fmtTime(duration)}</span>
               </div>

               <div className="text-sm font-medium text-slate-300 px-2 min-w-[150px] text-center truncate">
                 {fileName || "No file selected"}
               </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Controls */}
            <div className="lg:col-span-2">
              <ControlPanel 
                params={params} 
                onChange={setParams} 
                onReset={() => setParams(DEFAULT_PARAMS)} 
              />
            </div>

            {/* Sidebar: AI & Presets */}
            <div className="space-y-6">
              
              {/* AI Assistant */}
              <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl shadow-xl">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                  <Wand2 size={18} className="text-purple-400" />
                  AI Mastering Agent
                </h3>
                <p className="text-xs text-slate-400 mb-4">
                  Describe the sound you want (e.g., "Warm vintage radio voice" or "Punchy club bass").
                </p>
                <div className="flex gap-2 mb-2">
                  <input 
                    type="text" 
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Describe your goal..."
                    className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 transition-colors"
                    onKeyDown={(e) => e.key === 'Enter' && handleAIPrompt()}
                  />
                  <button 
                    onClick={handleAIPrompt}
                    disabled={aiLoading}
                    className="bg-purple-600 hover:bg-purple-500 text-white p-2 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {aiLoading ? <Loader2 size={18} className="animate-spin" /> : <Wand2 size={18} />}
                  </button>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl shadow-xl">
                <h3 className="text-lg font-semibold text-white mb-4">Quick Presets</h3>
                <div className="grid grid-cols-2 gap-2">
                  {Object.keys(GENRE_PRESETS).map(key => (
                    <button
                      key={key}
                      onClick={() => applyPreset(key)}
                      className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 rounded-lg transition-colors text-left truncate"
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
        
        {/* Divider */}
        <div className="border-t border-slate-800"></div>

        {/* New Tools Section */}
        <ConverterTools />

      </main>
    </div>
  );
};

export default App;