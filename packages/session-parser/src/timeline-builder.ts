import type { SessionRecord, TimelineEvent } from '@csi/shared-types';

export function buildTimeline(records: SessionRecord[]): TimelineEvent[] {
  if (records.length === 0) return [];

  // Filter to only message-type records (skip system, progress, file-history-snapshot)
  const messageRecords = records.filter(
    (r): r is SessionRecord & { timestamp: string } =>
      (r.type === 'user' || r.type === 'assistant' || r.type === 'tool_use' || r.type === 'tool_result' || r.type === 'queue-operation') &&
      'timestamp' in r && typeof r.timestamp === 'string',
  );

  const events: TimelineEvent[] = [];
  const toolUseStarts = new Map<string, { timestamp: string; toolName: string; uuid: string }>();

  for (let i = 0; i < messageRecords.length; i++) {
    const record = messageRecords[i];

    switch (record.type) {
      case 'user': {
        const nextRecord = messageRecords[i + 1];
        const endTime = nextRecord ? nextRecord.timestamp : record.timestamp;
        const durationMs = new Date(endTime).getTime() - new Date(record.timestamp).getTime();
        events.push({
          id: record.uuid,
          lane: 'user',
          type: 'user',
          startTime: record.timestamp,
          endTime,
          durationMs: Math.max(0, durationMs),
          label: getMessagePreview(record),
          model: null,
          tokens: null,
          isError: false,
          parentId: null,
          toolName: null,
        });
        break;
      }
      case 'assistant': {
        const nextRecord = messageRecords[i + 1];
        const endTime = nextRecord ? nextRecord.timestamp : record.timestamp;
        const durationMs = new Date(endTime).getTime() - new Date(record.timestamp).getTime();
        const usage = record.message.usage;
        const totalTokens = usage
          ? usage.input_tokens + usage.output_tokens
          : null;
        events.push({
          id: record.uuid,
          lane: 'assistant',
          type: 'assistant',
          startTime: record.timestamp,
          endTime,
          durationMs: Math.max(0, durationMs),
          label: getAssistantPreview(record),
          model: record.message.model ?? null,
          tokens: totalTokens,
          isError: false,
          parentId: record.parentUuid,
          toolName: null,
        });
        break;
      }
      case 'tool_use': {
        toolUseStarts.set(record.uuid, {
          timestamp: record.timestamp,
          toolName: record.toolName,
          uuid: record.uuid,
        });
        break;
      }
      case 'tool_result': {
        const toolStart = toolUseStarts.get(record.parentUuid ?? '');
        const startTime = toolStart?.timestamp ?? record.timestamp;
        const durationMs = new Date(record.timestamp).getTime() - new Date(startTime).getTime();
        events.push({
          id: record.uuid,
          lane: 'tools',
          type: record.isError ? 'tool_error' : 'tool_result',
          startTime,
          endTime: record.timestamp,
          durationMs: Math.max(0, durationMs),
          label: record.toolName,
          model: null,
          tokens: null,
          isError: record.isError,
          parentId: record.parentUuid,
          toolName: record.toolName,
        });
        if (record.parentUuid) {
          toolUseStarts.delete(record.parentUuid);
        }
        break;
      }
    }
  }

  return events;
}

function getMessagePreview(record: SessionRecord & { type: 'user' }): string {
  const content = record.message.content;
  if (typeof content === 'string') return truncate(content, 80);
  if (Array.isArray(content) && content.length > 0) {
    const textBlock = content.find((b: Record<string, unknown>) => b.type === 'text') as { text?: string } | undefined;
    if (textBlock?.text) return truncate(textBlock.text, 80);
  }
  return 'User message';
}

function getAssistantPreview(record: SessionRecord & { type: 'assistant' }): string {
  const content = record.message.content;
  if (typeof content === 'string') return truncate(content, 80);
  if (Array.isArray(content)) {
    const textBlock = content.find((b) => b.type === 'text');
    if (textBlock && textBlock.type === 'text') return truncate(textBlock.text, 80);
    const toolBlock = content.find((b) => b.type === 'tool_use');
    if (toolBlock && toolBlock.type === 'tool_use') return `Tool: ${toolBlock.name}`;
  }
  return 'Assistant message';
}

function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 3) + '...';
}
