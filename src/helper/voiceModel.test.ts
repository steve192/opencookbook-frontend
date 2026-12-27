import {beforeEach, describe, expect, it, vi} from 'vitest';
import {installVoiceModel, isVoiceModelInstalled} from './voiceModel';

const {files, download, unzip, renewTokens} = vi.hoisted(() => ({
  files: new Set<string>(),
  download: vi.fn(),
  unzip: vi.fn(),
  renewTokens: vi.fn(async () => undefined),
}));

vi.mock('expo-file-system', () => {
  class Entry {
    uri: string;
    constructor(...parts: (string | Entry)[]) {
      this.uri = parts.map((part) => part instanceof Entry ? part.uri : part).join('/');
    }
    get exists() {
      return files.has(this.uri);
    }
  }
  const under = (directory: string) => [...files].filter((file) => file === directory || file.startsWith(`${directory}/`));
  class Directory extends Entry {
    create() {
      files.add(this.uri);
    }
    list() {
      return under(this.uri).filter((file) => file.split('/').length === this.uri.split('/').length + 1).map((file) => new Directory(file));
    }
    async move(target: Directory) {
      under(this.uri).forEach((file) => {
        files.delete(file);
        files.add(file.replace(this.uri, target.uri));
      });
    }
    delete() {
      under(this.uri).forEach((file) => files.delete(file));
    }
  }
  class File extends Entry {
    static downloadFileAsync = download;
  }
  return {Directory, File, Paths: {document: 'documents', cache: 'cache'}};
});
vi.mock('../api/client', () => ({
  apiLevelHeader: {'CookPal-Api-Level': '7'},
  apiUrl: async (path: string) => `https://cookpal.example.com/api/v1${path}`,
  bearer: (token: string) => ({Authorization: `Bearer ${token}`}),
}));
vi.mock('../api/session', () => ({renewTokens, currentAccessToken: async () => renewTokens.mock.calls.length > 0 ? 'fresh' : 'expired'}));
vi.mock('../../modules/voice-control', () => ({unzip}));

const install = (signal = new AbortController().signal, onProgress: (progress: number) => void = () => undefined) =>
  installVoiceModel('de', onProgress, signal);

describe('installVoiceModel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    files.clear();
    download.mockResolvedValue(undefined);
    unzip.mockImplementation(async (_archive: string, directory: string) => {
      files.add(directory).add(`${directory}/vosk-model-de`).add(`${directory}/vosk-model-de/graph`);
    });
  });

  it('gets the model from the own server with a fresh token, and leaves only the model', async () => {
    download.mockImplementation(async (_url, _file, {onProgress}) => onProgress({bytesWritten: 1, totalBytes: 4}));
    const onProgress = vi.fn();
    await install(undefined, onProgress);
    expect(download).toHaveBeenCalledExactlyOnceWith('https://cookpal.example.com/api/v1/voice-models/de', expect.anything(),
        expect.objectContaining({headers: {'CookPal-Api-Level': '7', 'Authorization': 'Bearer fresh'}}));
    expect(onProgress).toHaveBeenCalledExactlyOnceWith(0.25);
    expect(isVoiceModelInstalled('de')).toBe(true);
    expect([...files].sort()).toEqual(['documents/voice', 'documents/voice/de', 'documents/voice/de/graph']);
  });

  it('leaves nothing behind when the download fails', async () => {
    download.mockRejectedValueOnce(new Error('unavailable'));
    await expect(install()).rejects.toThrow('unavailable');
    expect(files.size).toBe(0);
  });

  it('installs nothing when called off while unpacking', async () => {
    const attempt = new AbortController();
    unzip.mockImplementationOnce(async () => attempt.abort());
    await expect(install(attempt.signal)).rejects.toThrow();
    expect(files.size).toBe(0);
  });

  it('keeps the model another screen installed meanwhile', async () => {
    download.mockImplementationOnce(async () => files.add('documents/voice/de'));
    await install();
    expect([...files]).toEqual(['documents/voice/de']);
  });
});
