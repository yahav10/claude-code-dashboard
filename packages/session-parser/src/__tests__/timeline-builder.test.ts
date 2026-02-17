import { describe, it, expect } from 'vitest';
import { buildTimeline } from '../timeline-builder';
import { parseSessionFile } from '../jsonl-reader';
import { resolve } from 'path';

const FIXTURES_DIR = resolve(__dirname, '../../../../tests/fixtures/sessions');

describe('buildTimeline', () => {
  it('produces timeline events from session records', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    const events = buildTimeline(records);

    expect(events.length).toBeGreaterThan(0);
  });

  it('assigns correct lanes to events', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    const events = buildTimeline(records);

    const lanes = new Set(events.map((e) => e.lane));
    expect(lanes.has('user')).toBe(true);
    expect(lanes.has('assistant')).toBe(true);
    expect(lanes.has('tools')).toBe(true);
  });

  it('marks error events correctly', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    const events = buildTimeline(records);

    const errorEvents = events.filter((e) => e.isError);
    expect(errorEvents.length).toBeGreaterThanOrEqual(1);
  });

  it('includes tool names on tool events', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'simple-session.jsonl'));
    const events = buildTimeline(records);

    const toolEvents = events.filter((e) => e.lane === 'tools');
    for (const ev of toolEvents) {
      expect(ev.toolName).toBeTruthy();
    }
  });

  it('produces events with valid timestamps', async () => {
    const { records } = await parseSessionFile(resolve(FIXTURES_DIR, 'multi-tool-session.jsonl'));
    const events = buildTimeline(records);

    for (const ev of events) {
      expect(new Date(ev.startTime).getTime()).not.toBeNaN();
      expect(ev.durationMs).toBeGreaterThanOrEqual(0);
    }
  });

  it('handles empty records', () => {
    const events = buildTimeline([]);
    expect(events).toHaveLength(0);
  });
});
