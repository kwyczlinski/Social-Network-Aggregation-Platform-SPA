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
  followedIds: string[];
  isBlocked: boolean;
  bio?: string;
}

export type PostType = "TEXT" | "IMAGE" | "POLL" | "VIDEO";
export type PollOption = { id: string; label: string; votes: string[] };

export type Comment = {
  id: string;
  authorId: string;
  content: string;
  createdAt: number;
};

export interface Post {
  id: string;
  authorId: string;
  type: PostType;
  isPublic: boolean;
  isBlocked: boolean;
  content: string;
  link?: string; // URL do obrazka lub filmu
  pollOptions?: PollOption[];
  likes: string[];
  comments: Comment[];
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  recipientId: string;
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
  senderId: string;
  message: string;
  type: "COMMENT" | "LIKE" | "FRIEND" | "FOLLOW" | "MESSAGE";
  isRead: boolean;
  createdAt: number;
}

export type Event = {
  id: string;
  title: string;
  description: string;
  date: string; // ISO format: "2024-05-20T18:00:00Z"
  participants: string[]; // Lista ID użytkowników
};
