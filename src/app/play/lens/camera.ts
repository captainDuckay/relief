import { signal } from '@angular/core';
import { PixelSize } from '../../../lib/relief';
import { cameraLight, coverCrop } from './functions';
import { CameraState, LightMap } from './types';

const CAPTURE_WIDTH = 640;

/** The viewer's own camera. Its picture is only ever read here, tile by tile, and never kept. */
export class Camera {
  readonly #state = signal<CameraState>('off');
  readonly state = this.#state.asReadonly();

  readonly #video = document.createElement('video');
  readonly #canvas = document.createElement('canvas');
  #stream?: MediaStream;
  #wanted = false;

  async open(): Promise<void> {
    this.#wanted = true;
    this.#state.set('asking');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: CAPTURE_WIDTH, facingMode: 'user' },
        audio: false,
      });
      this.#stream = stream;
      if (!this.#wanted) return this.close();
      this.#video.muted = true;
      this.#video.playsInline = true;
      this.#video.srcObject = stream;
      await this.#video.play();
      this.#state.set('on');
    } catch {
      this.close();
      this.#state.set('refused');
    }
  }

  close(): void {
    this.#wanted = false;
    this.#stream?.getTracks().forEach((track) => track.stop());
    this.#stream = undefined;
    this.#video.srcObject = null;
    this.#state.set('off');
  }

  /** What the camera sees now, mirrored, one spot of light for each tile. */
  look(stage: PixelSize): LightMap | null {
    const { videoWidth, videoHeight } = this.#video;
    if (this.#state() !== 'on' || !videoWidth || !stage.width) return null;
    this.#canvas.width = stage.width;
    this.#canvas.height = stage.height;
    const context = this.#canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    const crop = coverCrop({ width: videoWidth, height: videoHeight }, stage);
    context.setTransform(-1, 0, 0, 1, stage.width, 0);
    context.drawImage(
      this.#video,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      stage.width,
      stage.height,
    );
    return cameraLight(context.getImageData(0, 0, stage.width, stage.height).data);
  }
}
