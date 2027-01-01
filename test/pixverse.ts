import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { SogniClient } from '@sogni-ai/sogni-intelligence-client';
import { IExecuteFunctions, NodeHelpers, INodeParameters } from 'n8n-workflow';
import { Sogni } from '../nodes/Sogni/Sogni.node';
import { isVideoModelCandidate } from '../nodes/Sogni/videoModelUtils';

const model = 'pixverse-v7';
const node = new Sogni();
const defaults = (operation: string, inputs: INodeParameters) =>
  NodeHelpers.getNodeParameters(
    node.description.properties,
    { resource: 'video', operation, videoModelId: model, videoPositivePrompt: 'Birds fly', ...inputs },
    true,
    false,
    null,
    null,
  ) as INodeParameters;

test('video catalog uses declared media even with ambiguous model text', () => {
  const video = { id: 'opaque', media: 'video' };
  const image = { id: 'still', media: 'image', name: 'Motion video' };
  assert.ok(isVideoModelCandidate(video));
  assert.ok(!isVideoModelCandidate(image));
  assert.ok(isVideoModelCandidate({ id: model }));
});

function fixture(
  t: test.TestContext,
  credentials: Record<string, string> = { authType: 'apiKey', apiKey: 'fixture' },
) {
  const logins: string[][] = [];
  const estimates: Record<string, unknown>[] = [];
  const renders: Record<string, unknown>[] = [];
  const projects = Object.assign(new EventEmitter(), {
    waitForModels: async () => [],
    async estimateVideoCost(p: Record<string, unknown>) {
      estimates.push(p);
      return { spark: '5' };
    },
    async create(p: Record<string, unknown>) {
      renders.push(p);
      return Object.assign(new EventEmitter(), {
        id: 'fixture',
        jobs: [],
        status: 'completed',
        waitForCompletion: async () => ['https://fixture.invalid/video.mp4'],
      });
    },
  });
  t.mock.method(SogniClient, 'createInstance', async () => ({
    projects,
    chat: new EventEmitter(),
    dispose() {},
    account: { login: async (...args: string[]) => logins.push(args), logout: async () => {} },
  }));
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, 'https://fixture.invalid/video.mp4');
    return new Response('video', { headers: { 'content-type': 'video/mp4' } });
  });
  async function run(operation: string, inputs: INodeParameters = {}) {
    const params = defaults(operation, inputs);
    const context = {
      getInputData: () => [{ json: {} }],
      getNode: () => ({ name: 'Sogni' }),
      getCredentials: async () => credentials,
      continueOnFail: () => false,
      getNodeParameter: (key: string, _: number, fallback: unknown) => params[key] ?? fallback,
      helpers: {
        getBinaryDataBuffer: async () => Buffer.from('photo'),
        prepareBinaryData: async (data: Buffer, fileName: string, mimeType: string) => ({
          data: data.toString(),
          fileName,
          mimeType,
        }),
      },
    };
    const [[output]] = await node.execute.call(context as unknown as IExecuteFunctions);
    return output;
  }
  return { run, renders, estimates, logins };
}

test('PixVerse defaults match at both SDK boundaries', async (t) => {
  const { run, renders, estimates } = fixture(t);
  const params = defaults('estimateCost', {});
  assert.equal(params.videoEstimateSteps, undefined);
  assert.equal(defaults('generate', {}).videoAdditionalFields, undefined);
  await run('estimateCost');
  await run('generate', { pixverseDownloadVideos: false });
  for (const p of [estimates[0], renders[0]]) {
    assert.deepEqual(
      [p.width, p.height, p.fps, p.duration, p.numberOfMedia, p.tokenType],
      [1280, 720, 24, 5, 1, 'spark'],
    );
    for (const k of ['steps', 'frames', 'guidance', 'sampler', 'negativePrompt', 'referenceTaskType'])
      assert.ok(!(k in p));
  }
  assert.equal(renders[0].generateAudio, true);
  assert.equal(renders[0].seed, 0);
  assert.equal(renders[0].disableNSFWFilter, false);
  assert.equal(renders[0].modelId, model);
  assert.equal(estimates[0].model, model);
});

test('PixVerse Fusion keeps ordered URLs, native 2K, sound off and one rounded input total', async (t) => {
  const { run, renders, estimates } = fixture(t);
  const images = Array.from({ length: 30 }, (_, i) => 'https://example.org/' + i);
  const inputs = {
    pixverseReferenceImageUrls: JSON.stringify(images),
    pixverseReferenceVideos: JSON.stringify([
      { url: images[2], seconds: 3.1 },
      { url: images[1], seconds: 3.2 },
    ]),
    pixverseReferenceAudios: JSON.stringify([{ url: images[3], seconds: 30 }]),
    pixverseGenerateAudio: false,
    pixverseSeed: 2147483647,
    pixverseRatio: '2:3',
    pixverseResolution: 1440,
    pixverseDuration: 60,
    pixverseDownloadVideos: false,
    videoPositivePrompt: '@Image30, @Video2. @Audio1',
  };
  await run('estimateCost', inputs);
  const out = await run('generate', inputs);
  const [price] = estimates;
  const [sent] = renders;
  for (const p of [price, sent])
    assert.deepEqual([p.width, p.height, p.duration, p.fps], [1600, 2400, 60, 24]);
  assert.deepEqual(
    [
      price.referenceImageCount,
      price.referenceVideoCount,
      price.hasVideoInput,
      price.referenceVideoDurationSeconds,
    ],
    [30, 2, true, 7],
  );
  assert.equal(sent.seed, 2147483647);
  assert.equal(sent.generateAudio, false);
  assert.equal(sent.positivePrompt, '@Image30 , @Video2 . @Audio1 ');
  assert.deepEqual(sent.referenceImageUrls, images);
  assert.deepEqual(sent.referenceVideoUrls, [images[2], images[1]]);
  assert.deepEqual(sent.referenceAudioUrls, [images[3]]);
  assert.deepEqual(out.json.videoUrls, ['https://fixture.invalid/video.mp4']);
});

test('PixVerse allows one opening binary or promptless audio and rejects invalid inputs before submission', async (t) => {
  const { run, renders, estimates } = fixture(t);
  const url = 'https://example.org/ref';
  const audio = JSON.stringify([{ url, seconds: 3 }]);
  const opening = { pixverseOpeningImageProperty: 'image' };
  const opts = { pixverseDownloadVideos: false, videoPositivePrompt: '' };
  await run('generate', { ...opts, ...opening });
  assert.deepEqual(renders[0].referenceImage, Buffer.from('photo'));
  await run('generate', { ...opts, pixverseReferenceAudios: audio });
  assert.deepEqual(renders[1].referenceAudioUrls, [url]);
  await assert.rejects(run('generate', opts));
  for (const patch of [
    { pixverseDuration: 61 },
    { pixverseDuration: 2 },
    { pixverseDuration: 4.5 },
    { pixverseSeed: 2 ** 31 },
    { pixverseRatio: 'adaptive' },
    { pixverseResolution: 2160 },
    { ...opening, pixverseReferenceAudios: audio },
    { pixverseReferenceImageUrls: JSON.stringify(Array(31).fill(url)) },
    { pixverseReferenceImageUrls: '["http://example.org/a"]' },
    { pixverseReferenceVideos: JSON.stringify([{ url }]) },
    { pixverseReferenceVideos: '[null]' },
    { pixverseReferenceVideos: JSON.stringify([{ url, seconds: 2 }]) },
    { pixverseReferenceVideos: JSON.stringify(Array(2).fill({ url, seconds: 15.1 })) },
    { pixverseReferenceAudios: JSON.stringify(Array(6).fill({ url, seconds: 3 })) },
  ]) {
    await assert.rejects(run('estimateCost', patch));
    await assert.rejects(run('generate', { ...patch, pixverseDownloadVideos: false }));
  }
  assert.equal(renders.length, 2);
  assert.equal(estimates.length, 0);
});

test('PixVerse retains username login and the binary video output across native canvases', async (t) => {
  const { run, renders, estimates, logins } = fixture(t, { username: 'artist', password: 'fixture' });
  const sizes = {
    '21:9': ['992x432', '1470x630', '2240x960', '2940x1260'],
    '16:9': ['854x480', '1280x720', '1920x1080', '2560x1440'],
    '3:2': ['768x512', '1200x800', '1800x1200', '2400x1600'],
    '4:3': ['752x560', '1112x834', '1664x1248', '2240x1680'],
    '1:1': ['640x640', '960x960', '1440x1440', '1920x1920'],
  };
  for (const [shape, row] of Object.entries(sizes)) {
    for (const portrait of ['21:9', '1:1'].includes(shape) ? [false] : [false, true]) {
      const pixverseRatio = portrait ? shape.split(':').reverse().join(':') : shape;
      for (const [i, pixverseResolution] of [480, 720, 1080, 1440].entries()) {
        const settings = { pixverseRatio, pixverseResolution };
        await run('estimateCost', settings);
        const output = await run('generate', settings);
        const expected = row[i].split('x').map(Number);
        if (portrait) expected.reverse();
        for (const p of [renders.pop()!, estimates.pop()!]) assert.deepEqual([p.width, p.height], expected);
        assert.deepEqual(output.binary?.video, {
          fileName: 'fixture_0.mp4',
          mimeType: 'video/mp4',
          data: 'video',
        });
      }
    }
  }
  assert.equal(logins.length, 64);
  assert.deepEqual(logins[0], ['artist', 'fixture']);
});
