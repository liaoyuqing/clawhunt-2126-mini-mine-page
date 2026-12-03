import { describe, expect, it } from 'vitest';
import { mockProfile, mockSummary } from '../../miniprogram/mock/mine-data';
import { deriveMineView, publishBadgeCount } from '../../miniprogram/utils/mine-view';
import { TabBarStore } from '../../miniprogram/store/tabbar';
import {
  MINE_TAB_INDEX,
  badgeText,
  isBadgeInSync,
  mineBadgeText,
} from '../../miniprogram/utils/tabbar-badge';

/**
 * Negative control (reverse comparison) of AC3.
 *
 * The positive suite proves that the tab bar badge matches the reviewing + rejected
 * count of my publishing. That check is only meaningful if it can actually go red, so
 * this suite breaks the implementation on purpose and asserts that the same check
 * fails. Run it with:
 *   node scripts/negative-control.mjs
 */
describe('AC3 negative control: the consistency check can go red', () => {
  it('baseline: the shipped implementation is consistent', () => {
    const summary = mockSummary('verified_admin');
    const store = new TabBarStore();
    store.setBadge(MINE_TAB_INDEX, mineBadgeText(summary));
    expect(isBadgeInSync(publishBadgeCount(summary), store.getBadge(MINE_TAB_INDEX))).toBe(true);
  });

  it('broken badge (only the reviewing count) is detected as inconsistent', () => {
    const summary = mockSummary('verified_admin');
    const brokenBadge = badgeText(summary.pendingPublishCount);
    // The broken implementation drops the rejected count, so the two values differ.
    expect(brokenBadge).not.toBe(mineBadgeText(summary));
    expect(isBadgeInSync(publishBadgeCount(summary), brokenBadge)).toBe(false);
  });

  it('a page that forgets to write the badge is detected as inconsistent', () => {
    const summary = mockSummary('verified_admin');
    const store = new TabBarStore();
    // The bug: the page never writes the badge into the tab bar store.
    expect(store.getBadge(MINE_TAB_INDEX)).toBe('');
    expect(isBadgeInSync(publishBadgeCount(summary), store.getBadge(MINE_TAB_INDEX))).toBe(false);
  });

  it('a stale badge from a previous refresh is detected as inconsistent', () => {
    const summary = mockSummary('verified_admin');
    const store = new TabBarStore();
    store.setBadge(MINE_TAB_INDEX, badgeText(mockSummary('unverified').pendingPublishCount));
    expect(isBadgeInSync(publishBadgeCount(summary), store.getBadge(MINE_TAB_INDEX))).toBe(false);
  });
});

/**
 * Negative control of AC1: a certification state that shows the wrong badge has to be
 * detected by the view derivation.
 */
describe('AC1 negative control: the badge label follows the certification state', () => {
  it('a wrong hard coded label does not match the certification state', () => {
    const profile = mockProfile('pending') as NonNullable<ReturnType<typeof mockProfile>>;
    const view = deriveMineView(profile, mockSummary('pending'));
    expect(view.certificationLabel).toBe('审核中');
    // The wrong implementation always showed "certified".
    expect(view.certificationLabel).not.toBe('已认证');
    expect(view.showCertifyButton).toBe(false);
  });

  it('a broken enterprise card visibility is detected', () => {
    const profile = mockProfile('verified_admin') as NonNullable<ReturnType<typeof mockProfile>>;
    const view = deriveMineView(profile, mockSummary('verified_admin'));
    expect(view.showEnterpriseCard).toBe(true);
    // The wrong implementation hid the enterprise card for ordinary members as well.
    const memberProfile = mockProfile('verified_member') as NonNullable<ReturnType<typeof mockProfile>>;
    expect(deriveMineView(memberProfile, mockSummary('verified_member')).showEnterpriseCard).toBe(true);
  });
});

