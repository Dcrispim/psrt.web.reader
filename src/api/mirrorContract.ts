/** Types for the PSRT Mirror API — see docs/proposals/mirror-api.md. */

export interface Category {
  id: string;
  name: string;
}

export interface TitleSummary {
  sku: string;
  title: string;
  cover_url: string;
  categories: string[];
}

export interface Section {
  id: string;
  title: string;
  items: TitleSummary[];
}

export interface LibraryResponse {
  sections: Section[];
}

export interface CategoriesResponse {
  categories: Category[];
}

export interface ChapterMeta {
  chapter: string;
  title: string;
  published_at?: string;
}

export interface TitleDetail {
  sku: string;
  title: string;
  cover_url: string;
  categories: string[];
  description: string;
  chapters: {
    page: number;
    per_page: number;
    total: number;
    items: ChapterMeta[];
  };
}

export interface AssetResolution {
  url: string;
  expires_at?: string;
}
