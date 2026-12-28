export type ChatMessage = { id: string; role: "student" | "teacher"; text: string; at: number };
export type SavedSession = { id: string; title: string; at: number; messages: ChatMessage[]; visual?: any };
