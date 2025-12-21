import React, { useState } from 'react';
import { AudioParams } from '../types';
import { RefreshCw, Zap, X } from 'lucide-react';

interface ControlPanelProps {
  params: AudioParams;
  onChange: (p: AudioParams) => void;
  onReset: () => void;
  isProcessing?: boolean;
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  unit?: string;
}

const Slider: React.FC<SliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
  unit = '',
}) => (
  <div className="mb-4">
    <div className="flex justify-between mb-1">
      <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
        {label}
      </span>
      <span className="text-xs font-mono text-cyan-400">
        {value}
        {unit}
      </span>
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

const ControlPanel: React.FC<ControlPanelProps> = ({
  params,
  onChange,
  onReset,
}) => {
  const [showCoffee, setShowCoffee] = useState(false);

  const update = (key: keyof AudioParams, val: number) => {
    onChange({ ...params, [key]: val });
  };

  return (
    <>
      {/* ===== CONTROL PANEL ===== */}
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
          {/* EQ */}
          <div>
            <div className="text-sm text-slate-300 font-semibold mb-4 border-b border-slate-700 pb-2">
              Equalizer
            </div>
            <Slider
              label="Low (Bass)"
              value={params.lowGain}
              min={-15}
              max={15}
              step={1}
              unit="dB"
              onChange={(v) => update('lowGain', v)}
            />
            <Slider
              label="Mid"
              value={params.midGain}
              min={-15}
              max={15}
              step={1}
              unit="dB"
              onChange={(v) => update('midGain', v)}
            />
            <Slider
              label="High (Treble)"
              value={params.highGain}
              min={-15}
              max={15}
              step={1}
              unit="dB"
              onChange={(v) => update('highGain', v)}
            />
          </div>

          {/* Dynamics */}
          <div>
            <div className="text-sm text-slate-300 font-semibold mb-4 border-b border-slate-700 pb-2">
              Dynamics & Space
            </div>
            <Slider
              label="Volume Gain"
              value={params.gain}
              min={0}
              max={2}
              step={0.1}
              onChange={(v) => update('gain', v)}
            />
            <Slider
              label="Reverb Mix"
              value={params.reverbMix}
              min={0}
              max={0.8}
              step={0.01}
              onChange={(v) => update('reverbMix', v)}
            />
          </div>

          {/* Time */}
          <div>
            <div className="text-sm text-slate-300 font-semibold mb-4 border-b border-slate-700 pb-2">
              Time
            </div>
            <Slider
              label="Playback Speed"
              value={params.playbackRate}
              min={0.5}
              max={2}
              step={0.05}
              unit="x"
              onChange={(v) => update('playbackRate', v)}
            />
            <div className="text-xs text-slate-500 mt-4 leading-relaxed">
              Note: Adjusting speed will alter pitch & duration.
            </div>
          </div>
        </div>
      </div>

      {/* ===== COFFEE BUTTON ===== */}
      <div className="text-center my-10">
        <button
          onClick={() => setShowCoffee(true)}
          className="bg-gradient-to-r from-purple-600 to-indigo-500 text-white rounded-full px-9 py-3 text-lg font-medium shadow-lg hover:opacity-90 transition"
        >
          ☕ Mời mình ly cafe
        </button>
      </div>

      {/* ===== COFFEE POPUP ===== */}
      {showCoffee && (
        <div className="fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-8 max-w-[320px] w-[90vw] shadow-2xl text-center relative">
            <button
              onClick={() => setShowCoffee(false)}
              className="absolute top-3 right-3 text-gray-400 hover:text-black"
            >
              <X size={20} />
            </button>

            <h2 className="text-xl font-semibold mb-3">
              ☕ Mời mình ly cafe
            </h2>

            <img
              src="https://img.vietqr.io/image/970415-102872417164-qr_only.png?&addInfo=Moi%20Ngoc%20Cafe%20nha"
              alt="QR VietQR"
              className="w-[180px] mx-auto rounded-xl mb-3"
            />

            <div className="text-sm text-gray-700 mb-2">
              Ngân hàng VietinBank
              <br />
              <b>102872417164</b>
              <br />
              Tên: <b>VU TRI NGOC</b>
            </div>

            <div className="text-xs text-gray-500">
              Nội dung: <b>Moi Ngoc Cafe nha</b>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ControlPanel;
