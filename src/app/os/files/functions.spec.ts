import { DOCUMENTS_ID, HD_ID, INITIAL_FILES, TRASH_ID } from './constants';
import {
  bigIconFor,
  canMoveInto,
  childrenOf,
  filesByFolder,
  folderPath,
  folderTree,
  itemCount,
  trashContents,
  trashSummary,
  uniqueName,
  withCopied,
  withEmptiedTrash,
  withMoved,
  withNewFolder,
  withSavedText,
} from './functions';
import { DesktopFile } from './models';

const names = (files: readonly DesktopFile[]) => files.map((f) => f.name);

describe('desktop files', () => {
  const files = INITIAL_FILES;
  let n = 0;
  const nextId = () => `new-${n++}`;

  it('builds the folder tree from the folders on the disk', () => {
    const [hd, trash] = folderTree(files);
    expect(hd.children?.map((node) => node.label)).toEqual([
      'Applications',
      'Desktop',
      'Documents',
      'System',
    ]);
    expect(
      hd.children?.find((node) => node.id === DOCUMENTS_ID)?.children?.[0]
        .label,
    ).toBe('Letters');
    expect(trash.id).toBe(TRASH_ID);
  });

  it('names the folders from the top down', () => {
    expect(folderPath(files, 'letters')).toEqual([
      'Relief HD',
      'Documents',
      'Letters',
    ]);
  });

  it('moves a file into another folder, but never a folder into itself', () => {
    expect(canMoveInto(files, 'dunes', TRASH_ID)).toBe(true);
    expect(canMoveInto(files, 'dunes', DOCUMENTS_ID)).toBe(false);
    expect(canMoveInto(files, DOCUMENTS_ID, 'letters')).toBe(false);
    const moved = withMoved(files, 'dunes', TRASH_ID);
    expect(names(childrenOf(moved, TRASH_ID))).toContain('Dunes.pict');
    expect(withMoved(files, DOCUMENTS_ID, 'letters')).toBe(files);
  });

  it('gives a copy a name of its own, keeping the extension', () => {
    expect(uniqueName(files, DOCUMENTS_ID, 'Dunes.pict')).toBe(
      'Dunes copy.pict',
    );
    expect(uniqueName(files, DOCUMENTS_ID, 'Fresh.txt')).toBe('Fresh.txt');
    const once = withCopied(files, 'dunes', DOCUMENTS_ID, nextId).files;
    expect(uniqueName(once, DOCUMENTS_ID, 'Dunes.pict')).toBe(
      'Dunes copy 2.pict',
    );
  });

  it('copies a folder with everything in it', () => {
    const { files: copied, copy } = withCopied(files, 'letters', HD_ID, nextId);
    expect(copy?.name).toBe('Letters');
    expect(names(childrenOf(copied, copy!.id))).toEqual(['Dear Ada.txt']);
    expect(withCopied(files, DOCUMENTS_ID, 'letters', nextId).copy).toBeNull();
  });

  it('numbers new folders that would share a name', () => {
    const first = withNewFolder(files, HD_ID, 'a');
    const second = withNewFolder(first.files, HD_ID, 'b');
    expect([first.folder.name, second.folder.name]).toEqual([
      'untitled folder',
      'untitled folder 2',
    ]);
  });

  it('saves text as a new document, or over one with the same name', () => {
    const saved = withSavedText(files, DOCUMENTS_ID, 'Minutes', 'Hello', 'm');
    expect(saved.file).toMatchObject({
      name: 'Minutes',
      parent: DOCUMENTS_ID,
      content: 'Hello',
      size: 1,
    });
    const over = withSavedText(
      saved.files,
      DOCUMENTS_ID,
      'minutes',
      'Again',
      'other',
    );
    expect(over.file.id).toBe('m');
    expect(over.files).toHaveLength(saved.files.length);
  });

  it('empties the Trash and everything inside what is in it', () => {
    const trashed = withMoved(files, 'letters', TRASH_ID);
    expect(trashSummary(trashed)).toEqual({ count: 2, sizeK: 412 });
    const emptied = withEmptiedTrash(trashed);
    expect(childrenOf(emptied, TRASH_ID)).toEqual([]);
    expect(emptied.some((f) => f.id === 'dear-ada')).toBe(false);
  });

  it('lists every folder for the file dialog', () => {
    const byFolder = filesByFolder(files);
    expect(names(byFolder[HD_ID] as DesktopFile[])).toContain('Documents');
    expect(names(byFolder['letters'] as DesktopFile[])).toEqual([
      'Dear Ada.txt',
    ]);
  });

  it('picks a big icon by app, then by kind', () => {
    const find = (id: string) => files.find((f) => f.id === id)!;
    expect(bigIconFor(find('calculator-alias'))).toBe('calculator');
    expect(bigIconFor(find('dunes'))).toBe('picture');
    expect(bigIconFor(find('budget'))).toBe('document');
  });

  it('says how many items there are, and how big the Trash is', () => {
    expect(itemCount(1)).toBe('1 item');
    expect(itemCount(3)).toBe('3 items');
    expect(trashContents({ count: 2, sizeK: 412 })).toBe('2 items, 412 K');
  });
});
