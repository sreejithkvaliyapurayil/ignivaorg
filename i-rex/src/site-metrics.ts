import { firebaseApp } from './account';

const isLiveWebsite = ['www.ignivagroup.com', 'ignivagroup.com'].includes(location.hostname);
const app = firebaseApp;

if (isLiveWebsite && app) {
  const analytics = import('firebase/analytics').then(async sdk => {
    if (!await sdk.isSupported()) return undefined;

    const instance = sdk.initializeAnalytics(app, {
      config: {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      },
    });
    sdk.logEvent(instance, 'irex_site_open');
    return { instance, logEvent: sdk.logEvent };
  }).catch(() => undefined);

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element) || !event.target.closest('a[href="#iphone"]')) return;
    void analytics.then(client => {
      if (client) client.logEvent(client.instance, 'iphone_install_link_click');
    });
  });
}
