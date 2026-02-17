# Claude Session Intelligence — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a production-ready, local-first analytics dashboard for Claude Code usage, installable via `npx claude-session-intelligence`.

**Architecture:** pnpm monorepo with 5 packages (shared-types, session-parser, cost-engine, insights-engine, cli) and 2 apps (Fastify server, Vue 3 SPA). SQLite for persistent caching, worker threads for heavy parsing, SSE for live updates. All data stays local.

**Tech Stack:** Vue 3, TypeScript, Vite, Pinia, Vue Router, SCSS (BEM), TanStack Table/Virtual, ECharts, Floating UI, Fastify, better-sqlite3, Zod, chokidar, commander, Vitest.

---

## Phase 1: Project Scaffolding & Monorepo Setup

### Task 1: Initialize pnpm monorepo root

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `.npmrc`
- Create: `LICENSE`

**Step 1: Create root package.json**

```json
{
  "name": "claude-session-intelligence",
  "private": true,
  "version": "0.1.0",
  "description": "Local-first analytics dashboard for Claude Code usage",
  "engines": {
    "node": ">=20.0.0",
    "pnpm": ">=9.0.0"
  },
  "scripts": {
    "dev": "pnpm --filter @csi/server dev",
    "build": "pnpm -r build",
    "test": "vitest",
    "lint": "eslint .",
    "typecheck": "pnpm -r typecheck"
  },
  "license": "MIT"
}
```

**Step 2: Create pnpm-workspace.yaml**

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

**Step 3: Create tsconfig.base.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "exclude": ["node_modules", "dist"]
}
```

**Step 4: Create .gitignore**

```
node_modules/
dist/
*.db
*.db-wal
*.db-shm
.env
.DS_Store
coverage/
```

**Step 5: Create .npmrc**

```
shamefully-hoist=false
strict-peer-dependencies=true
```

**Step 6: Create LICENSE (MIT)**

Standard MIT license text with year 2026.

**Step 7: Create vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: ['apps/*', 'packages/*'],
  },
});
```

**Step 8: Install root dev dependencies**

Run: `pnpm add -Dw vitest typescript eslint @types/node`

**Step 9: Commit**

```bash
git add -A
git commit -m "chore: initialize pnpm monorepo root"
```

---

### Task 2: Scaffold packages/shared-types

**Files:**
- Create: `packages/shared-types/package.json`
- Create: `packages/shared-types/tsconfig.json`
- Create: `packages/shared-types/src/index.ts`
- Create: `packages/shared-types/src/session.ts`
- Create: `packages/shared-types/src/api.ts`
- Create: `packages/shared-types/src/enums.ts`

**Step 1: Create package.json**

```json
{
  "name": "@csi/shared-types",
  "version": "0.1.0",
  "private": true,
  "main": "src/index.ts",
  "types": "src/index.ts",
  "scripts": {
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  },
  "dependencies": {
    "zod": "^3.24.0"
  }
}
```

**Step 2: Create tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src"]
}
```

**Step 3: Create src/enums.ts**

Define all enum constants:

```typescript
export const MESSAGE_TYPES = [
  'user', 'assistant', 'tool_use', 'tool_result',
  'queue-operation', 'file-history-snapshot',
] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

export const TOOL_NAMES = [
  'Bash', 'Read', 'Write', 'Edit', 'Grep', 'Glob',
  'Task', 'WebSearch', 'WebFetch', 'TodoWrite',
  'AskUserQuestion', 'Skill', 'NotebookEdit',
  'EnterPlanMode', 'ExitPlanMode',
] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

export const INSIGHT_SEVERITIES = ['info', 'warning', 'critical'] as const;
export type InsightSeverity = (typeof INSIGHT_SEVERITIES)[number];

export const INSIGHT_CATEGORIES = ['cost', 'performance', 'efficiency', 'context'] as const;
export type InsightCategory = (typeof INSIGHT_CATEGORIES)[number];

export const SESSION_STATES = ['active', 'idle', 'ended'] as const;
export type SessionState = (typeof SESSION_STATES)[number];
```

**Step 4: Create src/session.ts**

Define Zod schemas for the JSONL record types found in `~/.claude/projects/`:

```typescript
import { z } from 'zod';

export const TokenUsageSchema = z.object({
  input_tokens: z.number().default(0),
  output_tokens: z.number().default(0),
  cache_read_input_tokens: z.number().default(0),
  cache_creation_input_tokens: z.number().default(0),
  cache_creation: z.object({
    ephemeral_5m_input_tokens: z.number().default(0),
    ephemeral_1h_input_tokens: z.number().default(0),
  }).optional(),
  service_tier: z.string().optional(),
});
export type TokenUsage = z.infer<typeof TokenUsageSchema>;

export const ContentBlockSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({ type: z.literal('tool_use'), id: z.string(), name: z.string(), input: z.unknown() }),
  z.object({ type: z.literal('tool_result'), tool_use_id: z.string(), content: z.unknown() }),
]);

export const UserMessageSchema = z.object({
  type: z.literal('user'),
  uuid: z.string(),
  parentUuid: z.string().nullable(),
  sessionId: z.string(),
  timestamp: z.string(),
  version: z.string().optional(),
  cwd: z.string().optional(),
  gitBranch: z.string().optional(),
  isSidechain: z.boolean().optional(),
  message: z.object({
    role: z.literal('user'),
    content: z.array(z.object({ type: z.literal('text'), text: z.string() })).or(z.string()),
  }),
});
export type UserMessage = z.infer<typeof UserMessageSchema>;

export const AssistantMessageSchema = z.object({
  type: z.literal('assistant'),
  uuid: z.string(),
  parentUuid: z.string().nullable(),
  sessionId: z.string(),
  timestamp: z.string(),
  requestId: z.string().optional(),
  message: z.object({
    model: z.string().optional(),
    id: z.string().optional(),
    role: z.literal('assistant'),
    content: z.array(ContentBlockSchema).or(z.string()),
    usage: TokenUsageSchema.optional(),
    stop_reason: z.string().nullable().optional(),
  }),
});
export type AssistantMessage = z.infer<typeof AssistantMessageSchema>;

export const ToolUseSchema = z.object({
  type: z.literal('tool_use'),
  uuid: z.string(),
  parentUuid: z.string().nullable(),
  timestamp: z.string(),
  toolName: z.string(),
  toolInput: z.unknown(),
});
export type ToolUseRecord = z.infer<typeof ToolUseSchema>;

export const ToolResultSchema = z.object({
  type: z.literal('tool_result'),
  uuid: z.string(),
  parentUuid: z.string().nullable(),
  timestamp: z.string(),
  toolName: z.string(),
  result: z.unknown(),
  isError: z.boolean().default(false),
});
export type ToolResultRecord = z.infer<typeof ToolResultSchema>;

export const QueueOperationSchema = z.object({
  type: z.literal('queue-operation'),
  operation: z.string(),
  timestamp: z.string(),
  sessionId: z.string(),
});

export const SessionIndexEntrySchema = z.object({
  sessionId: z.string(),
  fullPath: z.string(),
  fileMtime: z.number(),
  firstPrompt: z.string().optional(),
  messageCount: z.number().optional(),
  created: z.string().optional(),
  modified: z.string().optional(),
  gitBranch: z.string().optional(),
  projectPath: z.string().optional(),
  isSidechain: z.boolean().optional(),
});
export type SessionIndexEntry = z.infer<typeof SessionIndexEntrySchema>;

export const SessionIndexSchema = z.object({
  version: z.number(),
  entries: z.array(SessionIndexEntrySchema),
  originalPath: z.string().optional(),
});
export type SessionIndex = z.infer<typeof SessionIndexSchema>;

// Generic record parser - tries each type
export const SessionRecordSchema = z.discriminatedUnion('type', [
  UserMessageSchema,
  AssistantMessageSchema,
  ToolUseSchema,
  ToolResultSchema,
  QueueOperationSchema,
]);
export type SessionRecord = z.infer<typeof SessionRecordSchema>;
```

**Step 5: Create src/api.ts**

Define Zod schemas for API responses:

```typescript
import { z } from 'zod';

export const SessionListItemSchema = z.object({
  id: z.string(),
  projectPath: z.string(),
  gitBranch: z.string().nullable(),
  firstPrompt: z.string().nullable(),
  messageCount: z.number(),
  createdAt: z.string(),
  modifiedAt: z.string(),
  durationMs: z.number(),
  totalInputTokens: z.number(),
  totalOutputTokens: z.number(),
  totalCacheReadTokens: z.number(),
  totalCostUsd: z.number(),
  toolCallCount: z.number(),
  errorCount: z.number(),
  modelsUsed: z.array(z.string()),
  uniqueTools: z.array(z.string()),
});
export type SessionListItem = z.infer<typeof SessionListItemSchema>;

export const OverviewStatsSchema = z.object({
  totalSessions: z.number(),
  totalCostUsd: z.number(),
  totalInputTokens: z.number(),
  totalOutputTokens: z.number(),
  avgCostPerSession: z.number(),
  activeSessions: z.number(),
  dailyActivity: z.array(z.object({
    date: z.string(),
    sessionCount: z.number(),
    messageCount: z.number(),
    costUsd: z.number(),
    tokenCount: z.number(),
  })),
  modelDistribution: z.array(z.object({
    model: z.string(),
    tokenCount: z.number(),
    costUsd: z.number(),
    percentage: z.number(),
  })),
  hourlyHeatmap: z.array(z.object({
    dayOfWeek: z.number(),
    hour: z.number(),
    count: z.number(),
  })),
});
export type OverviewStats = z.infer<typeof OverviewStatsSchema>;

export const TimelineEventSchema = z.object({
  id: z.string(),
  lane: z.string(),
  type: z.string(),
  startTime: z.string(),
  endTime: z.string().nullable(),
  durationMs: z.number(),
  label: z.string(),
  model: z.string().nullable(),
  tokens: z.number().nullable(),
  isError: z.boolean(),
  parentId: z.string().nullable(),
  toolName: z.string().nullable(),
});
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

export const InsightSchema = z.object({
  id: z.string(),
  rule: z.string(),
  severity: z.enum(['info', 'warning', 'critical']),
  category: z.enum(['cost', 'performance', 'efficiency', 'context']),
  sessionId: z.string().nullable(),
  title: z.string(),
  description: z.string(),
  recommendation: z.string(),
  data: z.record(z.unknown()),
});
export type Insight = z.infer<typeof InsightSchema>;

export const CostBreakdownSchema = z.object({
  totalCostUsd: z.number(),
  byModel: z.array(z.object({
    model: z.string(),
    inputCost: z.number(),
    outputCost: z.number(),
    cacheReadCost: z.number(),
    cacheWriteCost: z.number(),
    totalCost: z.number(),
  })),
  byDay: z.array(z.object({
    date: z.string(),
    costUsd: z.number(),
  })),
  forecast30d: z.number().nullable(),
});
export type CostBreakdown = z.infer<typeof CostBreakdownSchema>;

export const ToolStatsSchema = z.object({
  tools: z.array(z.object({
    name: z.string(),
    invocationCount: z.number(),
    errorCount: z.number(),
    errorRate: z.number(),
    avgTokens: z.number(),
  })),
});
export type ToolStats = z.infer<typeof ToolStatsSchema>;

export const LiveSessionSchema = z.object({
  sessionId: z.string(),
  projectPath: z.string(),
  gitBranch: z.string().nullable(),
  state: z.enum(['active', 'idle', 'ended']),
  startedAt: z.string(),
  durationMs: z.number(),
  messageCount: z.number(),
  tokenCount: z.number(),
  costUsd: z.number(),
  currentTool: z.string().nullable(),
  currentModel: z.string().nullable(),
  subagents: z.array(z.object({
    agentId: z.string(),
    type: z.string().nullable(),
    state: z.enum(['active', 'idle', 'ended']),
    messageCount: z.number(),
    tokenCount: z.number(),
  })),
  todos: z.array(z.object({
    content: z.string(),
    status: z.string(),
    activeForm: z.string(),
  })),
});
export type LiveSession = z.infer<typeof LiveSessionSchema>;

// SSE event types
export const SSEEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('session:active'), data: LiveSessionSchema }),
  z.object({ type: z.literal('session:idle'), data: z.object({ sessionId: z.string() }) }),
  z.object({ type: z.literal('session:ended'), data: z.object({ sessionId: z.string() }) }),
  z.object({ type: z.literal('message:new'), data: z.object({ sessionId: z.string(), record: z.unknown() }) }),
  z.object({ type: z.literal('todos:updated'), data: z.object({ sessionId: z.string(), todos: z.array(z.unknown()) }) }),
  z.object({ type: z.literal('stats:tick'), data: z.object({ tokens: z.number(), cost: z.number(), messageCount: z.number() }) }),
]);
export type SSEEvent = z.infer<typeof SSEEventSchema>;
```

**Step 6: Create src/index.ts barrel export**

```typescript
export * from './enums';
export * from './session';
export * from './api';
```

**Step 7: Run typecheck**

Run: `cd packages/shared-types && pnpm typecheck`
Expected: No errors.

**Step 8: Commit**

```bash
git add packages/shared-types/
git commit -m "feat: add shared-types package with Zod schemas"
```

---

### Task 3: Scaffold packages/cost-engine (TDD)

**Files:**
- Create: `packages/cost-engine/package.json`
- Create: `packages/cost-engine/tsconfig.json`
- Create: `packages/cost-engine/src/pricing.ts`
- Create: `packages/cost-engine/src/calculator.ts`
- Create: `packages/cost-engine/src/index.ts`
- Test: `packages/cost-engine/src/__tests__/calculator.test.ts`

**Step 1: Create package.json**

```json
{
  "name": "@csi/cost-engine",
  "version": "0.1.0",
  "private": true,
  "main": "src/index.ts",
  "types": "src/index.ts",
  "scripts": {
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  },
  "dependencies": {
    "@csi/shared-types": "workspace:*"
  }
}
```

**Step 2: Create vitest.config.ts**

```typescript
import { defineProject } from 'vitest/config';

export default defineProject({
  test: {
    environment: 'node',
  },
});
```

**Step 3: Write the failing tests first**

Create `src/__tests__/calculator.test.ts`:

```typescript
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
```

**Step 4: Run tests to verify they fail**

Run: `cd packages/cost-engine && pnpm test`
Expected: All tests FAIL (modules not found).

**Step 5: Create src/pricing.ts**

```typescript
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
    inputPerMTok: 15,
    outputPerMTok: 75,
    cacheReadPerMTok: 1.875,
    cacheWritePerMTok: 18.75,
  },
  {
    model: 'claude-opus-4-5',
    modelPattern: /^claude-opus-4[.-]5/,
    inputPerMTok: 15,
    outputPerMTok: 75,
    cacheReadPerMTok: 1.875,
    cacheWritePerMTok: 18.75,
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
    inputPerMTok: 0.80,
    outputPerMTok: 4,
    cacheReadPerMTok: 0.08,
    cacheWritePerMTok: 1.0,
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

// Fallback for unknown models — use sonnet pricing as conservative middle
export const FALLBACK_PRICING: PricingEntry = {
  model: 'unknown',
  modelPattern: /.*/,
  inputPerMTok: 3,
  outputPerMTok: 15,
  cacheReadPerMTok: 0.30,
  cacheWritePerMTok: 3.75,
};
```

**Step 6: Create src/calculator.ts**

```typescript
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
```

**Step 7: Create src/index.ts**

```typescript
export { PRICING_TABLE, FALLBACK_PRICING, type PricingEntry } from './pricing';
export { calculateMessageCost, calculateSessionCost, getEffectivePricing, type MessageCost, type SessionCostBreakdown } from './calculator';
```

**Step 8: Install dependencies and run tests**

Run: `pnpm install && cd packages/cost-engine && pnpm test`
Expected: All tests PASS.

**Step 9: Commit**

```bash
git add packages/cost-engine/
git commit -m "feat: add cost-engine package with pricing tables and calculator"
```

---

### Task 4: Scaffold packages/session-parser (TDD)

**Files:**
- Create: `packages/session-parser/package.json`
- Create: `packages/session-parser/tsconfig.json`
- Create: `packages/session-parser/src/jsonl-reader.ts`
- Create: `packages/session-parser/src/session-builder.ts`
- Create: `packages/session-parser/src/timeline-builder.ts`
- Create: `packages/session-parser/src/index.ts`
- Create: `tests/fixtures/sessions/simple-session.jsonl`
- Create: `tests/fixtures/sessions/multi-tool-session.jsonl`
- Test: `packages/session-parser/src/__tests__/jsonl-reader.test.ts`
- Test: `packages/session-parser/src/__tests__/session-builder.test.ts`
- Test: `packages/session-parser/src/__tests__/timeline-builder.test.ts`

**Step 1: Create test fixtures**

Create `tests/fixtures/sessions/simple-session.jsonl` — a valid JSONL file with ~10 records mimicking real Claude Code session data. Include: 1 queue-operation, 2 user messages, 2 assistant messages (with usage), 2 tool_use records, 2 tool_result records (one with isError: true). Use realistic UUIDs, timestamps, and token counts.

Create `tests/fixtures/sessions/multi-tool-session.jsonl` — a larger fixture with 30+ records including subagent tool calls (Task) and nested tool usage.

**Step 2: Write failing tests for JSONL reader**

Test: stream parsing, malformed line handling, UTF-8 BOM handling, empty file handling, line length limits.

**Step 3: Write failing tests for session builder**

Test: `buildSessionSummary` produces correct message_count, total tokens, duration_ms, unique tools, error_count. Test with both simple and multi-tool fixtures.

**Step 4: Write failing tests for timeline builder**

Test: `buildTimeline` produces TimelineEvent[] with correct lanes (user, assistant, tools), correct start/end times derived from timestamps, parent-child linking for nested tool calls.

**Step 5: Implement jsonl-reader.ts**

Use `fs/promises` with `createReadStream` and line-by-line parsing via a `readline` interface or manual buffer splitting. Validate each line against Zod `SessionRecordSchema`. Skip invalid lines with a counter. Enforce 10MB line length limit.

```typescript
import { createReadStream } from 'fs';
import { createInterface } from 'readline';
import { SessionRecordSchema, type SessionRecord } from '@csi/shared-types';

const MAX_LINE_LENGTH = 10 * 1024 * 1024;

export interface ParseResult {
  records: SessionRecord[];
  skippedLines: number;
  totalLines: number;
}

export async function parseSessionFile(filePath: string): Promise<ParseResult> {
  const records: SessionRecord[] = [];
  let skippedLines = 0;
  let totalLines = 0;

  const rl = createInterface({
    input: createReadStream(filePath, { encoding: 'utf-8' }),
    crlfDelay: Infinity,
  });

  for await (let line of rl) {
    totalLines++;
    // Strip BOM
    if (totalLines === 1 && line.charCodeAt(0) === 0xfeff) {
      line = line.slice(1);
    }
    line = line.trim();
    if (!line || line.length > MAX_LINE_LENGTH) {
      skippedLines++;
      continue;
    }
    try {
      const parsed = JSON.parse(line);
      const result = SessionRecordSchema.safeParse(parsed);
      if (result.success) {
        records.push(result.data);
      } else {
        skippedLines++;
      }
    } catch {
      skippedLines++;
    }
  }
  return { records, skippedLines, totalLines };
}
```

**Step 6: Implement session-builder.ts**

Takes parsed records, computes: first/last timestamp, duration_ms, message_count by type, total tokens (sum all assistant usage), unique tool names, error count, models used.

**Step 7: Implement timeline-builder.ts**

Takes parsed records, produces `TimelineEvent[]`. Assigns lanes based on type. Computes duration between tool_use and matching tool_result (by parentUuid linkage). Handles assistant messages as spans from timestamp to next user message.

**Step 8: Run tests to verify they pass**

Run: `cd packages/session-parser && pnpm test`
Expected: All tests PASS.

**Step 9: Commit**

```bash
git add packages/session-parser/ tests/fixtures/
git commit -m "feat: add session-parser with JSONL reader, session and timeline builders"
```

---

### Task 5: Scaffold packages/insights-engine (TDD)

**Files:**
- Create: `packages/insights-engine/package.json`
- Create: `packages/insights-engine/tsconfig.json`
- Create: `packages/insights-engine/src/rules/cost-spike.ts`
- Create: `packages/insights-engine/src/rules/tool-loop.ts`
- Create: `packages/insights-engine/src/rules/context-bloat.ts`
- Create: `packages/insights-engine/src/rules/error-cascade.ts`
- Create: `packages/insights-engine/src/rules/index.ts`
- Create: `packages/insights-engine/src/engine.ts`
- Create: `packages/insights-engine/src/index.ts`
- Test: `packages/insights-engine/src/__tests__/rules.test.ts`
- Test: `packages/insights-engine/src/__tests__/engine.test.ts`

**Step 1: Write failing tests for each rule**

Each rule receives session stats and message data, returns `Insight | null`.

Test `cost-spike`: session cost 3x average → returns warning insight. Session at average → returns null.
Test `tool-loop`: 5 consecutive same-tool calls → warning. 4 calls → null.
Test `context-bloat`: cache_creation > 80% of input_tokens → warning.
Test `error-cascade`: 3 consecutive isError tool results → critical.

**Step 2: Write failing tests for the engine**

Engine takes array of session summaries, runs all rules, returns `Insight[]` sorted by severity.

**Step 3: Implement each rule as a pure function**

Each rule implements:
```typescript
export interface RuleInput {
  session: SessionSummary;
  allSessions: SessionSummary[];
  messages: ParsedMessage[];
}

export type Rule = (input: RuleInput) => Insight | null;
```

**Step 4: Implement engine.ts**

Runs all rules across all sessions, collects insights, sorts by severity (critical > warning > info).

**Step 5: Add remaining rules (idle-session, model-mismatch, large-output, abandoned-session, cache-miss-rate, token-waste)**

**Step 6: Run tests**

Run: `cd packages/insights-engine && pnpm test`
Expected: All PASS.

**Step 7: Commit**

```bash
git add packages/insights-engine/
git commit -m "feat: add insights-engine with 10 detection rules"
```

---

## Phase 2: Server (Fastify + SQLite + Workers)

### Task 6: Scaffold apps/server with Fastify + SQLite

**Files:**
- Create: `apps/server/package.json`
- Create: `apps/server/tsconfig.json`
- Create: `apps/server/src/app.ts` — Fastify app factory
- Create: `apps/server/src/db/schema.ts` — SQLite DDL
- Create: `apps/server/src/db/queries.ts` — Prepared statement helpers
- Create: `apps/server/src/db/connection.ts` — Database initialization

**Step 1: Create package.json**

Dependencies: `fastify`, `@fastify/static`, `@fastify/cors`, `better-sqlite3`, `@types/better-sqlite3`, `zod`, `chokidar`. Workspace deps: `@csi/shared-types`, `@csi/session-parser`, `@csi/cost-engine`, `@csi/insights-engine`.

**Step 2: Create db/schema.ts with CREATE TABLE statements**

The three tables: `sessions`, `messages`, `session_stats`. Use `IF NOT EXISTS`. Enable WAL mode. Set busy_timeout to 5000ms.

**Step 3: Create db/connection.ts**

Initialize `better-sqlite3` Database at `~/.cache/claude-session-intelligence/index.db`. Create cache directory if needed. Run schema migrations. Export singleton getter.

Note: better-sqlite3 is CJS. Use `createRequire(import.meta.url)` to load it in ESM context.

**Step 4: Create db/queries.ts**

Prepared statements for: `upsertSession`, `upsertMessage`, `upsertSessionStats`, `getSessionList` (with filtering/sorting/pagination), `getSessionDetail`, `getOverviewStats`, `getDailyStats`, `getToolStats`, `getCostBreakdown`.

**Step 5: Create app.ts — Fastify factory**

```typescript
import Fastify from 'fastify';

export function buildApp(options: { staticDir?: string }) {
  const app = Fastify({ logger: true });

  // Security: localhost-only CSP headers
  app.addHook('onRequest', async (request, reply) => {
    reply.header('Content-Security-Policy', "default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'");
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
  });

  // Register static file serving (for production Vue build)
  if (options.staticDir) {
    // Register @fastify/static
  }

  return app;
}
```

**Step 6: Commit**

```bash
git add apps/server/
git commit -m "feat: scaffold Fastify server with SQLite database layer"
```

---

### Task 7: Implement indexing service with worker threads

**Files:**
- Create: `apps/server/src/services/indexer.ts` — Main indexing orchestrator
- Create: `apps/server/src/workers/parse-worker.ts` — Worker thread script
- Create: `apps/server/src/services/scanner.ts` — Directory scanner with safety checks

**Step 1: Implement scanner.ts**

Safe directory scanner:
- Resolve and validate path (must be within home directory)
- Resolve symlinks with `fs.realpathSync`
- Recursively find `sessions-index.json` files and `.jsonl` files
- Skip files > 500MB
- Return list of `{ path, mtime }` for all JSONL files

**Step 2: Implement parse-worker.ts**

Worker thread script that:
- Receives file path via `workerData` or `parentPort.on('message')`
- Uses `@csi/session-parser` to parse the JSONL file
- Uses `@csi/cost-engine` to calculate costs per message
- Sends back structured session summary + message array via `parentPort.postMessage`

**Step 3: Implement indexer.ts**

Orchestrator:
- Calls scanner to get all JSONL files
- For each file: check mtime against SQLite `sessions.file_mtime`
- If unchanged: skip
- If new/changed: spawn worker thread to parse
- Worker returns data → upsert into SQLite (sessions, messages, session_stats)
- Track progress for startup logging

**Step 4: Write integration test**

Test with fixture files: run indexer → verify SQLite contains expected data.

**Step 5: Commit**

```bash
git add apps/server/src/services/ apps/server/src/workers/
git commit -m "feat: implement indexing service with worker threads and directory scanner"
```

---

### Task 8: Implement API routes

**Files:**
- Create: `apps/server/src/routes/sessions.ts`
- Create: `apps/server/src/routes/stats.ts`
- Create: `apps/server/src/routes/insights.ts`
- Create: `apps/server/src/routes/export.ts`
- Create: `apps/server/src/routes/live.ts`
- Create: `apps/server/src/routes/health.ts`

**Step 1: Implement sessions routes**

`GET /api/sessions` — query params: `page`, `limit`, `sort`, `order`, `search`, `model`, `project`, `dateFrom`, `dateTo`, `costMin`, `costMax`. Returns paginated `SessionListItem[]`.

`GET /api/sessions/:id` — full session detail with all messages.

`GET /api/sessions/:id/timeline` — timeline events computed from messages.

**Step 2: Implement stats routes**

`GET /api/stats/overview` — aggregated KPIs from session_stats.
`GET /api/stats/daily` — daily time series.
`GET /api/stats/models` — per-model breakdown.
`GET /api/stats/tools` — tool usage stats.
`GET /api/stats/costs` — cost breakdown with forecast.

**Step 3: Implement insights route**

`GET /api/insights` — run insights engine on session data, return sorted insights.

**Step 4: Implement export routes**

`GET /api/export/csv` — generate CSV from session_stats.
`GET /api/export/json` — full JSON export.
`GET /api/export/anonymized` — privacy-stripped bundle.

**Step 5: Implement live SSE route**

`GET /api/live` — SSE endpoint. Uses chokidar to watch for JSONL file changes. Tails new bytes from changed files. Emits SSE events. Implements adaptive polling based on activity.

**Step 6: Implement health route**

`GET /api/health` — returns `{ status: 'ok', sessions: count, indexedAt: timestamp }`.

**Step 7: Register all routes in app.ts**

**Step 8: Commit**

```bash
git add apps/server/src/routes/
git commit -m "feat: implement all API routes (sessions, stats, insights, export, live SSE)"
```

---

### Task 9: Implement privacy middleware

**Files:**
- Create: `apps/server/src/middleware/privacy.ts`
- Create: `apps/server/src/middleware/network-guard.ts`
- Create: `apps/server/src/middleware/pii-detector.ts`
- Test: `apps/server/src/__tests__/privacy.test.ts`
- Test: `apps/server/src/__tests__/pii-detector.test.ts`

**Step 1: Write failing tests for PII detection**

Test patterns: API keys, emails, IPs, AWS keys, JWTs, private keys. Test that each pattern matches realistic examples and doesn't false-positive on normal text.

**Step 2: Write failing tests for privacy redaction**

Test that with privacy mode ON: paths are hashed, message content is replaced with length, branch names are hashed, PII is replaced with `[REDACTED:type]`.

**Step 3: Implement pii-detector.ts**

Regex-based scanner. Returns `{ found: boolean, matches: { type, index, length }[] }`.

**Step 4: Implement privacy.ts**

Fastify `onSend` hook that processes response body when privacy mode is enabled. Applies path hashing (SHA-256 → first 6 hex chars), content masking, PII redaction.

**Step 5: Implement network-guard.ts**

Monkey-patch `net.Socket.prototype.connect` to block non-localhost outbound connections. Log blocked attempts.

**Step 6: Run tests**

Run: `cd apps/server && pnpm test`
Expected: All PASS.

**Step 7: Commit**

```bash
git add apps/server/src/middleware/ apps/server/src/__tests__/
git commit -m "feat: implement privacy middleware, PII detection, and network guard"
```

---

## Phase 3: Frontend (Vue 3 + SCSS + ECharts)

### Task 10: Scaffold Vue 3 app with SCSS architecture

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/index.html`
- Create: `apps/web/src/main.ts`
- Create: `apps/web/src/App.vue`
- Create: `apps/web/src/assets/styles/_variables.scss`
- Create: `apps/web/src/assets/styles/_tokens.scss`
- Create: `apps/web/src/assets/styles/_mixins.scss`
- Create: `apps/web/src/assets/styles/_animations.scss`
- Create: `apps/web/src/assets/styles/base.scss`
- Create: `apps/web/src/assets/styles/components/` (empty dir)
- Create: `apps/web/src/assets/styles/layouts/` (empty dir)
- Create: `apps/web/src/assets/styles/utilities/` (empty dir)

**Step 1: Create package.json**

Dependencies: `vue`, `vue-router`, `pinia`, `@tanstack/vue-table`, `@tanstack/vue-virtual`, `vue-echarts`, `echarts`, `@floating-ui/vue`, `@vueuse/core`, `sass`.

**Step 2: Create vite.config.ts**

```typescript
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    dedupe: ['vue', 'pinia', 'vue-router'],
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `
          @use "@/assets/styles/variables" as *;
          @use "@/assets/styles/mixins" as *;
          @use "@/assets/styles/tokens" as *;
        `,
      },
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3838',
    },
  },
  build: {
    outDir: 'dist',
  },
});
```

**Step 3: Create SCSS foundation files**

`_variables.scss`: Color palettes (dark, light, high-contrast), spacing scale (4px base), typography scale, border-radius values, z-index scale, transition durations.

`_tokens.scss`: CSS custom properties for the three themes. Dark theme as default. All tokens use semantic naming (`--color-bg-primary`, `--color-text-primary`, `--color-accent-blue`, etc.).

`_mixins.scss`: Responsive breakpoints (`@mixin tablet`, `@mixin desktop`), text truncation, custom scrollbar, focus-visible ring, transition shorthand.

`_animations.scss`: Fade in/out, slide in, pulse (for live indicator), skeleton loading shimmer.

`base.scss`: CSS reset, global typography (Inter/system font stack), root element styling, selection color, focus styles, scrollbar styles.

**Step 4: Create App.vue with router-view**

**Step 5: Create main.ts with Pinia and Router setup**

**Step 6: Verify dev server starts**

Run: `cd apps/web && pnpm dev`
Expected: Vite dev server starts, blank page loads.

**Step 7: Commit**

```bash
git add apps/web/
git commit -m "feat: scaffold Vue 3 app with SCSS design system"
```

---

### Task 11: Implement router, layouts, and Pinia stores

**Files:**
- Create: `apps/web/src/router/index.ts`
- Create: `apps/web/src/layouts/AppShell.vue`
- Create: `apps/web/src/components/TheSidebar.vue`
- Create: `apps/web/src/components/TheKpiBar.vue`
- Create: `apps/web/src/components/KpiCard.vue`
- Create: `apps/web/src/components/ErrorBoundary.vue`
- Create: `apps/web/src/stores/sessions.ts`
- Create: `apps/web/src/stores/overview.ts`
- Create: `apps/web/src/stores/detail.ts`
- Create: `apps/web/src/stores/costs.ts`
- Create: `apps/web/src/stores/tools.ts`
- Create: `apps/web/src/stores/insights.ts`
- Create: `apps/web/src/stores/settings.ts`
- Create: `apps/web/src/stores/live.ts`
- Create: `apps/web/src/composables/useApi.ts`
- Create: `apps/web/src/composables/useSSE.ts`
- Create: SCSS files in `components/` and `layouts/` dirs

**Step 1: Create router with lazy-loaded routes**

All page components lazy-loaded: `() => import('../pages/DashboardPage.vue')`.

**Step 2: Create composables/useApi.ts**

Typed fetch wrapper for all API endpoints. Returns `{ data, error, loading }` reactive refs. Uses `@csi/shared-types` for response typing.

**Step 3: Create composables/useSSE.ts**

SSE connection manager. Auto-reconnect on disconnect. Parse SSE events into typed objects. Expose reactive state.

**Step 4: Create all Pinia stores**

Each store has: state, getters (computed/memoized), actions that call useApi. `settings` store persisted to localStorage via VueUse `useLocalStorage`.

**Step 5: Create AppShell.vue layout**

Sidebar + KPI bar + router-view content area. Responsive: sidebar collapses to icons on small screens.

**Step 6: Create TheSidebar.vue**

Navigation links with icons (SVG inline, no icon library). Active state highlighting. Collapsible. Bottom section: active session indicator badge.

**Step 7: Create TheKpiBar.vue + KpiCard.vue**

5 KPI cards: Total Sessions, Total Cost, Total Tokens, Avg Cost/Session, Live indicator. Each card shows value + sparkline (tiny inline EChart or SVG path). Live indicator pulses green when active sessions.

**Step 8: Create ErrorBoundary.vue**

`onErrorCaptured` hook. Shows error message + retry button. Wraps each route.

**Step 9: Commit**

```bash
git add apps/web/src/
git commit -m "feat: implement router, layouts, Pinia stores, and core composables"
```

---

### Task 12: Build Dashboard page

**Files:**
- Create: `apps/web/src/pages/DashboardPage.vue`
- Create: `apps/web/src/components/charts/DailyActivityChart.vue`
- Create: `apps/web/src/components/charts/CostTrendChart.vue`
- Create: `apps/web/src/components/charts/ModelDistributionChart.vue`
- Create: `apps/web/src/components/charts/ActivityHeatmap.vue`
- Create: `apps/web/src/components/RecentSessionsTable.vue`
- Create: `apps/web/src/components/LiveBanner.vue`

**Step 1: Create chart wrapper composable**

`useEChart(containerRef)` — initializes ECharts instance on mount, disposes on unmount, handles resize via `useResizeObserver`. Uses canvas renderer.

**Step 2: Build DailyActivityChart.vue**

Stacked bar chart: sessions (blue) + messages (lighter blue) per day. X-axis: dates. Y-axis: counts. Tooltip on hover.

**Step 3: Build CostTrendChart.vue**

Line chart with area fill: daily cost. Second line: 7-day moving average. Tooltip shows both values.

**Step 4: Build ModelDistributionChart.vue**

Donut chart: token usage percentage by model. Center text shows total. Legend below.

**Step 5: Build ActivityHeatmap.vue**

7×24 grid: day-of-week rows × hour columns. Color intensity = session count. Tooltip shows exact count.

**Step 6: Build RecentSessionsTable.vue**

Simple table (not TanStack — just 10 rows). Columns: Date, Project, Messages, Cost, Duration. Row click navigates to `/sessions/:id`.

**Step 7: Build LiveBanner.vue**

Shown when `liveStore.activeSessions.length > 0`. Shows count + burn rate + "View →" link to `/live`.

**Step 8: Assemble DashboardPage.vue**

Grid layout: KPI bar (already in shell), LiveBanner (conditional), 2×2 chart grid, RecentSessionsTable below.

**Step 9: Commit**

```bash
git add apps/web/src/pages/DashboardPage.vue apps/web/src/components/
git commit -m "feat: build Dashboard page with ECharts visualizations"
```

---

### Task 13: Build Sessions page with TanStack Table

**Files:**
- Create: `apps/web/src/pages/SessionsPage.vue`
- Create: `apps/web/src/components/sessions/SessionTable.vue`
- Create: `apps/web/src/components/sessions/SessionFilters.vue`
- Create: `apps/web/src/components/sessions/ColumnToggle.vue`

**Step 1: Build SessionFilters.vue**

Filter bar: text search input (debounced 300ms), date range picker (two date inputs), model dropdown, cost range (min/max inputs), project dropdown. Saved presets via localStorage.

**Step 2: Build ColumnToggle.vue**

Dropdown checkbox list of all column names. Toggling hides/shows columns. State persisted to localStorage.

**Step 3: Build SessionTable.vue**

Use `@tanstack/vue-table` with `useVueTable`. Columns: Date, Project, Branch, First Prompt (truncated), Messages, Tokens In, Tokens Out, Cost (formatted $X.XX), Duration (human-readable), Tools (count), Errors (count with red badge if > 0), Model.

Integrate `@tanstack/vue-virtual` for virtualized rows (handle 10k+ sessions). Row click navigates to session detail.

Multi-column sorting: `enableMultiSort: true`. Column visibility: bound to ColumnToggle state.

**Step 4: Assemble SessionsPage.vue**

SessionFilters at top, ColumnToggle to the right, SessionTable below. Pass filter state to store, which calls API with query params.

**Step 5: Commit**

```bash
git add apps/web/src/pages/SessionsPage.vue apps/web/src/components/sessions/
git commit -m "feat: build Sessions page with TanStack Table and virtual scrolling"
```

---

### Task 14: Build Session Detail page

**Files:**
- Create: `apps/web/src/pages/SessionDetailPage.vue`
- Create: `apps/web/src/components/detail/SessionHeader.vue`
- Create: `apps/web/src/components/detail/MessageList.vue`
- Create: `apps/web/src/components/detail/SessionToolBreakdown.vue`
- Create: `apps/web/src/components/detail/SessionCostWaterfall.vue`

**Step 1: Build SessionHeader.vue**

Displays: project path, git branch, start time, duration, message count, total cost, models used. Back button to /sessions.

**Step 2: Build MessageList.vue**

Virtual-scrolled list of messages. Each message card shows: type icon, timestamp, model (for assistant), tool name (for tool_use/tool_result), content preview (truncated, expandable), token count badge, cost badge, error indicator.

**Step 3: Build SessionToolBreakdown.vue**

Bar chart (horizontal): tool invocation counts for this session. Color-coded by tool type. Error rate shown as red portion.

**Step 4: Build SessionCostWaterfall.vue**

Stacked bar or waterfall chart showing cost accumulation over the session timeline. Each bar = one assistant message. Color = model.

**Step 5: Assemble SessionDetailPage.vue**

Tab navigation: Messages (default), Timeline (Task 16), Tools, Cost. SessionHeader always visible. Tab content below.

**Step 6: Commit**

```bash
git add apps/web/src/pages/SessionDetailPage.vue apps/web/src/components/detail/
git commit -m "feat: build Session Detail page with message list, tools, and cost views"
```

---

### Task 15: Build Live Monitor page

**Files:**
- Create: `apps/web/src/pages/LiveMonitorPage.vue`
- Create: `apps/web/src/components/live/LiveKpiBar.vue`
- Create: `apps/web/src/components/live/AgentTree.vue`
- Create: `apps/web/src/components/live/TaskProgress.vue`
- Create: `apps/web/src/components/live/LiveTimeline.vue`
- Create: `apps/web/src/components/live/LiveMessageFeed.vue`
- Create: `apps/web/src/components/live/SessionPicker.vue`

**Step 1: Build SessionPicker.vue**

Shows when multiple active sessions. Card for each session: project, branch, duration, messages, cost, state badge (green/yellow/grey). Click selects session.

**Step 2: Build LiveKpiBar.vue**

Real-time counters: Messages (with rate/min), Tokens In (with rate/min), Tokens Out, Cost (with rate), Tool Calls. Values update via SSE events. Animate number changes with `requestAnimationFrame`.

**Step 3: Build AgentTree.vue**

Tree view of main agent + subagents. Each node shows: status badge (running/completed), agent type, current tool, model, message count, token count. Subagents indented under main. Updates live via SSE.

**Step 4: Build TaskProgress.vue**

Renders todo list from SSE `todos:updated` events. Checkmark for completed, spinner for in_progress, circle for pending. Animated transitions when status changes.

**Step 5: Build LiveTimeline.vue**

Auto-scrolling mini Gantt chart. Simplified version of the full timeline (Task 16). Shows last 5 minutes. Swim lanes: User, Assistant, Tools, Subagents. Auto-appends new events. "Now" marker at right edge.

**Step 6: Build LiveMessageFeed.vue**

Auto-scrolling log of recent messages. Each entry: timestamp, type badge, content preview. Virtual-scrolled. Pause auto-scroll on manual scroll up, resume at bottom.

**Step 7: Assemble LiveMonitorPage.vue**

Layout: SessionPicker (conditional), LiveKpiBar, two-column (AgentTree + TaskProgress), LiveTimeline, LiveMessageFeed.

Connect to SSE via `useSSE` composable. Handle connection state (connecting/connected/disconnected).

**Step 8: Commit**

```bash
git add apps/web/src/pages/LiveMonitorPage.vue apps/web/src/components/live/
git commit -m "feat: build Live Monitor page with real-time agent tracking"
```

---

### Task 16: Build Advanced Timeline (Gantt/Flamegraph)

**Files:**
- Create: `apps/web/src/components/timeline/SessionTimeline.vue`
- Create: `apps/web/src/components/timeline/TimelineTooltip.vue`
- Create: `apps/web/src/components/timeline/useTimelineChart.ts`
- Create: `apps/web/src/pages/TimelineFullPage.vue`

**Step 1: Create useTimelineChart composable**

Encapsulates all ECharts logic for the timeline. Accepts `TimelineEvent[]` data.

Configure:
- `xAxis: { type: 'time' }` — session time range
- `yAxis: { type: 'category', data: ['User', 'Assistant', 'Tools', 'Subagents', 'Idle'] }` — swim lanes
- `series: [{ type: 'custom', renderItem: renderGanttBar }]` — custom renderer
- `dataZoom: [slider (x), inside (x), slider (y), inside (y)]` — all with `filterMode: 'weakFilter'`
- `tooltip: { trigger: 'item' }` — formatted with duration, tokens, model info
- Canvas renderer for performance

The `renderItem` function:
- Maps each event to a colored rectangle in its swim lane
- Color by type: user=blue, assistant=purple, tool_use=green, tool_result=green, error=red
- Idle gaps rendered as grey semi-transparent bars
- Bottleneck bars (>10s) get red border
- Nested bars (subagent tools) rendered at slightly lower y-offset within lane

**Step 2: Add minimap**

Second linked ECharts instance at smaller height. Shows full session range. Sync zoom with main chart via `dataZoom` event listeners and `dispatchAction`.

**Step 3: Add click-to-inspect**

On click event: capture `params.data`, compute pixel position, show `TimelineTooltip.vue` (Floating UI popover) with full event details: type, tool name, duration, tokens, input/output preview, error info.

**Step 4: Build SessionTimeline.vue**

Combines minimap + main timeline + controls (zoom in/out/fit/reset buttons). Receives session ID, fetches timeline data from API.

**Step 5: Build TimelineFullPage.vue**

Full-screen version of the timeline at `/sessions/:id/timeline`. Adds more vertical space for swim lanes.

**Step 6: Integrate into SessionDetailPage.vue Timeline tab**

**Step 7: Commit**

```bash
git add apps/web/src/components/timeline/ apps/web/src/pages/TimelineFullPage.vue
git commit -m "feat: build advanced Gantt/flamegraph timeline with zoom, minimap, and inspection"
```

---

### Task 17: Build Costs, Tools, Insights, and Settings pages

**Files:**
- Create: `apps/web/src/pages/CostsPage.vue`
- Create: `apps/web/src/pages/ToolsPage.vue`
- Create: `apps/web/src/pages/InsightsPage.vue`
- Create: `apps/web/src/pages/SettingsPage.vue`
- Create: `apps/web/src/components/costs/CostOverview.vue`
- Create: `apps/web/src/components/costs/CostByModel.vue`
- Create: `apps/web/src/components/costs/CostByDay.vue`
- Create: `apps/web/src/components/costs/CostForecast.vue`
- Create: `apps/web/src/components/tools/ToolUsageChart.vue`
- Create: `apps/web/src/components/tools/ToolErrorRate.vue`
- Create: `apps/web/src/components/tools/ToolFrequencyTable.vue`
- Create: `apps/web/src/components/InsightCard.vue`
- Create: `apps/web/src/components/settings/ThemeToggle.vue`
- Create: `apps/web/src/components/settings/PrivacyToggle.vue`

**Step 1: Build CostsPage.vue**

4 cards: CostOverview (total + average + trend), CostByModel (stacked bar chart), CostByDay (line chart), CostForecast (projection based on 7-day average, shown as dashed line extending 30 days).

**Step 2: Build ToolsPage.vue**

3 cards: ToolUsageChart (horizontal bar of invocation counts), ToolErrorRate (bar chart with error % overlay), ToolFrequencyTable (sortable table with columns: Tool, Count, Errors, Error %, Avg Tokens).

**Step 3: Build InsightsPage.vue**

List of InsightCard components. Each card shows: severity badge (color-coded), title, description, recommendation, affected session link. Filter by severity and category.

**Step 4: Build SettingsPage.vue**

ThemeToggle: 3-option radio (dark/light/high-contrast). Updates `data-theme` on `<html>`.
PrivacyToggle: switch with explanation text. Updates settings store.
Directory display (read-only): shows current scan directory.

**Step 5: Commit**

```bash
git add apps/web/src/pages/ apps/web/src/components/
git commit -m "feat: build Costs, Tools, Insights, and Settings pages"
```

---

## Phase 4: CLI, Integration & Polish

### Task 18: Build CLI package

**Files:**
- Create: `packages/cli/package.json`
- Create: `packages/cli/tsconfig.json`
- Create: `packages/cli/src/index.ts`
- Create: `packages/cli/src/banner.ts`

**Step 1: Create package.json with bin entry**

```json
{
  "name": "claude-session-intelligence",
  "version": "0.1.0",
  "description": "Local-first analytics dashboard for Claude Code usage",
  "bin": {
    "claude-session-intelligence": "./dist/index.js"
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsc",
    "dev": "tsx src/index.ts"
  },
  "dependencies": {
    "commander": "^14.0.0",
    "open": "^10.0.0",
    "@csi/server": "workspace:*"
  }
}
```

Note: The publishable package name is `claude-session-intelligence`. It references the server workspace package.

**Step 2: Create banner.ts**

ASCII art banner + startup info:

```
 ╔═══════════════════════════════════════════╗
 ║  Claude Session Intelligence v0.1.0       ║
 ║  Local-first analytics for Claude Code    ║
 ╠═══════════════════════════════════════════╣
 ║  Dashboard: http://localhost:3838         ║
 ║  Privacy mode: ON                         ║
 ║  Scanning: ~/.claude                      ║
 ║  Sessions indexed: 62                     ║
 ╚═══════════════════════════════════════════╝
```

**Step 3: Create src/index.ts**

```typescript
#!/usr/bin/env node
import { Command } from 'commander';
import { resolve } from 'path';
import { homedir } from 'os';
// ... imports

const program = new Command()
  .name('claude-session-intelligence')
  .description('Local-first analytics dashboard for Claude Code usage')
  .version('0.1.0')
  .option('--dir <path>', 'Directory to scan', resolve(homedir(), '.claude'))
  .option('--port <number>', 'Server port', '3838')
  .option('--no-open', 'Do not open browser automatically')
  .option('--privacy-mode', 'Enable privacy mode (default: true)', true)
  .action(async (options) => {
    // 1. Validate directory
    // 2. Initialize network guard
    // 3. Start Fastify server
    // 4. Run initial indexing
    // 5. Start file watcher
    // 6. Print banner
    // 7. Open browser (unless --no-open)
  });

program.parse();
```

**Step 4: Test locally**

Run: `cd packages/cli && pnpm dev -- --no-open`
Expected: Server starts, banner prints, no browser opens.

**Step 5: Commit**

```bash
git add packages/cli/
git commit -m "feat: build CLI package with commander arg parsing and startup sequence"
```

---

### Task 19: Production build pipeline

**Files:**
- Modify: `apps/web/vite.config.ts` — configure production build output
- Modify: `apps/server/src/app.ts` — serve static files from web build
- Modify: `packages/cli/src/index.ts` — resolve embedded static files
- Create: root `scripts/build.sh` — build all packages in order

**Step 1: Configure Vite production build**

Output to `apps/web/dist/`. Ensure assets are properly hashed.

**Step 2: Update server to serve embedded SPA**

In production: `@fastify/static` serves from the bundled `web/dist/` directory. SPA fallback: all non-`/api` routes serve `index.html`.

**Step 3: Create build script**

```bash
#!/bin/bash
pnpm -r --filter @csi/shared-types build
pnpm -r --filter @csi/cost-engine build
pnpm -r --filter @csi/insights-engine build
pnpm -r --filter @csi/session-parser build
pnpm -r --filter @csi/server build
pnpm -r --filter @csi/web build
pnpm -r --filter claude-session-intelligence build
```

**Step 4: Test full production build**

Run: `bash scripts/build.sh && node packages/cli/dist/index.js --no-open`
Expected: Server starts, serves Vue SPA at localhost:3838.

**Step 5: Commit**

```bash
git add scripts/ apps/ packages/
git commit -m "feat: implement production build pipeline with embedded SPA"
```

---

### Task 20: E2E smoke test

**Files:**
- Create: `tests/e2e/smoke.test.ts`
- Create: `tests/fixtures/sessions/sessions-index.json`

**Step 1: Write smoke test**

Uses Vitest. Starts the server programmatically pointing at the fixtures directory. Verifies:
- Server responds to `/api/health` with 200
- `/api/sessions` returns JSON array
- `/api/stats/overview` returns valid stats
- `/` serves HTML (the SPA)
- No outbound network connections occur (mock net.Socket)

**Step 2: Run test**

Run: `pnpm test -- tests/e2e/smoke.test.ts`
Expected: All PASS.

**Step 3: Commit**

```bash
git add tests/
git commit -m "test: add e2e smoke test for server startup and API endpoints"
```

---

### Task 21: Documentation and open-source files

**Files:**
- Create: `README.md`
- Create: `CONTRIBUTING.md`
- Create: `SECURITY.md`
- Update: `LICENSE` (already created in Task 1)

**Step 1: Write README.md**

Sections: Banner, What is this, Features (with screenshots placeholder), Quick Start, CLI Options, Privacy & Security, Architecture, Tech Stack, Development, Contributing, License. Include explicit privacy statement.

**Step 2: Write CONTRIBUTING.md**

Setup instructions, development workflow, PR guidelines, code style.

**Step 3: Write SECURITY.md**

Privacy guarantees, network isolation, PII handling, responsible disclosure.

**Step 4: Commit**

```bash
git add README.md CONTRIBUTING.md SECURITY.md
git commit -m "docs: add README, contributing guide, and security documentation"
```

---

## Phase Summary

| Phase | Tasks | What's Built |
|-------|-------|-------------|
| 1: Scaffolding | 1-5 | Monorepo, shared-types, cost-engine, session-parser, insights-engine |
| 2: Server | 6-9 | Fastify, SQLite, indexer, API routes, privacy middleware |
| 3: Frontend | 10-17 | Vue SPA, all pages, ECharts, timeline, live monitor |
| 4: Integration | 18-21 | CLI, build pipeline, e2e tests, documentation |

**Total**: 21 tasks, each with 5-9 concrete steps.

**Estimated commits**: ~21 focused commits.

**Dependencies**: Tasks within each phase are sequential. Phases 2 and 3 can partially parallelize (server routes and Vue scaffolding are independent).
