import React from 'react';
import { AudioParams } from '../types';
import { RefreshCw, Zap } from 'lucide-react';

interface ControlPanelProps {
  params: AudioParams;
  onChange: (p: AudioParams) => void;
  onReset: () => void;
  isProcessing?: boolean;
}

const Slider = ({ label, value, min, max, step, onChange, unit = '' }: any) => (
  <div className="mb-4">
    <div className="flex justify-between mb-1">
      <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</span>
      <span className="text-xs font-mono text-cyan-400">{value}{unit}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
    />
  </div>
);

const ControlPanel: React.FC<ControlPanelProps> = ({ params, onChange, onReset, isProcessing }) => {
  const update = (key: keyof AudioParams, val: number) => {
    onChange({ ...params, [key]: val });
  };

  return (
    <div className="bg-slate-800 border border-slate-700 p-6 rounded-xl shadow-xl">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Zap size={18} className="text-yellow-400" />
          Mastering Chain
        </h3>
        <button 
          onClick={onReset}
          className="p-2 hover:bg-slate-700 rounded-full transition-colors text-slate-400 hover:text-white"
          title="Reset to default"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {/* EQ Section */}
        <div className="space-y-2">
          <div className="text-sm text-slate-300 font-semibold mb-4 border-b border-slate-700 pb-2">Equalizer</div>
          <Slider 
            label="Low (Bass)" 
            value={params.lowGain} 
            min={-15} max={15} step={1} 
            unit="dB"
            onChange={(v: number) => update('lowGain', v)} 
          />
          <Slider 
            label="Mid" 
            value={params.midGain} 
            min={-15} max={15} step={1} 
            unit="dB"
            onChange={(v: number) => update('midGain', v)} 
          />
          <Slider 
            label="High (Treble)" 
            value={params.highGain} 
            min={-15} max={15} step={1} 
            unit="dB"
            onChange={(v: number) => update('highGain', v)} 
          />
        </div>

        {/* Dynamics & Space */}
        <div className="space-y-2">
           <div className="text-sm text-slate-300 font-semibold mb-4 border-b border-slate-700 pb-2">Dynamics & Space</div>
           <Slider 
            label="Volume Gain" 
            value={params.gain} 
            min={0} max={2} step={0.1} 
            onChange={(v: number) => update('gain', v)} 
          />
          <Slider 
            label="Reverb Mix" 
            value={params.reverbMix} 
            min={0} max={0.8} step={0.01} 
            onChange={(v: number) => update('reverbMix', v)} 
          />
        </div>

        {/* Time */}
        <div className="space-y-2">
          <div className="text-sm text-slate-300 font-semibold mb-4 border-b border-slate-700 pb-2">Time</div>
          <Slider 
            label="Playback Speed" 
            value={params.playbackRate} 
            min={0.5} max={2.0} step={0.05} 
            unit="x"
            onChange={(v: number) => update('playbackRate', v)} 
          />
          <div className="text-xs text-slate-500 mt-4 leading-relaxed">
            Note: Adjusting speed will alter the pitch and total duration of the exported file.
          </div>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;
