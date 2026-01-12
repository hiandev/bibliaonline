export interface BibleBook {
  abbrev: string;
  name: string;
  testament: 'VT' | 'NT';
  chapters: string[][]; // Array of chapters, each containing array of verses
}

export interface Favorite {
  id: string;
  bookAbbrev: string;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
}

export type Theme = 'light' | 'dark' | 'sepia';

export interface AppState {
  theme: Theme;
  fontSize: number;
  favorites: Favorite[];
}
