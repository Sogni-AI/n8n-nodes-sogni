/**
 * What a workflow gets when a render takes longer than the node waits for it.
 *
 * Runs offline: `SogniClient.createInstance` is stubbed, so the node runs with the real
 * SogniClientWrapper and its real timeout.
 */
import { EventEmitter } from 'events';
import { IDataObject, IExecuteFunctions, INodeExecutionData, NodeOperationError } from 'n8n-workflow';
import { SogniClient } from '@sogni-ai/sogni-client';
import { Sogni } from '../nodes/Sogni/Sogni.node';

console.log('🧪 Starting render timeout tests...\n');

let testsPassed = 0;
let testsFailed = 0;

async function test(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    console.log(`✅ PASS: ${name}`);
    testsPassed++;
  } catch (error) {
    console.error(`❌ FAIL: ${name}`);
    console.error(`   Error: ${error instanceof Error ? error.message : String(error)}`);
    testsFailed++;
  }
}

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${label}: expected ${e}, got ${a}`);
}

const PROJECT_ID = 'B2A9C1F0-0000-4000-8000-000000000001';

/** Every project the node starts from here on ends the way `waitForCompletion` does. */
function stubSogni(waitForCompletion: () => Promise<string[]>) {
  const events = { on: () => undefined, off: () => undefined };
  (SogniClient as unknown as { createInstance: unknown }).createInstance = async () => ({
    account: {},
    chat: events,
    projects: {
      ...events,
      waitForModels: async () => [],
      create: async () => Object.assign(new EventEmitter(), { id: PROJECT_ID, jobs: [], waitForCompletion }),
    },
  });
}

const node = { id: '1', name: 'Sogni AI', type: 'sogni', typeVersion: 1, position: [0, 0], parameters: {} };

async function runNode(parameters: IDataObject, continueOnFail: boolean): Promise<INodeExecutionData[]> {
  const context = {
    getInputData: () => [{ json: {} }],
    getCredentials: async () => ({ authType: 'apiKey', apiKey: 'offline' }),
    getNode: () => node,
    getNodeParameter: (name: string, _item: number, fallback?: unknown) => parameters[name] ?? fallback,
    continueOnFail: () => continueOnFail,
  };
  const [items] = await new Sogni().execute.call(context as unknown as IExecuteFunctions);
  return items;
}

const image = {
  resource: 'image',
  operation: 'generate',
  modelId: 'flux1-schnell-fp8',
  positivePrompt: 'a lighthouse',
  network: 'fast',
  additionalFields: { advanced: { timeout: 50 } },
};
const video = {
  resource: 'video',
  operation: 'generate',
  videoModelId: 'wan_v2.2-14b-fp8_t2v_lightx2v',
  videoPositivePrompt: 'a lighthouse',
  videoNetwork: 'fast',
  videoAdditionalFields: { videoSettings: { frames: 81, fps: 16, steps: 4 }, advanced: { timeout: 50 } },
};
const audio = {
  resource: 'audio',
  operation: 'generate',
  audioModelId: 'minimax_music3',
  audioPositivePrompt: 'a lighthouse',
  audioNetwork: 'fast',
  audioDuration: 60,
  audioAdditionalFields: { advanced: { timeout: 50 } },
};

const MESSAGE = 'Operation timed out after 50ms';
const ADVICE = `The render continues and is charged when it finishes (project ${PROJECT_ID}). The result appears under Recent Projects at https://app.sogni.ai. Running this node again, also through Retry On Fail, starts and charges a new render. For slow models, set a longer Timeout (ms) under Advanced.`;

async function main() {
  for (const parameters of [image, video, audio]) {
    await test(`${parameters.resource}: a workflow that goes on after an error gets the project ID`, async () => {
      stubSogni(() => new Promise(() => {}));
      // These two fields and nothing else: n8n sends an item with any other field to the success output,
      // and keeps only the error text of an item that has an `error` object.
      assertEqual(await runNode(parameters, true), [{ json: { error: MESSAGE, message: ADVICE } }], 'items');
    });
  }

  await test('a workflow that stops at an error says where the render is and what another try costs', async () => {
    stubSogni(() => new Promise(() => {}));
    const error = await runNode(video, false).then(
      () => undefined,
      (reason) => reason as NodeOperationError,
    );
    assertEqual(error instanceof NodeOperationError, true, 'an error that n8n shows with its description');
    assertEqual([error?.message, error?.description], [MESSAGE, ADVICE], 'error');
  });

  await test('a render that fails looks as before', async () => {
    stubSogni(() => Promise.reject(new Error('Insufficient funds')));
    assertEqual(await runNode(video, true), [{ json: { error: 'Insufficient funds' } }], 'items');
    const error = await runNode(video, false).catch((reason) => reason);
    assertEqual([error.name, error.message], ['SogniProjectError', 'Insufficient funds'], 'error');
  });

  console.log(`\n📊 ${testsPassed} passed, ${testsFailed} failed`);
  if (testsFailed > 0) process.exit(1);
}

main();
