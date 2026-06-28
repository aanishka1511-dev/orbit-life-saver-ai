export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
  durationMinutes: number;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string; // ISO string
  durationMinutes: number; // Estimated duration
  urgency: PriorityLevel;
  impact: PriorityLevel;
  effort: PriorityLevel;
  category: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'RISK';
  subTasks: SubTask[];
  createdAt: string;
  completedAt?: string; // ISO string when completed
  notes?: string;
}

export interface ActionPlanStep {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  timeRange: string; // e.g., "0-10m"
  completed: boolean;
}

export interface TaskActionPlan {
  taskId: string;
  totalDurationMinutes: number;
  steps: ActionPlanStep[];
  coachingTips?: string;
}

export interface DeadlineMitigationPlan {
  taskId: string;
  riskAssessment: string;
  emailDraft: string;
  messageDraft: string;
  reschedulingSuggestions: string[];
}

export interface WeeklyCoachingReport {
  timestamp: string;
  completedCount: number;
  pendingCount: number;
  atRiskCount: number;
  productivityScore: number; // 0 to 100
  behavioralAnalysis: string;
  actionableAdjustments: string[];
}

export type MoodType = 'HAPPY' | 'FOCUSED' | 'CALM' | 'TIRED' | 'STRESSED' | 'ANXIOUS' | 'ENERGETIC';

export interface MoodLog {
  id: string;
  timestamp: string; // ISO string
  mood: MoodType;
  score: number; // 1 to 5 representing energy/positivity
  notes?: string;
}

