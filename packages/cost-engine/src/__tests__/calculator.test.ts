import { describe, it, expect } from 'vitest';
import { calculateMessageCost, calculateSessionCost, getEffectivePricing } from '../calculator';
import type { TokenUsage } from '@csi/shared-types';

describe('getEffectivePricing', () => {
  it('returns pricing for claude-opus-4-6', () => {
    const pricing = getEffectivePricing('claude-opus-4-6');
    expect(pricing).toBeDefined();
    expect(pricing.inputPerMTok).toBe(15);
    expect(pricing.outputPerMTok).toBe(75);
  });

  it('returns pricing for claude-sonnet-4-5 variants', () => {
    const pricing = getEffectivePricing('claude-sonnet-4-5-20250929');
    expect(pricing).toBeDefined();
    expect(pricing.inputPerMTok).toBe(3);
  });

  it('returns pricing for claude-haiku-4-5 variants', () => {
    const pricing = getEffectivePricing('claude-haiku-4-5-20251001');
    expect(pricing).toBeDefined();
    expect(pricing.inputPerMTok).toBe(0.80);
  });

  it('returns fallback pricing for unknown models', () => {
    const pricing = getEffectivePricing('unknown-model-99');
    expect(pricing).toBeDefined();
    expect(pricing.inputPerMTok).toBeGreaterThan(0);
  });
});

describe('calculateMessageCost', () => {
  it('calculates cost for a typical assistant message', () => {
    const usage: TokenUsage = {
      input_tokens: 1000,
      output_tokens: 500,
      cache_read_input_tokens: 2000,
      cache_creation_input_tokens: 100,
    };
    const cost = calculateMessageCost(usage, 'claude-sonnet-4-5-20250929');
    // input: 1000/1M * $3 = $0.003
    // output: 500/1M * $15 = $0.0075
    // cache_read: 2000/1M * $0.30 = $0.0006
    // cache_write: 100/1M * $3.75 = $0.000375
    expect(cost.totalCost).toBeCloseTo(0.011475, 5);
    expect(cost.inputCost).toBeCloseTo(0.003, 5);
    expect(cost.outputCost).toBeCloseTo(0.0075, 5);
  });

  it('handles zero tokens', () => {
    const usage: TokenUsage = {
      input_tokens: 0,
      output_tokens: 0,
      cache_read_input_tokens: 0,
      cache_creation_input_tokens: 0,
    };
    const cost = calculateMessageCost(usage, 'claude-opus-4-6');
    expect(cost.totalCost).toBe(0);
  });

  it('is deterministic — same input always produces same output', () => {
    const usage: TokenUsage = {
      input_tokens: 5000,
      output_tokens: 2000,
      cache_read_input_tokens: 10000,
      cache_creation_input_tokens: 500,
    };
    const cost1 = calculateMessageCost(usage, 'claude-opus-4-6');
    const cost2 = calculateMessageCost(usage, 'claude-opus-4-6');
    expect(cost1).toEqual(cost2);
  });
});

describe('calculateSessionCost', () => {
  it('sums costs across multiple messages', () => {
    const messages = [
      { model: 'claude-opus-4-6', usage: { input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } },
      { model: 'claude-opus-4-6', usage: { input_tokens: 500, output_tokens: 1000, cache_read_input_tokens: 5000, cache_creation_input_tokens: 0 } },
    ];
    const cost = calculateSessionCost(messages);
    expect(cost.totalCost).toBeGreaterThan(0);
    expect(cost.byModel).toHaveLength(1);
    expect(cost.byModel[0].model).toBe('claude-opus-4-6');
  });

  it('groups costs by model', () => {
    const messages = [
      { model: 'claude-opus-4-6', usage: { input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } },
      { model: 'claude-sonnet-4-5-20250929', usage: { input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } },
    ];
    const cost = calculateSessionCost(messages);
    expect(cost.byModel).toHaveLength(2);
  });

  it('handles empty message array', () => {
    const cost = calculateSessionCost([]);
    expect(cost.totalCost).toBe(0);
    expect(cost.byModel).toHaveLength(0);
  });
});
