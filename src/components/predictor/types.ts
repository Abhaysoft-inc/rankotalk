export const CATEGORIES = ['OPEN', 'EWS', 'OBC-NCL', 'SC', 'ST'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Gender = 'neutral' | 'female';
export type Chance = 'safe' | 'moderate' | 'reach';
export type InstituteType = 'NIT' | 'IIIT' | 'GFTI' | 'IIT' | 'IISc';

/** JoSAA quota codes: All India, Home State, Other State, and the split home state seats at NIT Goa (GO) and NIT Srinagar (JK, LA). */
export type Quota = 'AI' | 'HS' | 'OS' | 'GO' | 'JK' | 'LA';

/** One past closing rank for one seat group. This is the contract the data source must match. */
export interface CutoffRow {
  institute: string;
  slug: string;
  type: InstituteType;
  state: string;
  program: string;
  category: Category;
  /** CRL rank for OPEN, category rank for the other categories. */
  closingRank: number;
  quota: Quota;
  /** Home states this seat is for, or for OS seats, the home states it excludes. Not set for AI seats. */
  quotaStates?: string[];
  /** Female-only pool. */
  female: boolean;
}

export interface PredictInput {
  /** CRL for OPEN, category rank for the other categories. */
  rank: number;
  category: Category;
  gender: Gender;
  homeState?: string;
  exam?: 'main' | 'advanced';
}

export interface PredictResult extends CutoffRow {
  chance: Chance;
}
