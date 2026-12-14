import type { ApiDetails } from '../src/types.ts';

function escapeMarkdownText(value: string) {
  const singleLine = value.replace(/\s+/g, ' ');
  return singleLine.replace(/[\\`*_[\]#<>~&]/g, '\\$&');
}

export function formatApiMarkdown(api: ApiDetails) {
  const lines = [
    `# ${escapeMarkdownText(api.name)}`,
    '',
    `**Description** ${escapeMarkdownText(api.description)}`,
    '',
    `- **API ID** ${escapeMarkdownText(api.id)}`,
    `- **Category** ${escapeMarkdownText(api.category)}`,
    `- **Visibility** ${api.internal ? 'Internal' : 'Public'}`,
    '',
    '## Endpoints',
  ];

  if (api.endpoints.length === 0) {
    lines.push('', 'No endpoints are listed.');
  }

  for (const { method, path, summary } of api.endpoints) {
    lines.push('', `### ${method} ${escapeMarkdownText(path)}`, '', `**Summary** ${escapeMarkdownText(summary)}`);
  }

  return `${lines.join('\n')}\n`;
}
