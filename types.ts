export interface AudioParams {
  gain: number;        // 0.0 to 2.0 (Master Volume)
  playbackRate: number;// 0.5 to 2.0 (Speed)
  lowGain: number;     // -15 to 15 (Bass)
  midGain: number;     // -15 to 15 (Mids)
  highGain: number;    // -15 to 15 (Treble)
  reverbMix: number;   // 0.0 to 1.0 (Dry/Wet)
}

export enum AppState {
  IDLE,
  LOADING,
  READY,
  PLAYING,
  EXPORTING,
  ERROR
}

export interface AIPreset {
  name: string;
  description: string;
  params: AudioParams;
}

export interface AudioEngineRef {
  loadBuffer: (buffer: ArrayBuffer) => Promise<void>;
  play: () => void;
  pause: () => void;
  stop: () => void;
  seek: (time: number) => void;
  updateParams: (params: AudioParams) => void;
  exportAudio: (params: AudioParams) => Promise<Blob>;
  getAnalyser: () => AnalyserNode | null;
  getCurrentTime: () => number;
  getDuration: () => number;
}
