import { ReviewForSummary, tidyPhrases } from './review-summarizer';

/**
 * Free, built-in summary used when no AI key is set or the AI call fails. It
 * counts which parts of the film reviewers mention and whether each mention is
 * positive or negative, using a fixed word list plus the review's star rating.
 * No AI is involved, and the page labels it that way.
 */

type Aspect = { words: string[]; liked: string; disliked: string };

const ASPECTS: Record<string, Aspect> = {
  action: { words: ['action', 'fight', 'fights', 'stunt', 'stunts', 'chase'], liked: 'Action scenes', disliked: 'Action scenes' },
  acting: { words: ['acting', 'performance', 'performances', 'cast', 'actor', 'actress', 'lead', 'chemistry'], liked: 'Performances', disliked: 'Performances' },
  story: { words: ['story', 'plot', 'script', 'writing', 'screenplay'], liked: 'Story', disliked: 'Weak story' },
  pace: { words: ['pace', 'pacing', 'slow', 'drags', 'drag', 'dragged', 'lengthy', 'long', 'runtime'], liked: 'Pacing', disliked: 'Slow pacing' },
  music: { words: ['music', 'songs', 'song', 'soundtrack', 'bgm', 'score'], liked: 'Music', disliked: 'Music' },
  visuals: { words: ['visual', 'visuals', 'vfx', 'cgi', 'effects', 'cinematography', 'camera'], liked: 'Visuals', disliked: 'Visual effects' },
  comedy: { words: ['funny', 'comedy', 'humour', 'humor', 'jokes', 'laugh', 'laughs'], liked: 'Humour', disliked: 'Jokes' },
  sound: { words: ['sound', 'audio', 'dolby', 'atmos'], liked: 'Sound', disliked: 'Sound' },
  ending: { words: ['ending', 'climax', 'finale', 'twist'], liked: 'Ending', disliked: 'Ending' },
  emotion: { words: ['emotional', 'moving', 'touching', 'heart', 'tears'], liked: 'Emotional moments', disliked: 'Emotional scenes' },
};

// "slow" and "drags" are complaints by themselves, whatever the rating says
const ALWAYS_NEGATIVE = new Set(['slow', 'drags', 'drag', 'dragged', 'lengthy']);

const POSITIVE = new Set([
  'great', 'amazing', 'loved', 'love', 'brilliant', 'good', 'fantastic', 'superb', 'worth', 'awesome',
  'excellent', 'beautiful', 'fun', 'best', 'stunning', 'solid', 'enjoyed', 'perfect', 'gripping', 'mindblowing',
]);
const NEGATIVE = new Set([
  'bad', 'poor', 'weak', 'thin', 'boring', 'slow', 'drags', 'drag', 'dragged', 'predictable', 'confusing',
  'worst', 'meh', 'loud', 'cringe', 'flat', 'messy', 'disappointing', 'overlong', 'lengthy', 'average',
]);

const NEGATIONS = new Set(['not', 'never', 'no', 'didn', 'wasn', 'isn', 'doesn', 'don', 'wasnt', 'didnt', 'isnt', 'dont']);

const words = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];

// Positive (+1), negative (-1) or unclear (0) for one sentence of a review
const sentenceTone = (tokens: string[], rating: number) => {
  let score = 0;
  for (const t of tokens) {
    if (POSITIVE.has(t)) score += 1;
    if (NEGATIVE.has(t)) score -= 1;
  }
  if (tokens.some((t) => NEGATIONS.has(t))) score = -score;
  if (score !== 0) return Math.sign(score);
  if (rating >= 4) return 1;
  if (rating <= 2) return -1;
  return 0;
};

const overallLead = (shareHigh: number, shareLow: number) => {
  if (shareHigh >= 0.75) return 'Most viewers loved it';
  if (shareHigh >= 0.55) return 'Most viewers enjoyed it';
  if (shareLow >= 0.6) return "Most viewers didn't enjoy it";
  if (shareLow >= 0.4) return 'Many viewers were disappointed';
  return 'Opinions are split';
};

const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export function digestReviews(reviews: ReviewForSummary[]) {
  const tally: Record<string, { pos: number; neg: number }> = {};
  for (const key of Object.keys(ASPECTS)) tally[key] = { pos: 0, neg: 0 };

  for (const review of reviews) {
    // Count each aspect once per review, so one long review can't dominate
    const seen = new Map<string, number>();
    for (const sentence of review.comment.split(/[.!?\n]+/)) {
      const tokens = words(sentence);
      if (tokens.length === 0) continue;
      const tone = sentenceTone(tokens, review.rating);
      for (const [key, aspect] of Object.entries(ASPECTS)) {
        const hit = tokens.find((t) => aspect.words.includes(t));
        if (!hit) continue;
        const aspectTone = ALWAYS_NEGATIVE.has(hit) ? -1 : tone;
        if (aspectTone !== 0 && !seen.has(key)) seen.set(key, aspectTone);
      }
    }
    for (const [key, tone] of seen) {
      if (tone > 0) tally[key].pos += 1;
      else tally[key].neg += 1;
    }
  }

  // Need at least two mentions once there are enough reviews to compare
  const minMentions = reviews.length >= 5 ? 2 : 1;
  const ranked = (side: 'pos' | 'neg') =>
    Object.entries(tally)
      .filter(([, t]) => t[side] >= minMentions && t[side] > t[side === 'pos' ? 'neg' : 'pos'])
      .sort((a, b) => b[1][side] - a[1][side])
      .map(([key]) => key);

  const likedKeys = ranked('pos').slice(0, 3);
  const dislikedKeys = ranked('neg').slice(0, 3);

  const n = reviews.length;
  const high = reviews.filter((r) => r.rating >= 4).length;
  const low = reviews.filter((r) => r.rating <= 2).length;
  let summary = `${overallLead(high / n, low / n)}: ${high} of ${n} gave it 4 stars or more.`;

  const praised = likedKeys.slice(0, 2).map((k) => ASPECTS[k].liked.toLowerCase());
  const criticised = dislikedKeys.slice(0, 2).map((k) => ASPECTS[k].disliked.toLowerCase());
  // Lead with whichever side most reviewers took
  if (praised.length && criticised.length && low > high) {
    summary += ` Common complaints were ${joinNames(criticised)}, though some liked the ${joinNames(praised)}.`;
  } else if (praised.length && criticised.length) {
    summary += ` Reviewers praised the ${joinNames(praised)}, while some mentioned ${joinNames(criticised)}.`;
  } else if (praised.length) {
    summary += ` Reviewers often praised the ${joinNames(praised)}.`;
  } else if (criticised.length) {
    summary += ` A common complaint was ${joinNames(criticised)}.`;
  }

  return {
    summary,
    liked: tidyPhrases(likedKeys.map((k) => ASPECTS[k].liked)),
    disliked: tidyPhrases(dislikedKeys.map((k) => ASPECTS[k].disliked)),
  };
}
