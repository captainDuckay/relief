import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ReliefCard, ReliefFabMenu, ReliefListItem, ReliefNavDrawer } from '../../../../lib/relief';
import { HERO_SCENE } from '../constants';
import { wait } from '../functions';
import { HeroScene } from '../models';
import { ScriptedPointer } from '../scripted-pointer/scripted-pointer';
import { MAILBOXES, MAIL_ADDS } from './constants';
import { lettersIn } from './functions';

@Component({
  selector: 'app-mail-scene',
  imports: [ReliefCard, ReliefFabMenu, ReliefListItem, ReliefNavDrawer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: HERO_SCENE, useExisting: MailScene }],
  templateUrl: './mail-scene.html',
  styleUrl: './mail-scene.css',
})
export class MailScene implements HeroScene {
  readonly id = 'mail';

  protected readonly _mailboxes = MAILBOXES;
  protected readonly _adds = MAIL_ADDS;
  protected readonly _mailbox = signal('inbox');
  protected readonly _fabOpen = signal(false);
  readonly #drafted = signal(false);
  protected readonly _letters = computed(() => lettersIn(this._mailbox(), this.#drafted()));

  prime(pointer: ScriptedPointer): void {
    pointer.place(pointer.find('.mail-list'), 0.5, 0.3);
  }

  async play(pointer: ScriptedPointer): Promise<void> {
    this._mailbox.set('inbox');
    this.#drafted.set(false);
    this._fabOpen.set(false);
    await wait(400);
    const starred = pointer.findAll('[rl-nav-drawer] .row')[1];
    await pointer.moveTo(starred, 0.35, 0.5, 1300);
    await wait(250);
    await pointer.click(starred);
    starred.click();
    await wait(1000);
    const fab = pointer.find('rl-fab-menu .fab');
    await pointer.moveTo(fab, 0.5, 0.5, 1300);
    await pointer.click(fab);
    fab.click();
    await wait(700);
    const [plane, note, alarm] = pointer.findAll('rl-fab-menu .item');
    if (!plane) return;
    await pointer.moveTo(alarm, 0.6, 0.5, 600);
    await pointer.moveTo(note, 0.6, 0.5, 450);
    await pointer.moveTo(plane, 0.6, 0.5, 450);
    await wait(300);
    await pointer.click(plane);
    plane.click();
    this.#drafted.set(true);
  }
}
