export type LensSubject = 'planet' | 'donut' | 'camera';

/** Light for every tile of a picture, from 0 for dark to 1 for bright. */
export type LightMap = Float32Array;

export type CameraState = 'off' | 'asking' | 'on' | 'refused';
