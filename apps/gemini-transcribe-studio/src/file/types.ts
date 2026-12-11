export type TranscriptWord = {
  text: string;
  start: number | null;
  end: number | null;
  speaker: string;
};

export type SpeakerTurn = {
  speaker: string;
  words: TranscriptWord[];
};

export type LiveSegment = {
  text: string;
  languageCode?: string;
  arrivedAt: number;
};
