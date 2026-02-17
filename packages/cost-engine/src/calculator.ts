import type { TokenUsage } from '@csi/shared-types';
import { PRICING_TABLE, FALLBACK_PRICING, type PricingEntry } from './pricing';

export interface MessageCost {
  inputCost: number;
  outputCost: number;
  cacheReadCost: number;
  cacheWriteCost: number;
  totalCost: number;
}

export interface SessionCostBreakdown {
  totalCost: number;
  byModel: Array<{
    model: string;
    inputCost: number;
    outputCost: number;
    cacheReadCost: number;
    cacheWriteCost: number;
    totalCost: number;
  }>;
}

export function getEffectivePricing(model: string): PricingEntry {
  const entry = PRICING_TABLE.find((p) => p.modelPattern.test(model));
  return entry ?? FALLBACK_PRICING;
}

export function calculateMessageCost(usage: TokenUsage, model: string): MessageCost {
  const pricing = getEffectivePricing(model);
  const inputCost = (usage.input_tokens / 1_000_000) * pricing.inputPerMTok;
  const outputCost = (usage.output_tokens / 1_000_000) * pricing.outputPerMTok;
  const cacheReadCost = (usage.cache_read_input_tokens / 1_000_000) * pricing.cacheReadPerMTok;
  const cacheWriteCost = (usage.cache_creation_input_tokens / 1_000_000) * pricing.cacheWritePerMTok;
  return {
    inputCost,
    outputCost,
    cacheReadCost,
    cacheWriteCost,
    totalCost: inputCost + outputCost + cacheReadCost + cacheWriteCost,
  };
}

export function calculateSessionCost(
  messages: Array<{ model: string; usage: TokenUsage }>
): SessionCostBreakdown {
  const byModel = new Map<string, { inputCost: number; outputCost: number; cacheReadCost: number; cacheWriteCost: number; totalCost: number }>();

  for (const msg of messages) {
    const cost = calculateMessageCost(msg.usage, msg.model);
    const existing = byModel.get(msg.model);
    if (existing) {
      existing.inputCost += cost.inputCost;
      existing.outputCost += cost.outputCost;
      existing.cacheReadCost += cost.cacheReadCost;
      existing.cacheWriteCost += cost.cacheWriteCost;
      existing.totalCost += cost.totalCost;
    } else {
      byModel.set(msg.model, { ...cost });
    }
  }

  const byModelArray = Array.from(byModel.entries()).map(([model, costs]) => ({
    model,
    ...costs,
  }));

  return {
    totalCost: byModelArray.reduce((sum, m) => sum + m.totalCost, 0),
    byModel: byModelArray,
  };
}
