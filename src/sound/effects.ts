import type { SoundName } from '../workbench/soundCue';

const CHORD = [523, 659, 784, 1047];

/** Plays one effect into `out`. Every sound is made here in code, so the game needs no audio files. */
export function playEffect(context: BaseAudioContext, out: AudioNode, name: SoundName, seconds: number) {
  const now = context.currentTime;

  const tone = (pitch: number, length: number, more: { at?: number; to?: number; volume?: number; wave?: OscillatorType } = {}) => {
    const { at = 0, to, volume = 0.12, wave = 'sine' } = more;
    const start = now + at;
    const source = context.createOscillator();
    source.type = wave;
    source.frequency.setValueAtTime(pitch, start);
    // Sliding from a pitch to the same pitch makes Chrome click.
    if (to) source.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(fadeOut(volume, start, length));
    source.start(start);
    source.stop(start + length);
  };
  /** Hiss with its high notes removed: low for rumbling stone, higher for rushing air. */
  const hiss = (length: number, highest: number, volume: number) => {
    const samples = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
    const wave = samples.getChannelData(0);
    for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = samples;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = highest;
    source.connect(filter).connect(fadeOut(volume, now, length));
    source.start(now);
  };
  const fadeOut = (volume: number, start: number, length: number) => {
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.linearRampToValueAtTime(0, start + length);
    gain.connect(out);
    return gain;
  };

  switch (name) {
    case 'choose':
      return tone(320, 0.08);
    case 'refuse':
      return tone(150, 0.18, { wave: 'triangle', volume: 0.18 });
    case 'drill':
      hiss(0.22, 1800, 0.18);
      return tone(190, 0.2, { wave: 'sawtooth', volume: 0.04, to: 120 });
    case 'tip':
      return hiss(0.3, 350, 0.3);
    case 'smoke':
      return hiss(1.4, 700, 0.14);
    case 'pour':
      return hiss(seconds, 900, 0.2);
    case 'fail':
      hiss(0.6, 2500, 0.12);
      return tone(220, 0.5, { wave: 'triangle', volume: 0.14, to: 110 });
    case 'cast':
      hiss(0.5, 500, 0.35);
      return CHORD.forEach((pitch, i) => tone(pitch, 0.7, { at: 0.1 + i * 0.09, volume: 0.09 }));
  }
}
