import {
  calculateVideoFrames,
  isMinimaxH3FilterOffModelId,
  isMinimaxH3SingularityV3ModelId,
} from '@sogni-ai/sogni-intelligence-client/media';

import { PIXVERSE } from './pixverse';

export interface VideoModelLike {
  media?: string;
  id?: string;
  name?: string;
  description?: string;
}

const LTX_VIDEO_PREFIXES = ['ltx2-', 'ltx23-', 'ltx2.3-'] as const;
const VIDEO_MODEL_KEYWORDS = ['video', 'vid', 'animation', 'motion', 'animate'] as const;
const LTX_FRAME_STEP = 8;
const LTX_MIN_FRAMES = 9;

function normalizeModelText(value?: string): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function isWanVideoModelId(modelId?: string): boolean {
  return normalizeModelText(modelId).startsWith('wan_');
}

export function isLtxVideoModelId(modelId?: string): boolean {
  const normalizedModelId = normalizeModelText(modelId);
  return LTX_VIDEO_PREFIXES.some((prefix) => normalizedModelId.startsWith(prefix));
}

export function getMinimaxH3FilterOffModelLabel(modelId?: string): string {
  return isMinimaxH3SingularityV3ModelId(modelId)
    ? 'MiniMax H3 Singularity V3'
    : 'MiniMax H3 Prism';
}

export function isVideoModelCandidate(model: VideoModelLike): boolean {
  if (model.media !== undefined) return model.media === 'video';
  const id = normalizeModelText(model.id);
  if (id === PIXVERSE) return true;
  const haystack = `${id} ${normalizeModelText(model.name)} ${normalizeModelText(model.description)}`;

  if (isWanVideoModelId(id) || isLtxVideoModelId(id) || isMinimaxH3FilterOffModelId(id)) {
    return true;
  }

  return VIDEO_MODEL_KEYWORDS.some((keyword) => haystack.includes(keyword));
}

export function normalizeRequestedVideoFrames(modelId: string, requestedFrames: number): number {
  if (Number.isFinite(requestedFrames) && isMinimaxH3FilterOffModelId(modelId)) {
    return calculateVideoFrames(requestedFrames / 24, 'minimax-h3-r2v');
  }
  if (!Number.isFinite(requestedFrames) || !isLtxVideoModelId(modelId)) {
    return requestedFrames;
  }

  return Math.max(
    LTX_MIN_FRAMES,
    Math.round((requestedFrames - 1) / LTX_FRAME_STEP) * LTX_FRAME_STEP + 1,
  );
}
