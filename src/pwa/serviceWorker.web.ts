import {Workbox} from 'workbox-window';
import {isGoogleReturnPending} from '../helper/googleSignIn.web';
import {BASE_PATH} from '../navigation/basePath';

const SCOPE = `${BASE_PATH}/`;

// Another tab's running request can hold the new worker back; the app then stays in the old version.
const TAKEOVER_TIMEOUT = 3000;

// sw.js only exists in a production export (build-web); the dev server answers unknown paths with
// index.html, which registering as a worker fails on.
const workerExists = async () => {
  const response = await fetch(`${BASE_PATH}/sw.js`, {method: 'HEAD'});
  return response.ok && (response.headers.get('content-type') ?? '').includes('javascript');
};

const takeOver = (worker: ServiceWorker) => new Promise<boolean>((resolve) => {
  navigator.serviceWorker.addEventListener('controllerchange', () => resolve(true), {once: true});
  setTimeout(() => resolve(false), TAKEOVER_TIMEOUT);
  worker.postMessage({type: 'SKIP_WAITING'});
});

const switchTo = async (worker: ServiceWorker) => {
  if (await takeOver(worker)) {
    window.location.reload();
    // Keeps the old version from going on until the page is gone.
    await new Promise(() => {});
  }
};

/**
 * Switches to a version downloaded during an earlier visit. Has to finish before the app sends its
 * first request: a reload while the session is renewed would sign the reader out.
 */
export const startInNewestVersion = async () => {
  const registration = await navigator.serviceWorker?.getRegistration(SCOPE).catch(() => undefined);
  // Google's answer is already taken out of the address, so a reload would lose the sign in.
  if (!registration?.waiting || isGoogleReturnPending()) {
    return;
  }
  await switchTo(registration.waiting);
};

/**
 * Registers the service worker. A new version waits for the next start or until the reader agrees
 * to reload, so nothing reloads in the middle of an edit.
 *
 * @param {Function} onUpdateWaiting offered a way to switch to the new version and reload
 */
export const registerServiceWorker = async (onUpdateWaiting: (reload: () => void) => void) => {
  if (!('serviceWorker' in navigator) || !await workerExists()) {
    return;
  }
  const workbox = new Workbox(`${BASE_PATH}/sw.js`, {scope: SCOPE});
  workbox.addEventListener('waiting', ({sw}) => onUpdateWaiting(() => sw && switchTo(sw)));
  await workbox.register();
};
