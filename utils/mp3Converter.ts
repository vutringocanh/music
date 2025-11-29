declare global {
  interface Window {
    lamejs: any;
  }
}

export const convertBufferToMp3 = async (audioBuffer: AudioBuffer): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    try {
      if (!window.lamejs) {
        reject(new Error("MP3 Encoder library not loaded"));
        return;
      }

      const channels = 1; // Mono for simplicity and speed, or check audioBuffer.numberOfChannels
      const sampleRate = audioBuffer.sampleRate;
      const kbps = 128;
      
      const mp3encoder = new window.lamejs.Mp3Encoder(channels, sampleRate, kbps);
      const mp3Data: Int8Array[] = [];

      // We will mix down to mono for the converter to ensure stability and smaller file size for this tool
      const left = audioBuffer.getChannelData(0);
      
      // Convert Float32 to Int16
      const samples = new Int16Array(left.length);
      for (let i = 0; i < left.length; i++) {
        // Clamp and scale
        const s = Math.max(-1, Math.min(1, left[i]));
        samples[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      }

      // Encode in chunks to prevent blocking the UI too much
      const sampleBlockSize = 1152; // multiple of 576
      for (let i = 0; i < samples.length; i += sampleBlockSize) {
        const sampleChunk = samples.subarray(i, i + sampleBlockSize);
        const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
        if (mp3buf.length > 0) {
          mp3Data.push(mp3buf);
        }
      }

      const endBuf = mp3encoder.flush();
      if (endBuf.length > 0) {
        mp3Data.push(endBuf);
      }

      const blob = new Blob(mp3Data, { type: 'audio/mp3' });
      resolve(blob);
    } catch (e) {
      reject(e);
    }
  });
};

export const loadAndDecodeFile = async (file: File): Promise<AudioBuffer> => {
  const arrayBuffer = await file.arrayBuffer();
  const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
  ctx.close(); // Clean up context immediately after decoding
  return audioBuffer;
};