/**
 * Session store of the demo.
 *
 * Holds the demo scenario and the id of the member that is currently logged in, so that
 * the certification page can act on the same member as the My page.
 */
import type { MineScenario } from '../types/mine';

export class SessionStore {
  private scenario: MineScenario = 'verified_admin';

  private userId = '';

  /** Current demo scenario. */
  getScenario(): MineScenario {
    return this.scenario;
  }

  /** Set the current demo scenario. */
  setScenario(scenario: MineScenario): void {
    this.scenario = scenario;
  }

  /** Id of the member that is currently logged in. */
  getUserId(): string {
    return this.userId;
  }

  /** Set the id of the member that is currently logged in. */
  setUserId(userId: string): void {
    this.userId = userId;
  }

  /** Forget the logged in member (guest state). */
  clear(): void {
    this.userId = '';
  }
}

/** Application wide session store instance. */
export const sessionStore = new SessionStore();

