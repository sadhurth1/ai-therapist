export interface TherapyAgentMemory {
  userProfile: {
    emotionalState: string[]; //array of strings
    riskLevel: number;
    preferences: Record<string, any>; //an obj whose keys are string and value can be anything
  };
  sessionContext: {
    conversationThemes: string[];
    currentTechnique: string | null;
  };
}

export interface MessageAnalysis {
  emotionalState: string;
  riskLevel: number;
  themes: [];
  recommendedApproach: string;
  progressIndicators: string[];
}

export interface InngestResponse<T> {
  //<t> is a generic type parameter
  id: string;
  data: T;
}

export interface InngestSessionData {
  sessionId: string;
  userId: string;
  startTime: Date;
}

export interface InngestEventData {
  message?: string;
  history?: any[];
  memory?: TherapyAgentMemory;
  goals?: string[];
  systemPrompt?: string;
  sessionId?: string;
  userId?: string;
  startTime?: Date;
}

//uncomment later
//export type InngestMessageResponse=InngestResponse<InngestMessageData>;
//export type InngestSessionResponse=InngestResponse<InngestSessionData>;

export interface InngestEvent {
  name: string;
  data: InngestEventData;
}
