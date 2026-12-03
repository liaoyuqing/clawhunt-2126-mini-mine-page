import { describe, expect, it } from 'vitest';
import { mockSummary } from '../miniprogram/mock/mine-data';
import { TabBarStore } from '../miniprogram/store/tabbar';
import {
  MINE_TAB_INDEX,
  badgeCount,
  badgeText,
  isBadgeInSync,
  mineBadgeText,
} from '../miniprogram/utils/tabbar-badge';

/**
 * AC3: the pending count of my publishing has to be written into the tab bar badge of
 * the "My" tab, and the badge has to match the count shown on the entry.
 */
describe('AC3 tab bar badge', () => {
  it('writes the sum of reviewing and rejected into the my tab', () => {
    const summary = mockSummary('verified_admin');
    expect(mineBadgeText(summary)).toBe('3');
    expect(mineBadgeText(summary)).toBe(String(summary.pendingPublishCount + summary.rejectedPublishCount));
  });

  it('removes the badge when the pending count is zero', () => {
    expect(mineBadgeText(mockSummary('unverified'))).toBe('');
    expect(badgeText(0)).toBe('');
  });

  it('the badge count equals the entry badge count', () => {
    const summary = mockSummary('verified_member');
    const store = new TabBarStore();
    store.setBadge(MINE_TAB_INDEX, mineBadgeText(summary));
    expect(store.getBadgeCount(MINE_TAB_INDEX)).toBe(summary.pendingPublishCount + summary.rejectedPublishCount);
    expect(isBadgeInSync(summary.pendingPublishCount + summary.rejectedPublishCount, store.getBadge(MINE_TAB_INDEX))).toBe(true);
  });

  it('the store forwards the badge to the platform adapter', () => {
    const calls: Array<{ index: number; text: string }> = [];
    const store = new TabBarStore();
    store.setAdapter({
      setBadge: (index, text) => {
        calls.push({ index, text });
      },
    });
    store.setBadge(MINE_TAB_INDEX, '3');
    store.removeBadge(MINE_TAB_INDEX);
    expect(calls).toEqual([
      { index: MINE_TAB_INDEX, text: '3' },
      { index: MINE_TAB_INDEX, text: '' },
    ]);
  });

  it('parses a badge text back into a count', () => {
    expect(badgeCount('7')).toBe(7);
    expect(badgeCount('')).toBe(0);
    expect(badgeCount('0')).toBe(0);
  });
});

