export type UserRole = "USER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  surname?: string;
  email?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  role: UserRole;
  friendIds: string[];
  observedIds: string[];
  isBlocked: boolean;
  bio?: string;
}

export type PostType = "TEXT" | "IMAGE" | "POLL" | "VIDEO";

export interface Post {
  id: string;
  authorId: string;
  type: PostType;
  isPublic: boolean;
  isBlocked: boolean;
  content: string; // Tekst posta, URL do obrazka lub filmu
  pollOptions?: { id: string; label: string; votes: string[] }[]; // ID userów w votes
  likes: string[]; // Tablica ID userów (Optimistic UI)
  comments: {
    id: string;
    userId: string;
    content: string;
    date: string;
  }[];
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  messages: ChatMessage[];
  lastMessageTimestamp: number;
}

export interface Session {
  session_token: string;
  userId: string;
}

export interface Notification {
  id: string;
  recipientId: string;
  actorId: string;
  message: string;
  type: "comment" | "like" | "group_invite" | "friend_invite";
  isRead: boolean;
  createdAt: number;
}
