import { TMDBMovieDetails } from './movie';

export interface MovieRecommendation {
  movie: TMDBMovieDetails;
  reasoning: string;
  match_score: number; // 0-100
}

export interface MoodSession {
  current_mood: string;
  desired_mood: string;
  who_with: string[];
  rating: string[];
  duration: string[];
  type: string[];
  custom_instructions: string;
}
