import { expect } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { ReliefText } from './text';

const meta = preview.meta({
  title: 'Text',
  component: ReliefText,
  args: {
    text: 'Every pixel is a place.',
    maxWidth: 0,
    align: 'start',
    inverse: false,
    underline: false,
    secondary: false,
    reveal: 'none',
  },
  argTypes: {
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    reveal: {
      control: 'select',
      options: ['none', 'right', 'left', 'down', 'up', 'diagonal', 'scatter'],
    },
  },
});

export const SingleLine = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Every pixel is a place.')).toBeInTheDocument();
  },
});
export const Wrapped = meta.story({
  args: {
    text: 'Relief is a design language of one bit. Every shape is made of tiles, and every tile is a darker shade of the plane it sits on.',
    maxWidth: 200,
  },
});
export const Centered = meta.story({
  args: { text: 'One hue per plane.\nOne pitch per plane.\nOne bit per pixel.', align: 'center' },
});
export const Inverse = meta.story({ args: { text: '24 Point', inverse: true } });
export const Underlined = meta.story({ args: { text: 'Learn more', underline: true } });
export const Secondary = meta.story({
  args: { text: 'Dec 24 to Dec 28', secondary: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Dec 24 to Dec 28')).toBeInTheDocument();
  },
});
export const Arriving = meta.story({
  args: { text: 'Tiles arrive, they never fade.', reveal: 'right' },
});
export const Typing = meta.story({
  args: { text: 'Every pixel is a place.', visibleChars: 13, caret: true },
});

const linesOf = (lines: readonly string[]) => ({
  props: { lines },
  template: `@for (line of lines; track line) { <div style="margin-bottom: calc(var(--rl-u) * 5)"><rl-text [text]="line" /></div> }`,
});

/** Names of people, files and networks come in more languages than one. */
export const Languages = meta.story({
  render: () =>
    linesOf([
      'Rødgrød med fløde på Ærø, ÆØÅ æøå',
      'Räksmörgås, ÄÖ äö Ðað þing Þórður',
      'Größe „Übung“, Çà «où» œuvre, être naïf',
      '¿Qué? ¡Mañana! São João, ÉÈÊËÁÀÂÃÑ',
      'Zażółć gęślą jaźń, ĄĆĘŁŃÓŚŹŻ',
      'Příliš žluťoučký kůň, ČĎĚŇŘŠŤŮŽ',
      'Őrült űr, İstanbul ığş, Ștefan ăț',
      '~/src {a|b} $5 €6 £7 §8 ^ `x` \\',
    ]),
});

/** Letters Relief Sans does not have are taken from an ordinary font and fitted to its rows and stems. */
export const OtherAlphabets = meta.story({
  render: () =>
    linesOf([
      'Съешь же ещё этих мягких булок',
      'Їжак, Ґанок, Љубав, Ђорђе, ЖЩЮЯ',
      'Ξεσκεπάζω την ψυχοφθόρα βδελυγμία',
      'Բարեւ աշխարհ, Հայաստան',
      'გამარჯობა მსოფლიო',
      '≤ ± ½ © ™ № ₽ ₹ ¥ µ Ω',
    ]),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Съешь же ещё этих мягких булок')).toBeInTheDocument();
  },
});

/** Chinese, Japanese and Korean take twelve rows, so their strokes stay apart. */
export const EastAsian = meta.story({
  render: () =>
    linesOf([
      '日本語の書類、東京都「検索」',
      'iPhone のアプリを 3 個ひらく。',
      '网络设置，简体中文文件夹。',
      '繁體中文網路設定',
      '한국어 문서와 설정, 네트워크 연결됨',
    ]),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('繁體中文網路設定')).toBeInTheDocument();
  },
});

/** Hebrew and Arabic run from the right, with their numbers and Latin words from the left. */
export const RightToLeft = meta.story({
  render: () =>
    linesOf([
      'שלום עולם, יש לי 12 קבצים (חדשים)',
      'מסמך Budget 2026 נשמר',
      'مرحبا بالعالم، لدي 12 ملفا (جديدا)',
      'پرونده‌های من و زبان اردو',
      'Ada sent السلام عليكم to you',
    ]),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('מסמך Budget 2026 נשמר')).toBeInTheDocument();
  },
});

/** The marks above and below these letters share a row or two: a word is easier to make out than to spell. */
export const StackedMarks = meta.story({
  render: () => linesOf(['ภาษาไทย การตั้งค่าเครือข่าย', 'हिन्दी में दस्तावेज़', 'বাংলা ভাষা', 'தமிழ் மொழி']),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('বাংলা ভাষা')).toBeInTheDocument();
  },
});

/** An emoji is its outline and its dark parts. */
export const Emoji = meta.story({
  args: { text: 'Hi Ada 😀 ❤️ 🚀 📅 ⚠️ ☕️ 🏠 👍🏽 🎉 🇩🇰' },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText(args.text!)).toBeInTheDocument();
  },
});

/** Without spaces to break at, a line ends between any two characters, but never before a closing mark. */
export const WrappedWithoutSpaces = meta.story({
  args: {
    text: 'ファイルを保存しました。ネットワークの設定は、メニューバーから変えられます。',
    maxWidth: 160,
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText(args.text!)).toBeInTheDocument();
  },
});

export const WrappedFromTheRight = meta.story({
  args: {
    text: 'تم حفظ الملف في مجلد المستندات، ويمكنك فتحه من القائمة في أي وقت.',
    maxWidth: 160,
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText(args.text!)).toBeInTheDocument();
  },
});
