import { FabMenuItem, MenuItem, Stroke, smoothStroke } from '../../../lib/relief';
import { PaintTool } from './models';

export const EXPORT_DURATION_MS = 1800;

export const PAINT_TOOLS: readonly PaintTool[] = [
  { id: 'select', label: 'Select', icon: 'pointer' },
  { id: 'pen', label: 'Pen', icon: 'pen' },
  { id: 'text', label: 'Text', icon: 'type' },
  { id: 'erase', label: 'Erase', icon: 'trash' },
];

export const EXPORT_ITEMS: readonly MenuItem[] = [
  { value: 'png', label: 'as PNG', icon: 'document' },
  { value: 'bitmap', label: 'as 1-bit bitmap', icon: 'sparkle' },
  { divider: true },
  { value: 'print', label: 'to the printer', icon: 'folder', shortcut: '⌘P' },
];

export const PAINT_ADDS: readonly FabMenuItem[] = [
  { id: 'shape', label: 'Shape', icon: 'star' },
  { id: 'text', label: 'Text', icon: 'type' },
  { id: 'picture', label: 'Picture', icon: 'eye' },
];

export const DUNES: readonly Stroke[] = [
  smoothStroke([
    [4, 64],
    [24, 52],
    [44, 56],
    [62, 44],
    [86, 50],
    [104, 40],
    [126, 46],
    [146, 38],
  ]),
  smoothStroke([
    [4, 76],
    [30, 68],
    [56, 72],
    [80, 62],
    [110, 70],
    [146, 60],
  ]),
  smoothStroke([
    [112, 14],
    [106, 18],
    [104, 24],
    [106, 30],
    [112, 34],
    [119, 33],
    [114, 29],
    [112, 24],
    [114, 18],
    [119, 15],
    [112, 14],
  ]),
  smoothStroke([
    [30, 18],
    [31, 18],
  ]),
  smoothStroke([
    [58, 10],
    [59, 10],
  ]),
  smoothStroke([
    [78, 24],
    [79, 24],
  ]),
];
