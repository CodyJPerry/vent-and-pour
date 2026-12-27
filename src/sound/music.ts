import { ROUND_SECONDS } from './tune';

const VOLUME = 0.5;
const FADE_IN_SECONDS = 0.4;
const FADE_OUT_SECONDS = 4;

interface Parts {
  speaker: () => AudioContext | null;
  mix: () => Promise<AudioBuffer>;
  isAllowed: () => boolean;
}
interface Playing {
  volume: GainNode;
  source: AudioBufferSourceNode;
  startedAt: number;
  endsAt: number;
}

/** Loops the tune while it's wanted. The browser may not allow sound yet, so `play` is tried again on every press. */
export function createMusic({ speaker, mix, isAllowed }: Parts) {
  let isWanted = false;
  let tune: AudioBuffer | null = null;
  let mixing = false;
  let playing: Playing | null = null;

  function prepare() {
    if (tune || mixing || !isAllowed()) return;
    mixing = true;
    // A device that can't mix the tune just stays quiet.
    Promise.resolve()
      .then(mix)
      .then(
        (mixed) => {
          tune = mixed;
          play();
        },
        () => {},
      );
  }

  function play() {
    if (!isWanted || !isAllowed()) return;
    prepare();
    const context = speaker();
    if (!context || !tune || playing) return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = tune;
    source.loop = true;
    source.loopStart = ROUND_SECONDS;
    source.loopEnd = 2 * ROUND_SECONDS;
    const volume = context.createGain();
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(VOLUME, now + FADE_IN_SECONDS);
    source.connect(volume).connect(context.destination);
    source.start();
    const started = { volume, source, startedAt: now, endsAt: Infinity };
    source.onended = () => {
      if (playing === started) playing = null;
    };
    playing = started;
  }

  function endAt(time: number, fadeSeconds: number) {
    const context = speaker();
    if (!context || !playing || time >= playing.endsAt) return;
    const { volume, source } = playing;
    const fadeStart = Math.max(context.currentTime, time - fadeSeconds);
    volume.gain.cancelScheduledValues(fadeStart);
    volume.gain.setValueAtTime(VOLUME, fadeStart);
    volume.gain.linearRampToValueAtTime(0, time);
    source.stop(time);
    playing.endsAt = time;
  }

  /** Cuts the music short, without the click of a sudden stop. */
  function silence() {
    const context = speaker();
    if (!context || !playing) return;
    playing.volume.gain.cancelScheduledValues(0);
    playing.volume.gain.setTargetAtTime(0, context.currentTime, 0.05);
    playing.source.stop(context.currentTime + 0.4);
    playing = null;
  }

  return {
    play,
    silence,
    start() {
      isWanted = true;
      // Coming back while the last round fades: begin again.
      if (playing && playing.endsAt < Infinity) silence();
      play();
      prepare();
    },
    endWithin(seconds: number) {
      isWanted = false;
      const context = speaker();
      if (context) endAt(context.currentTime + seconds, FADE_OUT_SECONDS);
    },
    endWithRound() {
      isWanted = false;
      const context = speaker();
      if (!context || !playing) return;
      const intoRound = (context.currentTime - playing.startedAt) % ROUND_SECONDS;
      endAt(context.currentTime + ROUND_SECONDS - intoRound, FADE_OUT_SECONDS);
    },
  };
}
