import { AudioParams } from './types';

export const DEFAULT_PARAMS: AudioParams = {
  gain: 1.0,
  playbackRate: 1.0,
  lowGain: 0,
  midGain: 0,
  highGain: 0,
  reverbMix: 0,
};

export const SAMPLE_RATE = 44100;

export const GENRE_PRESETS: Record<string, AudioParams> = {
  "Podcast / Voice": {
    gain: 1.2,
    playbackRate: 1.0,
    lowGain: -2,
    midGain: 3,
    highGain: 2,
    reverbMix: 0.05
  },
  "Bass Boost": {
    gain: 1.0,
    playbackRate: 1.0,
    lowGain: 8,
    midGain: -2,
    highGain: 1,
    reverbMix: 0
  },
  "Nightcore": {
    gain: 1.0,
    playbackRate: 1.25,
    lowGain: 0,
    midGain: 2,
    highGain: 4,
    reverbMix: 0.1
  },
  "Lo-Fi / Slowed": {
    gain: 1.0,
    playbackRate: 0.85,
    lowGain: 4,
    midGain: 0,
    highGain: -5,
    reverbMix: 0.3
  }
};
