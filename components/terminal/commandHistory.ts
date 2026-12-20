/** Up / Down command history for the portfolio terminal. */
export class CommandHistory {
  private items: string[] = [];
  private index = -1;
  private draft = "";

  push(cmd: string) {
    if (!cmd) return;
    if (this.items[this.items.length - 1] !== cmd) this.items.push(cmd);
    if (this.items.length > 50) this.items.shift();
    this.index = -1;
    this.draft = "";
  }

  up(current: string): string {
    if (!this.items.length) return current;
    if (this.index === -1) {
      this.draft = current;
      this.index = this.items.length - 1;
    } else if (this.index > 0) this.index--;
    return this.items[this.index];
  }

  down(): string {
    if (this.index === -1) return this.draft;
    if (this.index < this.items.length - 1) {
      this.index++;
      return this.items[this.index];
    }
    this.index = -1;
    return this.draft;
  }
}
