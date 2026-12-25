/**
 * Records the consultation in short, self-contained audio segments so the
 * transcript can appear live while the doctor and patient keep talking.
 * Each segment is a complete audio file (recorder restarts every few seconds).
 */
const pickMime = () => {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']) {
    if (MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
};

export const isRecordingSupported = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

export class SegmentRecorder {
  private stream: MediaStream | null = null;
  private rec: MediaRecorder | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private index = 0;
  private stopped: (() => void) | null = null;

  constructor(
    private onSegment: (blob: Blob, index: number) => void,
    private segmentMs = 15000,
    startIndex = 0
  ) {
    this.index = startIndex;
  }

  async start() {
    if (!this.stream) {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      });
    }
    this.running = true;
    this.next();
  }

  private next() {
    if (!this.running || !this.stream) return;
    const mimeType = pickMime();
    const rec = new MediaRecorder(this.stream, mimeType ? { mimeType, audioBitsPerSecond: 32000 } : undefined);
    const chunks: Blob[] = [];
    const idx = this.index++;
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      if (chunks.length) this.onSegment(new Blob(chunks, { type: rec.mimeType || mimeType || 'audio/webm' }), idx);
      if (this.running) this.next(); // restart immediately while still running
      else if (this.stopped) {
        this.stopped();
        this.stopped = null;
      }
    };
    this.rec = rec;
    rec.start();
    this.timer = setTimeout(() => rec.state !== 'inactive' && rec.stop(), this.segmentMs);
  }

  /** Stops the current segment; resolves once its audio has been handed over. */
  pause(): Promise<void> {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    if (this.rec && this.rec.state !== 'inactive') {
      return new Promise((resolve) => {
        this.stopped = resolve;
        this.rec!.stop();
      });
    }
    return Promise.resolve();
  }

  /** Ends recording and releases the microphone. */
  async stop() {
    await this.pause();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}
