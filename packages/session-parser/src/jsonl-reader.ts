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
