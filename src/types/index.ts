export type UserRole = "USER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  surname: string;
  email: string;
  dateOfBirth: string;
  phoneNumber: string;
  role: UserRole;
  friendIds: string[];
  followedIds: string[];
  isBlocked: boolean;
  bio?: string;
}

export type PostType = "TEXT" | "IMAGE" | "POLL" | "VIDEO";
export type PollOption = { id: string; label: string; votes: string[] };

export interface Comment {
  id: string;
  authorId: string;
  content: string;
  createdAt: number;
}

export interface Post {
  id: string;
  authorId: string;
  type: PostType;
  isBlocked: boolean;
  content: string;
  link?: string; // URL do obrazka lub filmu
  pollOptions?: PollOption[];
  likes: string[];
  comments: Comment[];
  createdAt: number;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  messages: Message[];
  isRead: boolean;
}

export interface ConversationPreview {
  friendId: string;
  lastMessage?: Message;
  isRead: boolean;
}

export interface Session {
  session_token: string;
  userId: string;
  expiration: number;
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

export interface SocialEvent {
  id: string;
  organiserId: string;
  title: string;
  description: string;
  date: string;
  location: string;
  participants: string[];
}

export interface ModerationState {
  tab: { val: "users" | "posts"; set: (v: "users" | "posts") => void };
  onlyBlocked: { val: boolean; set: (v: boolean) => void };
  debouncedQuery: { val: string; set: (v: string) => void };
}
