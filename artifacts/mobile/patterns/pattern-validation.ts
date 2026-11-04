export type PatternSource = 'pdf' | 'ravelry';

export function patternFormError(input: {
  title: string;
  source: PatternSource;
  pdfUri: string;
  ravelryUrl: string;
}): string | null {
  if (!input.title.trim()) return 'Add a title for this pattern.';
  if (input.source === 'pdf' && !input.pdfUri) {
    return 'Choose a PDF file before saving.';
  }
  if (input.source !== 'ravelry') return null;

  try {
    const parsed = new URL(input.ravelryUrl.trim());
    if (
      parsed.protocol !== 'https:' ||
      !(parsed.hostname === 'ravelry.com' || parsed.hostname.endsWith('.ravelry.com'))
    ) {
      return 'Enter a secure link from ravelry.com.';
    }
  } catch {
    return 'Enter a valid Ravelry pattern URL.';
  }
  return null;
}
