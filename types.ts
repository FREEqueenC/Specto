
export enum AppView {
  DASHBOARD = 'DASHBOARD',
  VISUAL_SCHEDULE = 'VISUAL_SCHEDULE',
  EMOTION_EXPLORER = 'EMOTION_EXPLORER',
  SENSORY_SPACE = 'SENSORY_SPACE',
  IMAGE_GENERATOR = 'IMAGE_GENERATOR',
  EARLY_NUMERACY = 'EARLY_NUMERACY',
  SPECTRUM_ASSESSMENT = 'SPECTRUM_ASSESSMENT'
}

export enum RepeatInterval {
  NONE = 'None',
  DAILY = 'Daily',
  WEEKLY = 'Weekly',
  MONTHLY = 'Monthly'
}

export interface ScheduleItem {
  id: string;
  title: string;
  imageUrl?: string;
  completed: boolean;
  time?: string;
  category?: string;
  repeatInterval?: RepeatInterval;
}

export interface EmotionLevel {
  label: string;
  color: string;
  emoji: string;
}

export interface VoiceMessage {
  text: string;
  audioUrl?: string;
}
