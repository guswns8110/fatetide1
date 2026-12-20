import type { ArticleStatus, SynthesizedPatch } from '@/lib/types';

export interface QualityResult {
  score: number;
  status: ArticleStatus;
  notes: string;
}

export function evaluateArticleQuality(
  draft: SynthesizedPatch,
  rawCleanText: string
): QualityResult {
  let score = 0;
  const reasons: string[] = [];

  if (draft.seoTitle.length >= 25 && draft.seoTitle.length <= 82) {
    score += 20;
  } else {
    reasons.push(`title_len=${draft.seoTitle.length}`);
  }

  if (draft.seoDescription.length >= 70 && draft.seoDescription.length <= 170) {
    score += 15;
  } else {
    reasons.push(`desc_len=${draft.seoDescription.length}`);
  }

  if (draft.tldr.length >= 2 && draft.tldr.length <= 4) {
    score += 15;
  } else {
    reasons.push(`tldr_count=${draft.tldr.length}`);
  }

  if (draft.highlights.length >= 2) {
    score += 20;
  } else {
    reasons.push(`highlights_count=${draft.highlights.length}`);
  }

  if (draft.faqs.length >= 2) {
    score += 10;
  } else {
    reasons.push(`faqs_count=${draft.faqs.length}`);
  }

  if (rawCleanText.length >= 160) {
    score += 10;
  } else {
    reasons.push(`source_short=${rawCleanText.length}`);
  }

  // Basic duplicate summary detection inside highlights
  const uniqueHighlights = new Set(
    draft.highlights.map((h) => h.summary.toLowerCase().slice(0, 48))
  );
  if (draft.highlights.length > 0 && uniqueHighlights.size === draft.highlights.length) {
    score += 10;
  } else {
    reasons.push('duplicate_highlights');
  }

  const status: ArticleStatus = score >= 65 ? 'published' : 'held';
  const notes = reasons.length > 0 ? reasons.join(', ') : 'passed_all_checks';

  return { score, status, notes };
}
