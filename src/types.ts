export type WorkoutType = 'Run' | 'Walk' | 'Gym' | 'Cycle' | 'Yoga' | 'Other';

export interface Workout {
  id?: string;
  userId: string;
  type: WorkoutType;
  duration: number;
  calories: number;
  timestamp: any; // Firestore Timestamp
  notes?: string;
}

export interface UserStats {
  todayCalories: number;
  todayDuration: number;
  weeklyWorkouts: { day: string; calories: number }[];
}
