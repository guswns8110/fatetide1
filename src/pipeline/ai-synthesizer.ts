import { GoogleGenAI } from '@google/genai';
import type { ArticleFaq, ArticleHighlight, HighlightCategory, SynthesizedPatch } from '@/lib/types';

export interface SynthesizerInput {
  gameTitle: string;
  announcementTitle: string;
  cleanContent: string;
  sourceUrl: string;
  publishedAtIso: string;
}

const PATCH_OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    versionLabel: {
      type: 'string',
      description: 'Short version or release label such as "Patch 7.38", "Hotfix", or "Season Update".',
    },
    seoTitle: {
      type: 'string',
      description: 'Compelling, factual English SEO title between 35 and 72 characters.',
    },
    seoDescription: {
      type: 'string',
      description: 'Clear meta description between 100 and 155 characters summarizing the real changes.',
    },
    tldr: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 concise factual takeaway bullets strictly grounded in the source text.',
    },
    highlights: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: ['New', 'Balance', 'Fixes', 'System'],
          },
          summary: { type: 'string' },
        },
        required: ['category', 'summary'],
      },
      description: '3 to 8 concrete patch highlights extracted from the source text.',
    },
    playerImpact: {
      type: 'string',
      description: 'One concise paragraph explaining how players will experience this update right away.',
    },
    faqs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          answer: { type: 'string' },
        },
        required: ['question', 'answer'],
      },
      description: '2 to 3 factual Q&A pairs answering search intent without inventing unstated dates or numbers.',
    },
  },
  required: [
    'versionLabel',
    'seoTitle',
    'seoDescription',
    'tldr',
    'highlights',
    'playerImpact',
    'faqs',
  ],
};

function detectVersionLabel(title: string): string {
  const versionMatch = title.match(/\b(v?\d+\.\d+(?:\.\d+)?[a-z]?|patch\s+\d+(?:\.\d+)?|season\s+\d+)\b/i);
  if (versionMatch) {
    return versionMatch[1].replace(/^(\d)/, 'v$1').trim();
  }
  if (/hotfix/i.test(title)) return 'Hotfix';
  if (/maintenance/i.test(title)) return 'Maintenance';
  if (/release notes/i.test(title)) return 'Release Notes';
  if (/update/i.test(title)) return 'Update';
  return 'Official Brief';
}

function classifyLine(line: string): HighlightCategory {
  if (/\b(fix|fixed|crash|bug|issue|resolved|corrected|prevent|glitch|error)\b/i.test(line)) {
    return 'Fixes';
  }
  if (/\b(buff|nerf|damage|cooldown|balance|health|cost|rate|reduced|increased|adjusted|tuned|rework)\b/i.test(line)) {
    return 'Balance';
  }
  if (/\b(server|performance|fps|latency|matchmaking|anti-cheat|stability|driver|ui|hud|localization|audio|settings)\b/i.test(line)) {
    return 'System';
  }
  return 'New';
}

function buildFallbackSynthesis(input: SynthesizerInput): SynthesizedPatch {
  const versionLabel = detectVersionLabel(input.announcementTitle);
  const rawLines = input.cleanContent
    .split(/\n+/)
    .map((l) => l.replace(/^[-•*–—\d.)\s]+/, '').trim())
    .filter((l) => l.length >= 24 && l.length <= 240);

  // Deduplicate similar lines while preserving order
  const uniqueLines: string[] = [];
  const seen = new Set<string>();
  for (const line of rawLines) {
    const key = line.toLowerCase().slice(0, 60);
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueLines.push(line);
  }

  // Fallback sentence split when announcements are paragraph-style
  const candidates =
    uniqueLines.length >= 3
      ? uniqueLines
      : input.cleanContent
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length >= 28 && s.length <= 240);

  const highlights: ArticleHighlight[] = candidates.slice(0, 7).map((line) => ({
    category: classifyLine(line),
    summary: line.replace(/\s+/g, ' ').trim(),
  }));

  if (highlights.length === 0) {
    highlights.push({
      category: 'System',
      summary: `Official announcement published for ${input.gameTitle}: "${input.announcementTitle}".`,
    });
  }

  const tldr = candidates.slice(0, 3).map((s) => s.replace(/\s+/g, ' ').trim());
  if (tldr.length < 2) {
    tldr.push(`Published via the official Steam announcement feed for ${input.gameTitle}.`);
  }

  const categoryCounts = highlights.reduce<Record<string, number>>((acc, h) => {
    acc[h.category] = (acc[h.category] ?? 0) + 1;
    return acc;
  }, {});

  const focusSummary = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${v} ${k.toLowerCase()} note${v > 1 ? 's' : ''}`)
    .join(', ');

  const publishedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(input.publishedAtIso));

  const baseTitle = input.announcementTitle.toLowerCase().includes(input.gameTitle.toLowerCase())
    ? `${input.announcementTitle} — Summary & Key Changes`
    : `${input.gameTitle}: ${input.announcementTitle} Summary`;

  const seoTitle = baseTitle.length > 74 ? `${baseTitle.slice(0, 71).trim()}...` : baseTitle;
  const seoDescriptionRaw = `${input.gameTitle} ${versionLabel} (${publishedDate}) key changes: ${tldr[0]}`;
  const seoDescription =
    seoDescriptionRaw.length > 158
      ? `${seoDescriptionRaw.slice(0, 155).trim()}...`
      : seoDescriptionRaw;

  const playerImpact = `This ${versionLabel.toLowerCase()} entry for ${input.gameTitle} compiles ${focusSummary} from the official Steam announcement published on ${publishedDate}. Players should review the categorized changes below before jumping into matchmaking or co-op sessions, and check the linked primary source for complete fine-print notes.`;

  const faqs: ArticleFaq[] = [
    {
      question: `What is included in the latest ${input.gameTitle} (${versionLabel}) announcement?`,
      answer: tldr[0] || `See the full structured change breakdown extracted from the official ${input.gameTitle} Steam feed.`,
    },
    {
      question: `When was this ${input.gameTitle} update published?`,
      answer: `The official announcement was published on ${publishedDate} UTC via Steam's official news feed.`,
    },
    {
      question: `Where can I read the complete official ${input.gameTitle} patch notes?`,
      answer: `Use the verified primary source link on this page to open the original announcement directly on Steam.`,
    },
  ];

  return {
    versionLabel,
    seoTitle,
    seoDescription,
    tldr,
    highlights,
    playerImpact,
    faqs,
    aiMode: 'structured-fallback',
  };
}

function clampString(value: unknown, fallback: string, maxLen = 400): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (!trimmed) return fallback;
  return trimmed.length > maxLen ? `${trimmed.slice(0, maxLen - 3).trim()}...` : trimmed;
}

export async function synthesizePatchArticle(input: SynthesizerInput): Promise<SynthesizedPatch> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

  if (!apiKey) {
    return buildFallbackSynthesis(input);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      `Game: ${input.gameTitle}`,
      `Official Announcement Title: ${input.announcementTitle}`,
      `Published (UTC): ${input.publishedAtIso}`,
      `Source URL: ${input.sourceUrl}`,
      '',
      'Cleaned Official Source Text:',
      input.cleanContent.slice(0, 6000),
    ].join('\n');

    const response = await ai.interactions.create({
      model,
      store: false,
      system_instruction:
        'You are a factual gaming news editor for an English-language live tracker. Produce concise, search-friendly structured JSON strictly grounded in the provided official Steam announcement. Never invent dates, prices, balance numbers, or unmentioned features. Avoid clickbait and fluff.',
      input: prompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: PATCH_OUTPUT_SCHEMA,
      },
    });

    const rawText = response.output_text;
    if (!rawText) {
      return buildFallbackSynthesis(input);
    }

    const parsed = JSON.parse(rawText) as Partial<SynthesizedPatch>;
    const fallback = buildFallbackSynthesis(input);

    const validCategories = new Set<HighlightCategory>(['New', 'Balance', 'Fixes', 'System']);
    const highlights: ArticleHighlight[] = Array.isArray(parsed.highlights)
      ? parsed.highlights
          .filter((h) => h && typeof h.summary === 'string' && h.summary.trim().length > 10)
          .slice(0, 8)
          .map((h) => ({
            category: validCategories.has(h.category as HighlightCategory)
              ? (h.category as HighlightCategory)
              : 'System',
            summary: clampString(h.summary, '', 260),
          }))
      : fallback.highlights;

    const tldr = Array.isArray(parsed.tldr)
      ? parsed.tldr
          .filter((t) => typeof t === 'string' && t.trim().length > 12)
          .slice(0, 4)
          .map((t) => clampString(t, '', 220))
      : fallback.tldr;

    const faqs: ArticleFaq[] = Array.isArray(parsed.faqs)
      ? parsed.faqs
          .filter((f) => f && typeof f.question === 'string' && typeof f.answer === 'string')
          .slice(0, 3)
          .map((f) => ({
            question: clampString(f.question, '', 160),
            answer: clampString(f.answer, '', 320),
          }))
      : fallback.faqs;

    return {
      versionLabel: clampString(parsed.versionLabel, fallback.versionLabel, 32),
      seoTitle: clampString(parsed.seoTitle, fallback.seoTitle, 80),
      seoDescription: clampString(parsed.seoDescription, fallback.seoDescription, 165),
      tldr: tldr.length >= 2 ? tldr : fallback.tldr,
      highlights: highlights.length >= 2 ? highlights : fallback.highlights,
      playerImpact: clampString(parsed.playerImpact, fallback.playerImpact, 600),
      faqs: faqs.length >= 2 ? faqs : fallback.faqs,
      aiMode: `gemini:${model}`,
    };
  } catch (err) {
    console.warn(
      `[AI Synthesizer] Falling back for "${input.announcementTitle}":`,
      err instanceof Error ? err.message : String(err)
    );
    return buildFallbackSynthesis(input);
  }
}
