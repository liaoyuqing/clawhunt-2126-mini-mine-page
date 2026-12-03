/**
 * Route table of the member mini program.
 *
 * Kept in one module so that the page, the sub pages and the unit tests all agree on
 * the exact navigation targets.
 */
export const ROUTES = {
  /** Certification entry, reached from the "go certify" button. */
  auth: '/pkg-member/auth/index',
  /** My publishing list. */
  posts: '/pkg-member/posts/index',
  /** My connections list. */
  connections: '/pkg-member/connections/index',
  /** Personal profile page. */
  profile: '/pkg-member/profile/index',
  /** Enterprise profile page; the mode query selects edit or read-only. */
  enterprise: '/pkg-member/enterprise/index',
} as const;

/** Enterprise profile page mode. */
export type EnterpriseMode = 'edit' | 'readonly';

/**
 * Route of the enterprise profile entry.
 *
 * Enterprise admins enter the editable page, ordinary members enter the read-only page.
 */
export function enterpriseRoute(role: 'admin' | 'member'): string {
  const mode: EnterpriseMode = role === 'admin' ? 'edit' : 'readonly';
  return ROUTES.enterprise + '?mode=' + mode;
}

