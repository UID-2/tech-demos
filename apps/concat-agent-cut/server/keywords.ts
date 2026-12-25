const TRIM_KEYWORDS = ["dead air", "remove pauses", "silence", "silent", "trim", "cut"];
const CAPTION_KEYWORDS = ["caption", "subtitle"];
const TITLE_KEYWORDS = ["title card", "intro text", "title"];

export type Intents = {
  trim: boolean;
  captions: boolean;
  title: boolean;
  titleText: string;
};

const DEFAULT_TITLE = "Concat Agent Cut";

function mentions(text: string, keyword: string): boolean {
  if (keyword.includes(" ")) return text.includes(keyword);
  return new RegExp(`\\b${keyword}s?\\b`).test(text);
}

export function detectIntents(request: string): Intents {
  const text = request.toLowerCase();
  const quoted = /"([^"]+)"|'([^']+)'/.exec(request);
  const fromQuote = (quoted?.[1] ?? quoted?.[2] ?? "").trim();
  return {
    trim: TRIM_KEYWORDS.some((keyword) => mentions(text, keyword)),
    captions: CAPTION_KEYWORDS.some((keyword) => mentions(text, keyword)),
    title: TITLE_KEYWORDS.some((keyword) => mentions(text, keyword)),
    titleText: fromQuote || DEFAULT_TITLE,
  };
}
