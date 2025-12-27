
export enum Difficulty {
  EASY = 'Fácil',
  MEDIUM = 'Intermediário',
  HARD = 'Difícil'
}

export interface Question {
  id: number;
  module: string;
  difficulty: Difficulty;
  text: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  plateCode?: string;
}

export interface ExamAttempt {
  id: string;
  date: string;
  score: number;
  totalQuestions: number;
  isApproved: boolean;
  answers: Record<number, string>; // questionId -> selectedOption
  questions: Question[];
}

export interface UserSettings {
  timerEnabled: boolean;
  immediateFeedback: boolean;
}

export interface ThemeSummary {
  module: string;
  total: number;
  correct: number;
}
