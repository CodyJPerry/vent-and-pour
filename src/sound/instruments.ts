import { ANVIL, DRONE, MELODY, type Note, ROUND_SECONDS } from './tune';

const RATE = 32_000;
const ECHO_SECONDS = 2.4;
/** A bell's overtones don't line up like a string's, which is what makes metal sound like metal. */
const ANVIL_OVERTONES = [1, 1.51, 2.37, 3.24];

const toHertz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12);

/** Mixes the tune twice over: the first round starts from silence, and the second is the one that loops. */
export function mixTune(): Promise<AudioBuffer> {
  const context = new OfflineAudioContext(2, 2 * ROUND_SECONDS * RATE, RATE);
  const hall = echoingHall(context);
  for (const start of [0, ROUND_SECONDS]) {
    MELODY.forEach((note) => pluck(context, hall, { ...note, at: start + note.at }));
    DRONE.forEach((note) => hum(context, hall, { ...note, at: start + note.at }));
    ANVIL.forEach(({ at, volume }) => strike(context, hall, start + at, volume));
  }
  return context.startRendering();
}

/** Everything is heard twice: directly, and as an echo off stone walls. */
function echoingHall(context: OfflineAudioContext) {
  const entrance = context.createGain();
  const echo = context.createConvolver();
  const walls = context.createBuffer(2, ECHO_SECONDS * RATE, RATE);
  for (const side of [0, 1]) {
    const wave = walls.getChannelData(side);
    for (let i = 0; i < wave.length; i++) wave[i] = (Math.random() * 2 - 1) * (1 - i / wave.length) ** 3;
  }
  echo.buffer = walls;
  const echoVolume = context.createGain();
  echoVolume.gain.value = 0.45;
  entrance.connect(context.destination);
  entrance.connect(echo).connect(echoVolume).connect(context.destination);
  return entrance;
}

/** A plucked string: a short burst of noise that goes round and round, losing its edge each time. */
function pluck(context: BaseAudioContext, out: AudioNode, { pitch, at, length }: Note) {
  const hertz = toHertz(pitch);
  const period = Math.round(RATE / hertz);
  const ringing = length + 1.5;
  const string = context.createBuffer(1, Math.ceil(ringing * RATE), RATE);
  const wave = string.getChannelData(0);
  for (let i = 0; i < wave.length; i++) {
    wave[i] = i <= period ? Math.random() * 2 - 1 : 0.4985 * (wave[i - period] + wave[i - period - 1]);
  }
  const source = context.createBufferSource();
  source.buffer = string;
  // The burst is a whole number of samples long, so this corrects the small error in pitch.
  source.playbackRate.value = (hertz * (period + 0.5)) / RATE;
  const softer = context.createBiquadFilter();
  softer.type = 'lowpass';
  softer.frequency.value = 2200;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.34, at);
  gain.gain.setValueAtTime(0.34, at + length);
  gain.gain.linearRampToValueAtTime(0, at + ringing - 0.05);
  source.connect(softer).connect(gain).connect(out);
  source.start(at);
}

/** Low voices holding a note, with the fifth and octave above so small speakers can carry it. */
function hum(context: BaseAudioContext, out: AudioNode, { pitch, at, length }: Note) {
  const throat = context.createBiquadFilter();
  throat.type = 'lowpass';
  throat.frequency.value = 420;
  const swell = context.createGain();
  swell.gain.setValueAtTime(0, at);
  swell.gain.linearRampToValueAtTime(0.07, at + 0.7);
  swell.gain.setValueAtTime(0.07, at + length - 0.3);
  swell.gain.linearRampToValueAtTime(0, at + length + 0.5);
  throat.connect(swell).connect(out);
  for (const [above, detune] of [[0, -5], [0, 5], [7, -3], [12, 4]]) {
    const voice = context.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.value = toHertz(pitch + above);
    voice.detune.value = detune;
    voice.connect(throat);
    voice.start(at);
    voice.stop(at + length + 0.5);
  }
}

function strike(context: BaseAudioContext, out: AudioNode, at: number, volume: number) {
  ANVIL_OVERTONES.forEach((overtone, i) => {
    const ring = context.createOscillator();
    ring.frequency.value = 1175 * overtone;
    const gain = context.createGain();
    const seconds = 1.6 / (i + 1);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime((0.035 * volume) / (i + 1), at + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    ring.connect(gain).connect(out);
    ring.start(at);
    ring.stop(at + seconds);
  });
}
