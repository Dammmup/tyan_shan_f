import { create } from 'zustand';

/**
 * Short signals for a noisy kitchen and a busy floor.
 *
 * Browser notifications need https, which a cafe computer on a local address
 * does not have, so the page itself makes the sound. A browser lets it do that
 * only after the first touch.
 */
const STORAGE_KEY = 'tyan-shan-sound';

type Signal = 'order' | 'ready' | 'cancelled' | 'problem';

/** Notes as [pitch in Hz, length in seconds]; 0 Hz is a pause. */
const MELODY: Record<Signal, Array<[number, number]>> = {
  order: [
    [880, 0.14],
    [0, 0.06],
    [1175, 0.22],
  ],
  ready: [
    [784, 0.12],
    [988, 0.12],
    [1319, 0.24],
  ],
  cancelled: [
    [523, 0.25],
    [0, 0.08],
    [392, 0.4],
  ],
  problem: [
    [440, 0.2],
    [0, 0.1],
    [440, 0.2],
  ],
};

interface SoundState {
  on: boolean;
  /** The browser is still waiting for the first touch. */
  waiting: boolean;
  toggle: () => void;
}

export const useSound = create<SoundState>((set, get) => ({
  on: localStorage.getItem(STORAGE_KEY) !== 'off',
  waiting: true,
  toggle: () => {
    const on = !get().on;
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
    set({ on });
    if (on) ring('ready');
  },
}));

let context: AudioContext | null = null;

function wake(): void {
  context ??= new AudioContext();
  if (context.state === 'running') {
    useSound.setState({ waiting: false });
    return;
  }
  void context.resume().then(() => useSound.setState({ waiting: false }));
}

for (const gesture of ['pointerdown', 'keydown'] as const) {
  window.addEventListener(gesture, wake, { passive: true });
}

export function ring(signal: Signal): void {
  if (!useSound.getState().on) return;
  navigator.vibrate?.(signal === 'cancelled' ? [300, 120, 300] : [180, 80, 180]);
  if (context?.state !== 'running') return;
  let at = context.currentTime + 0.02;
  for (const [pitch, length] of MELODY[signal]) {
    if (pitch) {
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.type = 'triangle';
      tone.frequency.value = pitch;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.5, at + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + length);
      tone.connect(volume).connect(context.destination);
      tone.start(at);
      tone.stop(at + length);
    }
    at += length;
  }
}
