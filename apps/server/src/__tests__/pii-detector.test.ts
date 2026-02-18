import { describe, it, expect } from 'vitest';
import { detectPII, redactPII } from '../middleware/pii-detector';

describe('detectPII', () => {
  it('detects email addresses', () => {
    const result = detectPII('Contact us at user@example.com for help');
    expect(result.found).toBe(true);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].type).toBe('email');
  });

  it('detects IPv4 addresses', () => {
    const result = detectPII('Server running on 192.168.1.100');
    expect(result.found).toBe(true);
    expect(result.matches[0].type).toBe('ipv4');
  });

  it('detects AWS access keys', () => {
    const result = detectPII('key: AKIAIOSFODNN7EXAMPLE');
    expect(result.found).toBe(true);
    expect(result.matches[0].type).toBe('aws_key');
  });

  it('detects API keys with common prefixes', () => {
    const result = detectPII('token: sk-1234567890abcdefghijklmn');
    expect(result.found).toBe(true);
    expect(result.matches.some((m) => m.type === 'api_key' || m.type === 'openai_key')).toBe(true);
  });

  it('detects JWTs', () => {
    const result = detectPII(
      'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U',
    );
    expect(result.found).toBe(true);
    expect(result.matches[0].type).toBe('jwt');
  });

  it('detects private key headers', () => {
    const result = detectPII('-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAK...');
    expect(result.found).toBe(true);
    expect(result.matches[0].type).toBe('private_key');
  });

  it('detects Anthropic API keys', () => {
    const result = detectPII('ANTHROPIC_API_KEY=sk-ant-api03-xxxxxxxxxxxxxxxxxxxxxxxxxxxx');
    expect(result.found).toBe(true);
    expect(result.matches.some((m) => m.type === 'anthropic_key')).toBe(true);
  });

  it('detects GitHub tokens', () => {
    const result = detectPII('GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx');
    expect(result.found).toBe(true);
    expect(result.matches[0].type).toBe('github_token');
  });

  it('returns no matches for normal text', () => {
    const result = detectPII('This is a normal message about writing code and fixing bugs');
    expect(result.found).toBe(false);
    expect(result.matches).toHaveLength(0);
  });

  it('returns no matches for common words that look similar', () => {
    const result = detectPII('The project path is /Users/dev/my-project');
    expect(result.found).toBe(false);
  });
});

describe('redactPII', () => {
  it('replaces email with redacted marker', () => {
    const result = redactPII('Contact user@example.com');
    expect(result).toBe('Contact [REDACTED:email]');
    expect(result).not.toContain('user@example.com');
  });

  it('replaces multiple PII types', () => {
    const result = redactPII('Email: admin@test.com IP: 10.0.0.1');
    expect(result).toContain('[REDACTED:email]');
    expect(result).toContain('[REDACTED:ipv4]');
    expect(result).not.toContain('admin@test.com');
    expect(result).not.toContain('10.0.0.1');
  });

  it('leaves clean text unchanged', () => {
    const text = 'This is a normal log message';
    expect(redactPII(text)).toBe(text);
  });

  it('handles JWT redaction', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U';
    const result = redactPII(`Token: ${jwt}`);
    expect(result).toContain('[REDACTED:jwt]');
    expect(result).not.toContain(jwt);
  });
});
