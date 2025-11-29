import { useRef, useCallback, useEffect, useState } from 'react';
import { AudioParams, AudioEngineRef } from '../types';

// Helper to create a simple impulse response for reverb
const createImpulseResponse = (ctx: BaseAudioContext, duration: number, decay: number) => {
  const rate = ctx.sampleRate;
  const length = rate * duration;
  const impulse = ctx.createBuffer(2, length, rate);
  const left = impulse.getChannelData(0);
  const right = impulse.getChannelData(1);

  for (let i = 0; i < length; i++) {
    const n = i; 
    // Simple noise * decay exponential
    left[i] = (Math.random() * 2 - 1) * Math.pow(1 - n / length, decay);
    right[i] = (Math.random() * 2 - 1) * Math.pow(1 - n / length, decay);
  }
  return impulse;
};

// Setup the node graph for a given context
const createNodeGraph = (ctx: BaseAudioContext, params: AudioParams) => {
  const source = ctx.createBufferSource();
  const lowEQ = ctx.createBiquadFilter();
  const midEQ = ctx.createBiquadFilter();
  const highEQ = ctx.createBiquadFilter();
  const reverbConvolver = ctx.createConvolver();
  const dryGain = ctx.createGain();
  const wetGain = ctx.createGain();
  const masterGain = ctx.createGain();
  const analyser = (ctx instanceof AudioContext) ? ctx.createAnalyser() : null;

  // Configure Filters
  lowEQ.type = 'lowshelf';
  lowEQ.frequency.value = 320;
  midEQ.type = 'peaking';
  midEQ.frequency.value = 1000;
  highEQ.type = 'highshelf';
  highEQ.frequency.value = 3200;

  // Connect Graph
  // Source -> Low -> Mid -> High -> Split(Dry, Wet)
  source.connect(lowEQ);
  lowEQ.connect(midEQ);
  midEQ.connect(highEQ);

  // Dry Path
  highEQ.connect(dryGain);
  
  // Wet Path (Reverb)
  reverbConvolver.buffer = createImpulseResponse(ctx, 2.0, 2.0); // 2 second tail
  highEQ.connect(reverbConvolver);
  reverbConvolver.connect(wetGain);

  // Rejoin
  dryGain.connect(masterGain);
  wetGain.connect(masterGain);

  if (analyser) {
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);
  } else {
    masterGain.connect(ctx.destination);
  }

  // Apply initial params
  const applyParams = (p: AudioParams) => {
    lowEQ.gain.value = p.lowGain;
    midEQ.gain.value = p.midGain;
    highEQ.gain.value = p.highGain;
    
    source.playbackRate.value = p.playbackRate;
    masterGain.gain.value = p.gain;

    // Linear crossfade for reverb
    dryGain.gain.value = 1 - p.reverbMix;
    wetGain.gain.value = p.reverbMix;
  };

  applyParams(params);

  return { source, lowEQ, midEQ, highEQ, reverbConvolver, dryGain, wetGain, masterGain, analyser, applyParams };
};

export const useAudioEngine = (): AudioEngineRef => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const activeNodesRef = useRef<ReturnType<typeof createNodeGraph> | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);
  const currentParamsRef = useRef<AudioParams | null>(null);

  // Initialize Context
  useEffect(() => {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    audioContextRef.current = new Ctx();
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  const stop = useCallback(() => {
    if (activeNodesRef.current) {
      try {
        activeNodesRef.current.source.stop();
        activeNodesRef.current.source.disconnect();
      } catch (e) {
        // Ignore if already stopped
      }
      activeNodesRef.current = null;
    }
    isPlayingRef.current = false;
    pauseTimeRef.current = 0;
  }, []);

  const play = useCallback(() => {
    if (!audioContextRef.current || !audioBufferRef.current || !currentParamsRef.current) return;
    if (isPlayingRef.current) return; // Already playing

    // If context is suspended (browser policy), resume it
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    // Create new graph instance
    const nodes = createNodeGraph(audioContextRef.current, currentParamsRef.current);
    nodes.source.buffer = audioBufferRef.current;
    
    // Handle pause offset
    const offset = pauseTimeRef.current % audioBufferRef.current.duration;
    
    nodes.source.start(0, offset);
    startTimeRef.current = audioContextRef.current.currentTime - offset;
    
    nodes.source.onended = () => {
       // Optional: Loop logic or UI update triggers could go here
    };

    activeNodesRef.current = nodes;
    isPlayingRef.current = true;
  }, []);

  const pause = useCallback(() => {
    if (!isPlayingRef.current || !audioContextRef.current) return;
    
    const elapsed = audioContextRef.current.currentTime - startTimeRef.current;
    pauseTimeRef.current = elapsed;
    
    if (activeNodesRef.current) {
      activeNodesRef.current.source.stop();
      activeNodesRef.current.source.disconnect();
      activeNodesRef.current = null;
    }
    isPlayingRef.current = false;
  }, []);

  const seek = useCallback((time: number) => {
    const wasPlaying = isPlayingRef.current;
    if (wasPlaying) {
      stop(); // Stop completely
    }
    pauseTimeRef.current = time; // Set new time
    if (wasPlaying) {
      play(); // Restart at new time
    }
  }, [play, stop]);

  const loadBuffer = useCallback(async (buffer: ArrayBuffer) => {
    if (!audioContextRef.current) return;
    
    // Decode data
    const audioBuffer = await audioContextRef.current.decodeAudioData(buffer);
    audioBufferRef.current = audioBuffer;
    
    // Reset state
    stop();
    pauseTimeRef.current = 0;
  }, [stop]);

  const updateParams = useCallback((params: AudioParams) => {
    currentParamsRef.current = params;
    // Update live nodes if playing
    if (activeNodesRef.current) {
      activeNodesRef.current.applyParams(params);
    }
  }, []);

  const exportAudio = useCallback(async (params: AudioParams): Promise<Blob> => {
    if (!audioBufferRef.current) throw new Error("No audio loaded");
    
    // Calculate new duration based on playbackRate
    // Note: This is an estimation. If speed is 0.5, duration is doubled.
    const originalDuration = audioBufferRef.current.duration;
    const newDuration = originalDuration / params.playbackRate;
    
    // Create Offline Context
    const Ctx = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
    const offlineCtx = new Ctx(2, newDuration * 44100, 44100);

    // Recreate graph in offline context
    const nodes = createNodeGraph(offlineCtx, params);
    nodes.source.buffer = audioBufferRef.current;
    nodes.source.start(0);

    // Render
    const renderedBuffer = await offlineCtx.startRendering();

    // Convert AudioBuffer to WAV Blob
    return bufferToWave(renderedBuffer, 0, renderedBuffer.length);
  }, []);

  // Helpers for getters
  const getAnalyser = () => activeNodesRef.current?.analyser || null;
  const getCurrentTime = () => {
    if (!audioContextRef.current || !isPlayingRef.current) return pauseTimeRef.current;
    // We adjust by playback rate to show "file time" vs "wall clock time"? 
    // Usually UI sliders track actual file progress. 
    // The AudioContext time moves at real speed. 
    // If we speed up audio (rate=2), 1 real second = 2 file seconds.
    const elapsedRealTime = audioContextRef.current.currentTime - startTimeRef.current;
    const playbackRate = activeNodesRef.current?.source.playbackRate.value || 1;
    return (pauseTimeRef.current + (elapsedRealTime * playbackRate)); 
  };
  const getDuration = () => audioBufferRef.current?.duration || 0;

  return {
    loadBuffer,
    play,
    pause,
    stop,
    seek,
    updateParams,
    exportAudio,
    getAnalyser,
    getCurrentTime,
    getDuration
  };
};

// WAV Encoder Utility (Minimal implementation for browser)
function bufferToWave(abuffer: AudioBuffer, offset: number, len: number): Blob {
  const numOfChan = abuffer.numberOfChannels;
  const length = len * numOfChan * 2 + 44;
  const buffer = new ArrayBuffer(length);
  const view = new DataView(buffer);
  const channels = [];
  let i;
  let sample;
  let pos = 0;

  // write WAVE header
  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8); // file length - 8
  setUint32(0x45564157); // "WAVE"

  setUint32(0x20746d66); // "fmt " chunk
  setUint32(16); // length = 16
  setUint16(1); // PCM (uncompressed)
  setUint16(numOfChan);
  setUint32(abuffer.sampleRate);
  setUint32(abuffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
  setUint16(numOfChan * 2); // block-align
  setUint16(16); // 16-bit (hardcoded in this encoder)

  setUint32(0x61746164); // "data" - chunk
  setUint32(length - pos - 4); // chunk length

  // write interleaved data
  for (i = 0; i < abuffer.numberOfChannels; i++) channels.push(abuffer.getChannelData(i));

  while (pos < length) {
    for (i = 0; i < numOfChan; i++) {
      // interleave channels
      sample = Math.max(-1, Math.min(1, channels[i][offset])); // clamp
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0; // scale to 16-bit signed int
      view.setInt16(pos, sample, true); // write 16-bit sample
      pos += 2;
    }
    offset++; // next source sample
  }

  return new Blob([buffer], { type: "audio/wav" });

  function setUint16(data: any) {
    view.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: any) {
    view.setUint32(pos, data, true);
    pos += 4;
  }
}
