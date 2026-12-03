/**
 * Member space platform mini program (member client v1).
 *
 * This ticket only delivers the "My" tab page (pages/mine/index). The app entry keeps
 * the shared session bootstrap minimal: the tab bar badge store is the single place that
 * mirrors the "my publishing" pending count into the tab bar.
 */
import { tabBarStore } from './store/tabbar';

App({
  globalData: {
    /** Last published "my publishing" pending count, mirrored into the tab bar badge. */
    minePublishBadge: 0,
  },

  onLaunch() {
    tabBarStore.setAdapter({
      setBadge: (index: number, text: string) => {
        // An empty text means "no badge": setTabBarBadge('') would leave a red dot on
        // the tab, so the badge has to be removed instead.
        if (text === '') {
          wx.removeTabBarBadge({ index });
        } else {
          wx.setTabBarBadge({ index, text });
        }
        this.globalData.minePublishBadge = text === '' ? 0 : Number(text);
      },
    });
  },
});
