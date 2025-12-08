
export interface Stakeholder {
  name: string;
  role: string;
  notes?: string;
  email?: string;
}

export interface AgendaItem {
  id: string;
  time: string;
  duration: string;
  topic: string;
  description: string;
  speaker: string;
  dependencies?: string[];
  completed?: boolean;
}

export interface MeetingAgenda {
  title: string;
  overview: string;
  stakeholders: Stakeholder[];
  items: AgendaItem[];
  notes?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface UploadedFile {
  name: string;
  content: string;
  type: string;
}