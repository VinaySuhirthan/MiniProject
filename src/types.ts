export type ContentType = 
  | 'blog' 
  | 'social_linkedin' 
  | 'social_x' 
  | 'product' 
  | 'newsletter' 
  | 'caption';

export type LengthPreset = 'short' | 'medium' | 'detailed';

export type GroundingStrictness = 'strict' | 'hybrid' | 'creative';

export interface ContentConfig {
  contentType: ContentType;
  topic: string;
  tone: string;
  targetAudience: string;
  lengthPreset: LengthPreset;
  language: string;
  keyPoints: string[];
  groundingStrictness: GroundingStrictness;
}

export interface GroundingTransparency {
  groundingStatus: string;
  sourceFacts: string[];
  creativeElements: string[];
  limitations: string;
  cadenceNote: string;
}

export interface GenerationMetrics {
  latencyMs: number;
  ttftMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  completionWords: number;
  tokensPerSecond: number;
  model: string;
  provider: string;
  sourceWordCount: number;
  timestamp: string;
  groundingStrictness?: GroundingStrictness;
  humanized?: boolean;
  tohumanSuccess?: boolean;
  tohumanWordsRemaining?: number | null;
  lines?: number;
  isConversational?: boolean;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  sourceMaterialAttached?: string;
  transparency?: GroundingTransparency | null;
  rawAnalysis?: string;
  metrics?: GenerationMetrics;
  config?: ContentConfig;
  isStreaming?: boolean;
  isError?: boolean;
  errorMessage?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
}

export interface ModelOption {
  id: string;
  name: string;
  parameterSize: string;
  type: string;
  recommended: boolean;
  description: string;
}

export interface AppSettings {
  apiKey: string;
  baseUrl: string;
  model: string;
  temperature: number;
  topP: number;
  researchMode: boolean;
  theme: 'dark' | 'light';
}

export interface BackendStatus {
  service: string;
  version: string;
  isConfigured: boolean;
  activeModel: string;
  baseUrl: string;
  verification?: {
    connected: boolean;
    status: string;
    message: string;
    model?: string;
  };
  availableModels: ModelOption[];
}
