export type ReferenceSource = { title: string; url: string; snippet: string };

export function parseMaterialOutput(raw: string): { body: string; points: string[] } {
  const text = String(raw || '').trim();
  if (!text) return { body: '', points: [] };

  const bodyMatch = text.match(/Body:\s*([\s\S]*?)(?:\n\s*Poin:|$)/i);
  const pointsMatch = text.match(/Poin:\s*([\s\S]*)$/i);
  const bodySection = bodyMatch ? bodyMatch[1].trim() : text;
  const pointsSection = pointsMatch ? pointsMatch[1].trim() : '';

  const points: string[] = [];
  if (pointsSection) {
    pointsSection.split(/\r?\n/).forEach((line) => {
      const trimmed = line.replace(/^[\-•\d\.\)\s]+/, '').trim();
      if (trimmed) points.push(trimmed);
    });
  }
  return { body: bodySection, points };
}

export function sanitizeReference(item: any): ReferenceSource | null {
  if (!item || typeof item !== 'object') return null;
  const title = String(item.title || item.name || '').trim().slice(0, 160);
  const url = String(item.url || item.link || '').trim();
  const snippet = String(item.snippet || item.summary || item.reason || '').trim().slice(0, 220);
  if (!title || !url || !/^https?:\/\//i.test(url)) return null;
  return { title, url, snippet };
}
