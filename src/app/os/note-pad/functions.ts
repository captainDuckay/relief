export const wordCount = (text: string): number => {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
};

export const wordCountLabel = (count: number): string =>
  `${count} ${count === 1 ? 'word' : 'words'}`;
