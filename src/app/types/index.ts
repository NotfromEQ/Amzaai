export type AlertLevel = 'red' | 'yellow';
export type ConfidenceLevel = 'High' | 'Medium' | 'Low';
export type PrimaryAction = 'Call Now' | 'Schedule Review';

export interface PatternItem {
  icon: string;
  label: string;
  value: string;
  severity: 'critical' | 'warning' | 'normal';
}

export interface TriggerMetric {
  label: string;
  current: number;
  baseline: number;
  unit: string;
  deviation: number;
  direction: 'up' | 'down';
}

export interface TriggerBreakdown {
  sleep: TriggerMetric[];
  activity: TriggerMetric[];
  physiology: TriggerMetric[];
  behavior: TriggerMetric[];
}

export interface TimelinePoint {
  day: string;
  date: string;
  riskScore: number;
  sleepHours: number;
  hrv: number;
  activityIndex: number;
}

export interface SentinelAlert {
  id: string;
  level: AlertLevel;
  patientName: string;
  patientId: string;
  age: number;
  diagnosis: string;
  timestamp: string;
  minutesAgo: number;
  confidenceScore: number;
  confidenceLevel: ConfidenceLevel;
  patterns: PatternItem[];
  aiInsight: string;
  aiSummary: string;
  recommendedAction: string;
  primaryAction: PrimaryAction;
  triggerBreakdown: TriggerBreakdown;
  timeline: TimelinePoint[];
  escalationMinutes: number;
  escalationThreshold: number;
  lastEpisodeDate?: string;
  patternSimilarity?: number;
  attendingPhysician: string;
  caseManager: string;
  escalated: boolean;
  isNew?: boolean;
}
