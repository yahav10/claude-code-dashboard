export interface PricingEntry {
  model: string;
  modelPattern: RegExp;
  inputPerMTok: number;
  outputPerMTok: number;
  cacheReadPerMTok: number;
  cacheWritePerMTok: number;
}

export const PRICING_TABLE: PricingEntry[] = [
  {
    model: 'claude-opus-4-6',
    modelPattern: /^claude-opus-4[.-]6/,
    inputPerMTok: 5,
    outputPerMTok: 25,
    cacheReadPerMTok: 0.50,
    cacheWritePerMTok: 6.25,
  },
  {
    model: 'claude-opus-4-5',
    modelPattern: /^claude-opus-4[.-]5/,
    inputPerMTok: 5,
    outputPerMTok: 25,
    cacheReadPerMTok: 0.50,
    cacheWritePerMTok: 6.25,
  },
  {
    model: 'claude-opus-4-1',
    modelPattern: /^claude-opus-4[.-]1/,
    inputPerMTok: 15,
    outputPerMTok: 75,
    cacheReadPerMTok: 1.50,
    cacheWritePerMTok: 18.75,
  },
  {
    model: 'claude-opus-4-0',
    modelPattern: /^claude-opus-4[.-]0/,
    inputPerMTok: 15,
    outputPerMTok: 75,
    cacheReadPerMTok: 1.50,
    cacheWritePerMTok: 18.75,
  },
  {
    model: 'claude-sonnet-4-6',
    modelPattern: /^claude-sonnet-4[.-]6/,
    inputPerMTok: 3,
    outputPerMTok: 15,
    cacheReadPerMTok: 0.30,
    cacheWritePerMTok: 3.75,
  },
  {
    model: 'claude-sonnet-4-5',
    modelPattern: /^claude-sonnet-4[.-]5/,
    inputPerMTok: 3,
    outputPerMTok: 15,
    cacheReadPerMTok: 0.30,
    cacheWritePerMTok: 3.75,
  },
  {
    model: 'claude-sonnet-4-0',
    modelPattern: /^claude-sonnet-4[.-]0/,
    inputPerMTok: 3,
    outputPerMTok: 15,
    cacheReadPerMTok: 0.30,
    cacheWritePerMTok: 3.75,
  },
  {
    model: 'claude-haiku-4-5',
    modelPattern: /^claude-haiku-4[.-]5/,
    inputPerMTok: 1,
    outputPerMTok: 5,
    cacheReadPerMTok: 0.10,
    cacheWritePerMTok: 1.25,
  },
  {
    model: 'claude-3-5-sonnet',
    modelPattern: /^claude-3[.-]5-sonnet/,
    inputPerMTok: 3,
    outputPerMTok: 15,
    cacheReadPerMTok: 0.30,
    cacheWritePerMTok: 3.75,
  },
  {
    model: 'claude-3-5-haiku',
    modelPattern: /^claude-3[.-]5-haiku/,
    inputPerMTok: 0.80,
    outputPerMTok: 4,
    cacheReadPerMTok: 0.08,
    cacheWritePerMTok: 1.0,
  },
];

export const FALLBACK_PRICING: PricingEntry = {
  model: 'unknown',
  modelPattern: /.*/,
  inputPerMTok: 3,
  outputPerMTok: 15,
  cacheReadPerMTok: 0.30,
  cacheWritePerMTok: 3.75,
};
