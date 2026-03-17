export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  productivityScore: number;
  totalStudyHours: number;
  tasksCompleted: number;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  xp: number;
  level: number;
  theme: "dark" | "light" | "purple" | "blue";
  createdAt: string;
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  category: string;
  completed: boolean;
  createdAt: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: "low" | "medium" | "high";
  deadline?: string;
  category?: string;
  completed: boolean;
  createdAt: string;
}

export interface StudySession {
  id: string;
  title?: string;
  type: "focus" | "break";
  duration: number; // in minutes
  startTime: string;
  endTime?: string;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  updatedAt: string;
  createdAt: string;
}
