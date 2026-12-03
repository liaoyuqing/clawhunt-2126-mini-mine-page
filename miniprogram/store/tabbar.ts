/**
 * Tab bar badge store.
 *
 * The page never talks to the platform tab bar API directly: it writes the pending count
 * into this store, and the store forwards it to the platform through an adapter. The
 * store therefore keeps the last written badge, which is what the consistency check
 * compares against the expected pending count.
 */
import type { TabBarBadgeAdapter } from '../utils/tabbar-badge';

export class TabBarStore {
  private adapter: TabBarBadgeAdapter | null = null;

  private readonly badges = new Map<number, string>();

  /** Bind the platform adapter; called once from the app entry. */
  setAdapter(adapter: TabBarBadgeAdapter): void {
    this.adapter = adapter;
  }

  /** Write a badge onto the tab at the given index. */
  setBadge(index: number, text: string): void {
    this.badges.set(index, text);
    if (this.adapter) {
      this.adapter.setBadge(index, text);
    }
  }

  /** Remove the badge of the tab at the given index. */
  removeBadge(index: number): void {
    this.setBadge(index, '');
  }

  /** Badge text currently stored for the tab at the given index. */
  getBadge(index: number): string {
    return this.badges.has(index) ? this.badges.get(index) as string : '';
  }

  /** Number encoded by the stored badge of the tab at the given index. */
  getBadgeCount(index: number): number {
    const text = this.getBadge(index);
    const parsed = Number(text);
    return text && Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
}

/** Application wide tab bar store instance. */
export const tabBarStore = new TabBarStore();

