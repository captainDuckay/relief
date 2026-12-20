import {
  BigIconName,
  ClipboardItem,
  DragItem,
  FileEntry,
  TreeNode,
} from '../../../lib/relief';
import { AppId } from '../apps/types';
import {
  BYTES_PER_K,
  FOLDER_KIND,
  HD_ID,
  HD_LABEL,
  MODIFIED_TODAY,
  NEW_FOLDER_NAME,
  TEXT_KIND,
  TRASH_ID,
  TRASH_LABEL,
} from './constants';
import { DesktopFile, TrashSummary } from './models';

const rootLabels: Readonly<Record<string, string>> = {
  [HD_ID]: HD_LABEL,
  [TRASH_ID]: TRASH_LABEL,
};

const appIcons: Partial<Record<AppId, BigIconName>> = {
  calculator: 'calculator',
  notepad: 'note',
  settings: 'settings',
  readme: 'text',
};

const kindIcons: Readonly<Record<string, BigIconName>> = {
  [FOLDER_KIND]: 'folder',
  [TEXT_KIND]: 'text',
  Picture: 'picture',
  Sound: 'music',
  Alarm: 'clock',
  Application: 'app',
};

export const isFolder = (file: DesktopFile): boolean =>
  file.kind === FOLDER_KIND;

export const childrenOf = (
  files: readonly DesktopFile[],
  parent: string,
): DesktopFile[] => files.filter((file) => file.parent === parent);

const byName = (a: { name: string }, b: { name: string }): number =>
  a.name.localeCompare(b.name);

function folderNodes(
  files: readonly DesktopFile[],
  parent: string,
): TreeNode[] {
  return childrenOf(files, parent)
    .filter(isFolder)
    .sort(byName)
    .map((folder) => {
      const children = folderNodes(files, folder.id);
      return {
        id: folder.id,
        label: folder.name,
        icon: 'folder',
        ...(children.length ? { children } : {}),
      };
    });
}

export const folderTree = (files: readonly DesktopFile[]): TreeNode[] => [
  {
    id: HD_ID,
    label: HD_LABEL,
    icon: 'home',
    children: folderNodes(files, HD_ID),
  },
  { id: TRASH_ID, label: TRASH_LABEL, icon: 'trash' },
];

export const diskTree = (files: readonly DesktopFile[]): TreeNode[] =>
  folderTree(files).slice(0, 1);

export const folderName = (files: readonly DesktopFile[], id: string): string =>
  rootLabels[id] ?? files.find((file) => file.id === id)?.name ?? HD_LABEL;

export const parentFolder = (
  files: readonly DesktopFile[],
  id: string,
): string | null => files.find((file) => file.id === id)?.parent ?? null;

export function folderPath(
  files: readonly DesktopFile[],
  id: string,
): string[] {
  const names: string[] = [];
  for (let at: string | null = id; at; at = parentFolder(files, at))
    names.unshift(folderName(files, at));
  return names;
}

export function isWithin(
  files: readonly DesktopFile[],
  id: string,
  folder: string,
): boolean {
  for (let at: string | null = id; at; at = parentFolder(files, at))
    if (at === folder) return true;
  return false;
}

export function canMoveInto(
  files: readonly DesktopFile[],
  id: string,
  folder: string,
): boolean {
  const file = files.find((f) => f.id === id);
  return !!file && file.parent !== folder && !isWithin(files, folder, id);
}

export const withMoved = (
  files: readonly DesktopFile[],
  id: string,
  folder: string,
): readonly DesktopFile[] =>
  canMoveInto(files, id, folder)
    ? files.map((f) => (f.id === id ? { ...f, parent: folder } : f))
    : files;

export function uniqueName(
  files: readonly DesktopFile[],
  folder: string,
  name: string,
  suffix = 'copy',
): string {
  const taken = new Set(
    childrenOf(files, folder).map((f) => f.name.toLocaleLowerCase()),
  );
  if (!taken.has(name.toLocaleLowerCase())) return name;
  const dot = name.lastIndexOf('.');
  const [stem, extension] =
    dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
  for (let n = 1; ; n++) {
    const candidate =
      [stem, suffix, n > 1 ? String(n) : ''].filter(Boolean).join(' ') +
      extension;
    if (!taken.has(candidate.toLocaleLowerCase())) return candidate;
  }
}

export function withCopied(
  files: readonly DesktopFile[],
  id: string,
  folder: string,
  nextId: () => string,
): { files: readonly DesktopFile[]; copy: DesktopFile | null } {
  const original = files.find((f) => f.id === id);
  if (!original || isWithin(files, folder, id)) return { files, copy: null };
  const copies: DesktopFile[] = [];
  const copyInto = (
    file: DesktopFile,
    parent: string,
    name: string,
  ): DesktopFile => {
    const copy = { ...file, id: nextId(), parent, name };
    copies.push(copy);
    for (const child of childrenOf(files, file.id))
      copyInto(child, copy.id, child.name);
    return copy;
  };
  const copy = copyInto(
    original,
    folder,
    uniqueName(files, folder, original.name),
  );
  return { files: [...files, ...copies], copy };
}

export function withNewFolder(
  files: readonly DesktopFile[],
  parent: string,
  id: string,
): { files: readonly DesktopFile[]; folder: DesktopFile } {
  const folder: DesktopFile = {
    id,
    name: uniqueName(files, parent, NEW_FOLDER_NAME, ''),
    icon: 'folder',
    kind: FOLDER_KIND,
    modified: MODIFIED_TODAY,
    parent,
  };
  return { files: [...files, folder], folder };
}

export const sizeInK = (text: string): number =>
  Math.max(1, Math.ceil(text.length / BYTES_PER_K));

export function withSavedText(
  files: readonly DesktopFile[],
  folder: string,
  name: string,
  content: string,
  id: string,
): { files: readonly DesktopFile[]; file: DesktopFile } {
  const existing = childrenOf(files, folder).find(
    (f) =>
      !isFolder(f) && f.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
  );
  const saved: DesktopFile = {
    id: existing?.id ?? id,
    name: existing?.name ?? name,
    icon: 'document',
    kind: TEXT_KIND,
    size: sizeInK(content),
    modified: MODIFIED_TODAY,
    parent: folder,
    content,
  };
  return {
    files: existing
      ? files.map((f) => (f.id === existing.id ? saved : f))
      : [...files, saved],
    file: saved,
  };
}

export const withEmptiedTrash = (
  files: readonly DesktopFile[],
): readonly DesktopFile[] =>
  files.filter((f) => !isWithin(files, f.parent, TRASH_ID));

export function trashSummary(files: readonly DesktopFile[]): TrashSummary {
  const inTrash = files.filter((f) => isWithin(files, f.parent, TRASH_ID));
  return {
    count: childrenOf(files, TRASH_ID).length,
    sizeK: inTrash.reduce((total, f) => total + (f.size ?? 0), 0),
  };
}

export function filesByFolder(
  files: readonly DesktopFile[],
): Record<string, readonly FileEntry[]> {
  const folders = [HD_ID, ...files.filter(isFolder).map((f) => f.id)];
  return Object.fromEntries(folders.map((id) => [id, childrenOf(files, id)]));
}

export const bigIconFor = (file: DesktopFile): BigIconName =>
  (file.opens && appIcons[file.opens]) || kindIcons[file.kind] || 'document';

export const desktopDragItem = (file: DesktopFile): DragItem => ({
  id: file.id,
  label: file.name,
  bigIcon: bigIconFor(file),
  data: file,
});

export const clipboardItem = (file: DesktopFile): ClipboardItem => ({
  id: file.id,
  label: file.name,
  icon: file.icon,
  kind: file.kind,
  data: file,
});

export function fileInfo(
  files: readonly DesktopFile[],
  file: DesktopFile,
): string {
  const size = file.size ? `, ${file.size} K` : '';
  return `${file.kind}${size}, in ${folderName(files, file.parent)}.`;
}

export const itemCount = (count: number): string =>
  `${count} ${count === 1 ? 'item' : 'items'}`;

export const trashContents = ({ count, sizeK }: TrashSummary): string =>
  `${itemCount(count)}, ${sizeK} K`;
