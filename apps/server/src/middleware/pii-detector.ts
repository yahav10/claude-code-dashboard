export interface PIIMatch {
  type: string;
  index: number;
  length: number;
}

export interface PIIDetectionResult {
  found: boolean;
  matches: PIIMatch[];
}

const PII_PATTERNS: Array<{ type: string; pattern: RegExp }> = [
  { type: 'email', pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { type: 'ipv4', pattern: /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g },
  { type: 'aws_key', pattern: /\b(?:AKIA|ABIA|ACCA|ASIA)[0-9A-Z]{16}\b/g },
  { type: 'api_key', pattern: /\b(?:sk-|pk-|rk-|ak-)[a-zA-Z0-9]{20,}\b/g },
  { type: 'jwt', pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
  { type: 'private_key', pattern: /-----BEGIN (?:RSA |EC |DSA )?PRIVATE KEY-----/g },
  { type: 'anthropic_key', pattern: /\bsk-ant-[a-zA-Z0-9-]{20,}\b/g },
  { type: 'openai_key', pattern: /\bsk-[a-zA-Z0-9]{20,}\b/g },
  { type: 'github_token', pattern: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b/g },
];

export function detectPII(text: string): PIIDetectionResult {
  const matches: PIIMatch[] = [];

  for (const { type, pattern } of PII_PATTERNS) {
    // Reset regex state
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      matches.push({
        type,
        index: match.index,
        length: match[0].length,
      });
    }
  }

  return {
    found: matches.length > 0,
    matches,
  };
}

export function redactPII(text: string): string {
  let result = text;
  const detection = detectPII(text);

  if (!detection.found) return result;

  // Sort matches by index descending so replacements don't shift positions
  const sorted = [...detection.matches].sort((a, b) => b.index - a.index);

  for (const match of sorted) {
    const before = result.slice(0, match.index);
    const after = result.slice(match.index + match.length);
    result = `${before}[REDACTED:${match.type}]${after}`;
  }

  return result;
}
