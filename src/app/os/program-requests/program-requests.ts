import {
  ChangeDetectionStrategy,
  Component,
  Signal,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import {
  FileDialogOpen,
  FileDialogFile,
  FileDialogFolder,
  FileDialogSave,
  PrintJob,
  ReliefChoiceDialog,
  ReliefFileDialog,
  ReliefPairingDialog,
  ReliefPasswordDialog,
  ReliefPermissionDialog,
  ReliefPrintDialog,
} from '../../../lib/relief';
import { DOCUMENTS_ID } from '../files/constants';
import { FileSystem } from '../files/file-system';
import { ReplaceAlert } from '../files/replace-alert/replace-alert';
import { Printers, Requests } from '../machine/machine';
import { FileChosen, FileRequest } from '../machine/models';
import { ProgramRequest } from '../machine/types';
import { DesktopSession } from '../session/desktop-session';
import { lastOfKind, permissionWords } from './functions';

/** Shows what programs and the system ask, in the desktop's own dialogs. */
@Component({
  selector: 'app-program-requests',
  imports: [
    ReplaceAlert,
    ReliefPasswordDialog,
    ReliefChoiceDialog,
    ReliefPermissionDialog,
    ReliefPairingDialog,
    ReliefPrintDialog,
    ReliefFileDialog,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './program-requests.html',
})
export class ProgramRequests {
  protected readonly _requests = inject(Requests);
  protected readonly _printers = inject(Printers);
  protected readonly _files = inject(FileSystem);

  readonly #session = inject(DesktopSession);
  /** What is asked now; nothing while the desktop is locked. */
  protected readonly _current = computed(() =>
    this.#session.locked() ? null : this._requests.current(),
  );

  protected readonly _password = this.#lastOf('password');
  /** A new question starts without the last one's name; another try at the same keeps it. */
  readonly #passwordId = computed(() => this._password()?.id ?? null);
  protected readonly _choice = this.#lastOf('choice');
  protected readonly _permission = this.#lastOf('permission');
  protected readonly _pairing = this.#lastOf('pairing');
  protected readonly _print = this.#lastOf('print');
  protected readonly _file = this.#lastOf('file');

  protected readonly _words = computed(() => {
    const request = this._permission();
    return request && permissionWords(request);
  });
  /** Where the program wants to begin, or where the last one was left. */
  protected readonly _folder = linkedSignal<FileRequest | null, string>({
    source: this._file,
    computation: (request, previous) => request?.folder ?? previous?.value ?? DOCUMENTS_ID,
  });
  /** A file that would be written over, while the person thinks about it. */
  protected readonly _replacing = signal<FileChosen | null>(null);

  protected readonly _fileName = linkedSignal(() => this._file()?.name ?? '');

  protected readonly _person = linkedSignal({ source: this.#passwordId, computation: () => '' });
  protected readonly _name = linkedSignal({ source: this.#passwordId, computation: () => '' });

  protected _givePassword(request: number, password: string): void {
    const { people, nameLabel } = this._password() ?? {};
    this._requests.givePassword(request, {
      password,
      person: people?.length ? this._person() || people[0].id : undefined,
      name: nameLabel ? this._name().trim() : undefined,
    });
  }

  protected _onPrinted(request: number, job: PrintJob): void {
    this._printers.preferred.set(job.printer);
    this._requests.print(request, job);
  }

  protected _onOpened({ folder, all }: FileDialogOpen, shown: string): void {
    const fileIn = ({ file, path }: FileDialogFile) => ({ folder, name: file.name, path });
    this.#giveFiles(all.map(fileIn), shown);
  }

  protected _onFolder({ folder, path }: FileDialogFolder): void {
    this.#giveFiles([{ folder, name: '', path }]);
  }

  protected _onSaved({ folder, name, path, replaces }: FileDialogSave, shown: string): void {
    const file = { folder, name, path };
    if (replaces) this._replacing.set(file);
    else this.#giveFiles([file], shown);
  }

  protected _replace(): void {
    const file = this._replacing();
    this._replacing.set(null);
    if (file) this.#giveFiles([file]);
  }

  /** `shown` is the kind of files the dialog was left at; it begins with the first. */
  #giveFiles(files: readonly FileChosen[], shown = ''): void {
    const request = this._file();
    if (!request) return;
    const filter = shown || request.filters?.[0]?.id;
    this._requests.giveFiles(request.id, { files, filter });
  }

  /** The last of each kind stays, so that its dialog keeps its words while it closes. */
  #lastOf<K extends ProgramRequest['kind']>(
    kind: K,
  ): Signal<Extract<ProgramRequest, { kind: K }> | null> {
    return linkedSignal<ProgramRequest | null, Extract<ProgramRequest, { kind: K }> | null>({
      source: () => this._requests.current(),
      computation: (request, previous) => lastOfKind(kind, request, previous?.value ?? null),
    });
  }
}
