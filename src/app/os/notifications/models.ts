/** A button on one of the desktop's own notifications, and what it does. */
export interface NoteAction {
  /** A verb: "Show". */
  readonly label: string;
  run(): void;
}
