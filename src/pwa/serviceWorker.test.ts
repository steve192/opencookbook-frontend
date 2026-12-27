import {afterEach, beforeEach, expect, test, vi} from 'vitest';

const google = vi.hoisted(() => ({pending: false}));
vi.mock('../helper/googleSignIn.web', () => ({isGoogleReturnPending: () => google.pending}));
vi.mock('../navigation/basePath', () => ({BASE_PATH: '/app'}));

import {startInNewestVersion} from './serviceWorker.web';

const reload = vi.fn();
const waiting = {postMessage: vi.fn()};
const getRegistration = vi.fn();
let container: EventTarget;

beforeEach(() => {
  vi.useFakeTimers();
  google.pending = false;
  getRegistration.mockResolvedValue({waiting});
  container = Object.assign(new EventTarget(), {getRegistration});
  vi.stubGlobal('navigator', {serviceWorker: container});
  vi.stubGlobal('window', {location: {reload}});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test('reloads into a version that was already downloaded, without starting the old one', async () => {
  waiting.postMessage.mockImplementationOnce(() => container.dispatchEvent(new Event('controllerchange')));
  const started = vi.fn();
  startInNewestVersion().then(started);
  await vi.advanceTimersByTimeAsync(10_000);

  expect(getRegistration).toHaveBeenCalledWith('/app/');
  expect(waiting.postMessage).toHaveBeenCalledWith({type: 'SKIP_WAITING'});
  expect(reload).toHaveBeenCalledOnce();
  expect(started).not.toHaveBeenCalled();
});

test('starts the old version if the new one does not take over, and never reloads later', async () => {
  const started = vi.fn();
  startInNewestVersion().then(started);
  await vi.advanceTimersByTimeAsync(10_000);
  container.dispatchEvent(new Event('controllerchange'));
  await vi.advanceTimersByTimeAsync(0);

  expect(started).toHaveBeenCalledOnce();
  expect(reload).not.toHaveBeenCalled();
});

test('does not lose a Google sign in to the switch', async () => {
  google.pending = true;
  const started = vi.fn();
  startInNewestVersion().then(started);
  await vi.advanceTimersByTimeAsync(0);

  expect(started).toHaveBeenCalledOnce();
  expect(waiting.postMessage).not.toHaveBeenCalled();
});

test.each([
  ['nothing is waiting', () => Promise.resolve({waiting: null})],
  ['nothing is registered', () => Promise.resolve(undefined)],
  ['the browser refuses service workers', () => Promise.reject(new Error('refused'))],
])('just starts when %s', async (_case, answer) => {
  getRegistration.mockImplementation(answer);
  await startInNewestVersion();

  expect(reload).not.toHaveBeenCalled();
});

test('just starts in a browser without service workers', async () => {
  vi.stubGlobal('navigator', {});
  await startInNewestVersion();

  expect(reload).not.toHaveBeenCalled();
});
