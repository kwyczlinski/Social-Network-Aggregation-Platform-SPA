export interface User {
    id: string;
    name: string;
    avatar: string;
    friendIds: string[];
  }
  
  export interface Post {
    id: string;
    authorId: string;
    content: string;
    image?: string;
    likes: string[];
    createdAt: number;
  }