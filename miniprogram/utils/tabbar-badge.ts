/**
 * Tab bar badge helpers.
 *
 * The "my publishing" pending count has to be mirrored into the tab bar badge of the
 * "My" tab, so the badge logic lives in a dedicated module that both the page and the
 * unit tests can use.
 */
import type { ResourceSummary } from '../types/mine';
import { publishBadgeCount } from './mine-view';

/** Index of the "My" tab inside app.json tabBar.list. */
export const MINE_TAB_INDEX = 1;

/** Index of the "Home" tab inside app.json tabBar.list. */
export const HOME_TAB_INDEX = 0;

/** Minimal adapter over the platform tab bar badge API. */
export interface TabBarBadgeAdapter {
  /** Write a badge onto the tab at the given index; an empty text removes the badge. */
  setBadge(index: number, text: string): void;
}

/**
 * Text written into the tab bar badge.
 *
 * An empty string removes the badge, which is what the platform expects for a zero count.
 */
export function badgeText(count: number): string {
  return count > 0 ? String(count) : '';
}

/** Number encoded by a badge text; an empty text means zero. */
export function badgeCount(text: string): number {
  if (!text) {
    return 0;
  }
  const parsed = Number(text);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Check whether the badge shown in the tab bar matches the expected pending count.
 *
 * @param expected expected pending count (reviewing + rejected)
 * @param appliedText badge text currently written into the tab bar
 */
export function isBadgeInSync(expected: number, appliedText: string): boolean {
  return badgeCount(appliedText) === expected;
}

/**
 * Compute the badge text of the "My" tab from the resource summary.
 */
export function mineBadgeText(summary: ResourceSummary): string {
  return badgeText(publishBadgeCount(summary));
}

