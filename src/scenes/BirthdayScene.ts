import Phaser from 'phaser';
import { BIRTHDAY, birthdayLevel } from '../config/birthday';
import { VIEW } from '../config/game';
import type { CoinDef } from '../config/levels';
import { SKINS, type SkinId } from '../config/skins';
import { buildBackdrop } from '../systems/Backdrop';
import { buyBirthdayHat, loadSave } from '../systems/SaveSystem';
import { play } from '../systems/SoundSystem';
import { addBirthdayHat } from './ExpansionArt';

type BirthdayCard = { levelId: number } & (
  | { card: 'greeting'; lives: number; cakeSpot: CoinDef }
  | { card: 'shop'; cakeSpot: CoinDef }
  | { card: 'loss' }
);

const CENTRE = VIEW.width / 2;

export class BirthdayScene extends Phaser.Scene {
  private leaving = false;

  constructor() {
    super('Birthday');
  }

  create(data: BirthdayCard): void {
    this.leaving = false;
    buildBackdrop(this, birthdayLevel(BIRTHDAY.bossStage));

    const restartOrigin = () => this.go('Game', { levelId: data.levelId, returningFromBirthday: true });
    if (data.card === 'shop') {
      this.showShop(() => this.go('Game', {
        levelId: data.levelId, cakeSpot: data.cakeSpot, returningFromBirthday: true,
      }), restartOrigin);
      return;
    }

    // placeholder: not Henry's number (greeting and loss card geometry)
    const greeting = data.card === 'greeting';
    this.add.rectangle(CENTRE, 360, 720, 450, 0x372348, 0.97).setStrokeStyle(4, 0xffcf70);
    this.label(CENTRE, 220, greeting ? 'HAPPY BIRTHDAY, TOM!' : 'OUT OF LIVES', 46);
    this.add.image(CENTRE, 325, greeting ? 'birthday-cake' : 'birthday-hat').setScale(2.5);
    this.label(CENTRE, 414, greeting ? 'Two party courses and one giant cake.' : 'Back to the start with fresh lives.', 22);
    const next = greeting
      ? () => this.go('Game', {
          levelId: data.levelId, cakeSpot: data.cakeSpot, birthday: { stage: 0, lives: data.lives, coins: 0 },
        })
      : restartOrigin;
    this.button(CENTRE, 501, 300, 62, 'CONTINUE (ENTER)', next);
    this.input.keyboard!.on('keydown-ENTER', (event: KeyboardEvent) => { if (!event.repeat) next(); });
    if (!greeting) {
      this.input.keyboard!.on('keydown-SPACE', next);
      this.input.keyboard!.on('keydown-ESC', restartOrigin);
      this.time.delayedCall(1600, restartOrigin); // placeholder: not Henry's number (same wait as the hole)
    }
  }

  // placeholder: not Henry's number (shop grid, controls and pause card geometry)
  private showShop(done: () => void, restart: () => void): void {
    const skins = Object.keys(SKINS) as SkinId[];
    const columns = 3;
    let save = loadSave();
    let selected = 0;
    let pause: Phaser.GameObjects.Container | undefined;
    let confirmation: Phaser.Time.TimerEvent | undefined;
    const inputAfter = this.time.startTime + BIRTHDAY.shopInputDelayMs;
    const acceptsInput = () => this.time.now >= inputAfter && !this.leaving;

    this.add.rectangle(CENTRE, 360, 1160, 680, 0x30203f, 0.97).setStrokeStyle(4, 0xffcf70);
    this.label(CENTRE, 62, 'BIRTHDAY SHOP', 42);
    const bank = this.label(CENTRE, 108, '', 22);
    this.label(CENTRE, 140, 'Tap a skin twice to buy, or select with arrows and press Space twice.', 19);
    const message = this.label(CENTRE, 549, '', 21);
    const rows = skins.map((skin, i) => {
      const x = 270 + (i % columns) * 370;
      const y = 200 + Math.floor(i / columns) * 92;
      const bg = this.add.rectangle(x, y, 348, 82, 0x50345e).setInteractive({ useHandCursor: true });
      const preview = this.add.image(x - 139, y + 31, `${skin}-idle`).setOrigin(0.5, 1).setScale(0.73);
      addBirthdayHat(preview);
      this.label(x + 20, y - 14, SKINS[skin].label, 20);
      const price = this.label(x + 20, y + 15, '', 18);
      bg.on('pointerdown', () => select(i));
      return { bg, price };
    });

    const refresh = () => {
      bank.setText(`Bank: ${save.totalCoins} coins`);
      rows.forEach(({ bg, price }, i) => {
        bg.setStrokeStyle(2, i === selected ? 0xffda82 : 0x825597);
        const owned = save.partyHats.includes(skins[i]);
        price.setText(owned ? 'Hat owned' : `${BIRTHDAY.price} coins`).setColor(owned ? '#89e9b0' : '#ffe09c');
      });
    };
    const clearConfirmation = () => {
      confirmation?.remove();
      confirmation = undefined;
      message.setText('');
    };
    const select = (i: number) => {
      if (!acceptsInput() || pause) return;
      const confirmed = i === selected && confirmation !== undefined;
      clearConfirmation();
      selected = i;
      if (!confirmed) {
        message.setText(save.partyHats.includes(skins[i]) ? 'You already own this hat.'
          : `Tap again to buy — ${BIRTHDAY.price} coins`);
        confirmation = this.time.delayedCall(BIRTHDAY.shopConfirmMs, clearConfirmation);
        refresh();
        return;
      }
      const skin = skins[selected];
      const result = buyBirthdayHat(skin);
      save = result ?? loadSave();
      message.setText(result ? `${SKINS[skin].label} and hat are yours!`
        : save.partyHats.includes(skin) ? 'You already own this hat.' : 'You need more coins.');
      if (result) play('power');
      refresh();
    };
    const move = (step: number) => {
      if (!acceptsInput() || pause) return;
      clearConfirmation();
      selected = Phaser.Math.Wrap(selected + step, 0, skins.length);
      refresh();
    };

    const leave = () => this.go('Menu');
    const togglePause = () => {
      if (!acceptsInput()) return;
      clearConfirmation();
      if (pause) {
        pause.destroy(true);
        pause = undefined;
        return;
      }
      const veil = this.add.rectangle(CENTRE, 360, VIEW.width, VIEW.height, 0x130d21, 0.9)
        .setInteractive();
      pause = this.add.container(0, 0, [
        veil,
        this.label(CENTRE, 255, 'PAUSED', 48),
        this.label(CENTRE, 313, 'Restart returns you to the start of the level.', 21),
        ...this.button(CENTRE - 224, 405, 200, 64, 'RESUME', togglePause),
        ...this.button(CENTRE, 405, 200, 64, 'RESTART', restart),
        ...this.button(CENTRE + 224, 405, 200, 64, 'MENU', leave),
      ]).setDepth(10);
    };

    const finish = () => { if (acceptsInput() && !pause) done(); };
    this.button(CENTRE - 170, 624, 274, 64, 'DONE (ENTER)', finish);
    this.button(CENTRE + 170, 624, 274, 64, 'PAUSE (ESC)', togglePause);
    const kb = this.input.keyboard!;
    kb.addCapture([Phaser.Input.Keyboard.KeyCodes.SPACE, Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN, Phaser.Input.Keyboard.KeyCodes.LEFT, Phaser.Input.Keyboard.KeyCodes.RIGHT]);
    kb.on('keydown-LEFT', () => move(-1));
    kb.on('keydown-RIGHT', () => move(1));
    kb.on('keydown-UP', () => move(-columns));
    kb.on('keydown-DOWN', () => move(columns));
    kb.on('keydown-ENTER', (event: KeyboardEvent) => { if (!event.repeat) finish(); });
    kb.on('keydown-SPACE', (event: KeyboardEvent) => { if (!event.repeat) select(selected); });
    kb.on('keydown-ESC', (event: KeyboardEvent) => { if (!event.repeat) togglePause(); });
    kb.on('keydown-Q', () => { if (acceptsInput() && pause) leave(); });
    kb.on('keydown-R', (event: KeyboardEvent) => {
      if (acceptsInput() && !event.repeat && event.shiftKey && !event.ctrlKey && !event.metaKey) restart();
    });
    refresh();
  }

  private label(x: number, y: number, value: string, size: number): Phaser.GameObjects.Text {
    return this.add.text(x, y, value, { fontFamily: 'monospace', fontSize: `${size}px`, color: '#fff2d5' })
      .setOrigin(0.5);
  }

  private button(x: number, y: number, w: number, h: number, value: string, action: () => void) {
    const bg = this.add.rectangle(x, y, w, h, 0x664179).setStrokeStyle(2, 0xffcf70)
      .setInteractive({ useHandCursor: true }).on('pointerdown', action);
    return [bg, this.label(x, y, value, 22)];
  }

  private go(scene: string, data?: object): void {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start(scene, data);
  }
}
