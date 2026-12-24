const LOUDEST = 0.16;
const RING_SECONDS = 1.1;
const ATTACK_SECONDS = 0.006;
const SILENCE = 0.0001;
const ECHO_SECONDS = 0.31;
const ECHO_SHARE = 0.34;
/** How loud the overtone two octaves up is, next to the note. */
const SPARKLE_SHARE = 0.22;

/** A music box in the browser's own synthesizer. Silent until the viewer asks for sound. */
export class Chimes {
  #context?: AudioContext;
  #output?: AudioNode;

  open(): void {
    this.#context ??= new AudioContext();
    this.#output ??= this.#withEcho(this.#context);
    void this.#context.resume();
  }

  close(): void {
    void this.#context?.close();
    this.#context = undefined;
    this.#output = undefined;
  }

  strike(frequency: number): void {
    this.#ring(frequency, LOUDEST);
    this.#ring(frequency * 4, LOUDEST * SPARKLE_SHARE);
  }

  #ring(frequency: number, loudness: number): void {
    const context = this.#context;
    if (!context || !this.#output) return;
    const start = context.currentTime;
    const gain = new GainNode(context, { gain: SILENCE });
    gain.gain.exponentialRampToValueAtTime(loudness, start + ATTACK_SECONDS);
    gain.gain.exponentialRampToValueAtTime(SILENCE, start + RING_SECONDS);
    const tone = new OscillatorNode(context, { frequency, type: 'triangle' });
    tone.connect(gain).connect(this.#output);
    tone.start(start);
    tone.stop(start + RING_SECONDS);
  }

  #withEcho(context: AudioContext): AudioNode {
    const input = new DynamicsCompressorNode(context);
    const echo = new DelayNode(context, { delayTime: ECHO_SECONDS });
    const feedback = new GainNode(context, { gain: ECHO_SHARE });
    input.connect(context.destination);
    input.connect(echo).connect(feedback).connect(echo);
    feedback.connect(context.destination);
    return input;
  }
}
