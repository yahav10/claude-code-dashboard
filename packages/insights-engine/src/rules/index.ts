import type { Rule } from '../types';
import { costSpikeRule } from './cost-spike';
import { toolLoopRule } from './tool-loop';
import { contextBloatRule } from './context-bloat';
import { errorCascadeRule } from './error-cascade';
import { idleSessionRule } from './idle-session';
import { modelMismatchRule } from './model-mismatch';
import { largeOutputRule } from './large-output';
import { abandonedSessionRule } from './abandoned-session';
import { cacheMissRateRule } from './cache-miss-rate';
import { tokenWasteRule } from './token-waste';

export const ALL_RULES: Rule[] = [
  costSpikeRule,
  toolLoopRule,
  contextBloatRule,
  errorCascadeRule,
  idleSessionRule,
  modelMismatchRule,
  largeOutputRule,
  abandonedSessionRule,
  cacheMissRateRule,
  tokenWasteRule,
];

export {
  costSpikeRule,
  toolLoopRule,
  contextBloatRule,
  errorCascadeRule,
  idleSessionRule,
  modelMismatchRule,
  largeOutputRule,
  abandonedSessionRule,
  cacheMissRateRule,
  tokenWasteRule,
};
