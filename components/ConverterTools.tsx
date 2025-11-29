import React, { useState, useRef } from 'react';
import { FileVideo, FileAudio, ArrowRight, Download, Loader2, Music4 } from 'lucide-react';
import { convertBufferToMp3, loadAndDecodeFile } from '../utils/mp3Converter';

const ToolCard = ({ 
  title, 
  icon: Icon, 
  description, 
  accept, 
  buttonText,
  onFileProcess 
}: any) => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setSuccess(false);

    try {
      // 1. Decode File
      const audioBuffer = await loadAndDecodeFile(file);
      
      // 2. Encode to MP3
      const mp3Blob = await convertBufferToMp3(audioBuffer);
      
      // 3. Download
      const url = URL.createObjectURL(mp3Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name.replace(/\.[^/.]+$/, "") + ".mp3";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000); // Reset success state
    } catch (error) {
      console.error(error);
      alert("Conversion failed. Please try a different file.");
    } finally {
      setLoading(false);
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 flex flex-col items-center text-center shadow-lg hover:border-slate-600 transition-colors">
      <div className="w-12 h-12 bg-slate-700/50 rounded-full flex items-center justify-center mb-4 text-cyan-400">
        <Icon size={24} />
      </div>
      <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-400 mb-6">{description}</p>
      
      <input 
        type="file" 
        accept={accept} 
        onChange={handleFileChange} 
        className="hidden" 
        ref={fileInputRef} 
      />
      
      <button 
        onClick={() => fileInputRef.current?.click()}
        disabled={loading}
        className={`w-full py-2.5 px-4 rounded-lg font-medium flex items-center justify-center gap-2 transition-all
          ${success 
            ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
            : 'bg-slate-700 hover:bg-slate-600 text-white border border-slate-600'}
        `}
      >
        {loading ? (
          <><Loader2 size={18} className="animate-spin" /> Processing...</>
        ) : success ? (
          <><Download size={18} /> Download Started</>
        ) : (
          <><ArrowRight size={18} /> {buttonText}</>
        )}
      </button>
    </div>
  );
};

const ConverterTools: React.FC = () => {
  return (
    <div className="space-y-6">
       <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-500/10 rounded-lg">
          <Music4 size={24} className="text-indigo-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Utility Tools</h2>
          <p className="text-sm text-slate-400">Quickly convert files without loading the full editor.</p>
        </div>
       </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ToolCard 
          title="Video to MP3"
          icon={FileVideo}
          description="Extract high-quality audio from MP4, MKV, or WEBM video files."
          accept="video/*"
          buttonText="Select Video File"
        />
        
        <ToolCard 
          title="Convert to MP3"
          icon={FileAudio}
          description="Convert WAV, OGG, or AAC audio files to standard MP3 format."
          accept="audio/*"
          buttonText="Select Audio File"
        />
      </div>
    </div>
  );
};

export default ConverterTools;