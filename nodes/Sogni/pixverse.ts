import type { IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import type { SogniClient } from '@sogni-ai/sogni-intelligence-client';

export const PIXVERSE = 'pixverse-v7';

const canvases = {
  '16:9': [
    [854, 480],
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
  ],
  '21:9': [
    [992, 432],
    [1470, 630],
    [2240, 960],
    [2940, 1260],
  ],
  '3:2': [
    [768, 512],
    [1200, 800],
    [1800, 1200],
    [2400, 1600],
  ],
  '4:3': [
    [752, 560],
    [1112, 834],
    [1664, 1248],
    [2240, 1680],
  ],
  '1:1': [
    [640, 640],
    [960, 960],
    [1440, 1440],
    [1920, 1920],
  ],
} as const;
const portraits = { '9:16': '16:9', '2:3': '3:2', '3:4': '4:3' } as const;
type Ratio = keyof typeof canvases | keyof typeof portraits;

function pixverseCanvas(ratio: Ratio, resolution: number) {
  const index = [480, 720, 1080, 1440].indexOf(resolution);
  const portrait = Object.prototype.hasOwnProperty.call(portraits, ratio);
  const shape = portrait ? portraits[ratio as keyof typeof portraits] : (ratio as keyof typeof canvases);
  const size = canvases[shape]?.[index];
  if (!size) throw new Error('Choose a supported PixVerse V7 ratio and resolution.');
  const [width, height] = size;
  return portrait ? { width: height, height: width } : { width, height };
}

function pixversePrompt(prompt: string, counts: { Image: number; Video: number; Audio: number }) {
  return prompt.replace(/@(Image|Video|Audio)(\d+)( *)/g, (_, kind: keyof typeof counts, n: string) => {
    if (!Number(n) || Number(n) > counts[kind] || n.startsWith('0'))
      throw new Error('Check the PixVerse reference @' + kind + n + '.');
    return '@' + kind + n + ' ';
  });
}

const show = { resource: ['video'], operation: ['generate', 'estimateCost'], videoModelId: [PIXVERSE] };
const generate = { show: { ...show, operation: ['generate'] } };
export const pixverseFields: INodeProperties[] = [
  {
    displayName: 'Positive Prompt',
    name: 'videoPositivePrompt',
    type: 'string',
    default: '',
    displayOptions: generate,
    typeOptions: { rows: 4 },
    description:
      'Safe for work only. Use @Image1, @Video1 and @Audio1 followed by a space. Optional with media.',
  },
  {
    displayName: 'Duration (Seconds)',
    name: 'pixverseDuration',
    type: 'number',
    default: 5,
    typeOptions: { minValue: 3, maxValue: 60, numberPrecision: 0 },
    displayOptions: { show },
    description:
      '24 fps. Premium Spark covers the output plus the combined video reference duration rounded up.',
  },
  {
    displayName: 'Aspect Ratio',
    name: 'pixverseRatio',
    type: 'options',
    default: '16:9',
    displayOptions: { show },
    options: Object.keys({ ...canvases, ...portraits }).map((value) => ({ name: value, value })),
  },
  {
    displayName: 'Resolution',
    name: 'pixverseResolution',
    type: 'options',
    default: 720,
    displayOptions: { show },
    options: [480, 720, 1080, 1440].map((value) => ({ name: value === 1440 ? '2K' : value + 'p', value })),
  },
  {
    displayName: 'Generate Sound',
    name: 'pixverseGenerateAudio',
    type: 'boolean',
    default: true,
    displayOptions: { show },
    description: 'Whether to include synchronized sound at no additional cost',
  },
  {
    displayName: 'Seed',
    name: 'pixverseSeed',
    type: 'number',
    default: 0,
    typeOptions: { minValue: 0, maxValue: 2147483647, numberPrecision: 0 },
    displayOptions: { show },
    description: 'Use 0 for random or a positive integer for a fixed seed',
  },
  {
    displayName: 'Opening Image (Binary Property)',
    name: 'pixverseOpeningImageProperty',
    type: 'string',
    default: '',
    displayOptions: { show },
    description: 'One opening image. Leave blank for Fusion references.',
  },
  {
    displayName: 'Fusion Image URLs',
    name: 'pixverseReferenceImageUrls',
    type: 'json',
    default: '[]',
    displayOptions: { show },
    description: 'An ordered JSON array of up to 30 public HTTPS image URLs',
  },
  ...['Video', 'Audio'].map(
    (kind): INodeProperties => ({
      displayName: 'Fusion ' + kind + ' URLs and Durations',
      name: 'pixverseReference' + kind + 's',
      type: 'json',
      default: '[]',
      displayOptions: { show },
      placeholder: '[{"url":"https://example.org/clip","seconds":3.5}]',
      description:
        'Up to five clips in order. Supply each public HTTPS URL and measured seconds (3–30 each, 30 total for this type).',
    }),
  ),
  {
    displayName: 'Download Videos',
    name: 'pixverseDownloadVideos',
    type: 'boolean',
    default: true,
    displayOptions: generate,
    description: 'Whether to download the MP4 as binary data',
  },
];

function httpsUrl(value: unknown): string {
  if (typeof value !== 'string' || new URL(value).protocol !== 'https:')
    throw new Error('PixVerse Fusion requires public HTTPS URLs.');
  return value;
}

function list(value: unknown, kind: string, limit: number): unknown[] {
  const refs = typeof value === 'string' ? JSON.parse(value) : value;
  if (!Array.isArray(refs) || refs.length > limit)
    throw new Error(`Supply an array of up to ${limit} PixVerse ${kind} references.`);
  return refs;
}

function clips(value: unknown, kind: string) {
  let total = 0;
  const urls = list(value, kind, 5).map((entry) => {
    const { url, seconds } = (entry ?? {}) as { url: unknown; seconds: number };
    if (!Number.isFinite(seconds) || seconds < 3 || seconds > 30)
      throw new Error(`Each ${kind} reference needs its measured duration in seconds (3–30).`);
    total += seconds;
    return httpsUrl(url);
  });
  if (total > 30) throw new Error(`PixVerse ${kind} references exceed 30 seconds combined.`);
  return { urls, total };
}

// The pinned wrapper applies generic 10-second and 2048-pixel limits to V7.
// Use the public SDK for both operations, deriving the quote from the same inputs.
export function pixverseSettings(ctx: IExecuteFunctions, i: number) {
  const get = (key: string, fallback: string | number | boolean) =>
    ctx.getNodeParameter('pixverse' + key, i, fallback);
  const ratio = get('Ratio', '16:9') as Ratio;
  const resolution = get('Resolution', 720) as number;
  const duration = get('Duration', 5) as number;
  const seed = get('Seed', 0) as number;
  const generateAudio = get('GenerateAudio', true) as boolean;
  if (!Number.isInteger(duration) || duration < 3 || duration > 60)
    throw new Error('PixVerse duration must be 3–60 whole seconds.');
  if (!Number.isInteger(seed) || seed < 0 || seed > 2147483647)
    throw new Error('PixVerse seed must be an integer from 0 to 2147483647.');
  if (typeof generateAudio !== 'boolean') throw new Error('Choose whether to generate sound.');
  const opening = (get('OpeningImageProperty', '') as string).trim();
  const images = list(get('ReferenceImageUrls', '[]'), 'image', 30).map(httpsUrl);
  const videos = clips(get('ReferenceVideos', '[]'), 'video');
  const audios = clips(get('ReferenceAudios', '[]'), 'audio');
  const count = images.length + videos.urls.length + audios.urls.length;
  if (opening && count) throw new Error('Choose either one opening image or Fusion references.');
  const common = {
    ...pixverseCanvas(ratio, resolution),
    duration,
    fps: 24,
    numberOfMedia: 1,
    network: 'fast',
    tokenType: 'spark',
    billingMode: 'tokens',
  } as const;
  const estimate = {
    ...common,
    model: PIXVERSE,
    referenceImageCount: images.length + Number(!!opening),
    ...(videos.urls.length && {
      hasVideoInput: true,
      referenceVideoCount: videos.urls.length,
      referenceVideoDurationSeconds: Math.ceil(videos.total),
    }),
  };
  async function render(client: SogniClient) {
    const prompt = ctx.getNodeParameter('videoPositivePrompt', i, '') as string;
    if (!prompt.trim() && !opening && !count) throw new Error('Provide a PixVerse prompt or media input.');
    const positivePrompt = pixversePrompt(prompt, {
      Image: images.length,
      Video: videos.urls.length,
      Audio: audios.urls.length,
    });
    const referenceImage = opening ? await ctx.helpers.getBinaryDataBuffer(i, opening) : undefined;
    if (opening && !referenceImage?.length) throw new Error('Choose a nonempty opening image.');
    const project = await client.projects.create({
      ...common,
      type: 'video',
      modelId: PIXVERSE,
      ratio,
      seed,
      generateAudio,
      positivePrompt,
      disableNSFWFilter: false,
      ...(referenceImage && { referenceImage }),
      ...(images.length && { referenceImageUrls: images }),
      ...(videos.urls.length && { referenceVideoUrls: videos.urls }),
      ...(audios.urls.length && { referenceAudioUrls: audios.urls }),
    });
    const videoUrls = await project.waitForCompletion();
    if (!videoUrls.length) throw new Error('PixVerse returned no video for project ' + project.id);
    return {
      projectId: project.id,
      modelId: PIXVERSE,
      prompt: positivePrompt,
      videoUrls,
      completed: true,
      jobs: project.jobs.map(({ id, status }) => ({ id, status })),
      meta: {
        network: common.network,
        tokenType: common.tokenType,
        resolved: { ...common, ratio, seed, generateAudio },
      },
    };
  }
  return { estimate, render };
}
