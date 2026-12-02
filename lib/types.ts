
export type ApiJournal = {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  citations: number;
  source: string;
  publisher?: string;
  abstract?: string;
  doi?: string;
  url?: string;
  pdf_url?: string;
};
