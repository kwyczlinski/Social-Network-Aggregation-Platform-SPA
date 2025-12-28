// Emulacja "bazy danych" w przeglądarce, wykorzystującej localStorage
// Wszystkie operacje są synchroniczne, ponieważ localStorage jest API synchronicznym

import type { User, Post, UserRole, PostType, Session } from "../types/types";

const DB_KEY = "social_aggregator_db";

// Rozszerzony schemat danych w localStorage (jako JSON):
// {
//   users: UserWithDbFields[],
//   sessions: Session[],
//   posts: Post[]
// }

type UserWithDbFields = User & {
  password: string; // niebezpieczne do przyszłej zmiany
};

type DBData = {
  users: UserWithDbFields[];
  sessions: Session[];
  posts: Post[];
};

function loadDB(): DBData {
  const data = localStorage.getItem(DB_KEY);
  if (!data) {
    // Jeśli brak danych, zainicjalizuj pustą bazę
    const empty: DBData = { users: [], sessions: [], posts: [] };
    localStorage.setItem(DB_KEY, JSON.stringify(empty));
    return empty;
  }
  return JSON.parse(data);
}

function saveDB(db: DBData) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

// Generuje unikalny id (podstawowy sposób)
function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

// Pomocnicza funkcja: Z tokenu (sesji) wyciągnij użytkownika
function getUserIdFromSession(token: string): string | undefined {
  const dbData = loadDB();
  const session = dbData.sessions.find((s) => s.token === token);
  return session?.userId;
}

// API publiczne

export const db = {
  // Dodaj użytkownika - wszystkie możliwe dane
  addUser: ({
    name,
    surname,
    password,
    email,
    dateOfBirth,
    phoneNumber,
    role = "USER",
    bio,
  }: {
    name: string;
    surname?: string;
    password: string;
    email?: string;
    dateOfBirth?: string;
    phoneNumber?: string;
    role?: UserRole;
    bio?: string;
  }): UserWithDbFields => {
    const dbData = loadDB();
    // Check for existence: user is unique by name+surname combination
    if (
      dbData.users.find(
        (u) => u.name === name && (u.surname || "") === (surname || "")
      )
    ) {
      throw new Error("Użytkownik już istnieje");
    }
    const user: UserWithDbFields = {
      id: generateId(),
      password, // UWAGA: hasło niezaszyfrowane tylko do demo!
      name,
      surname,
      email,
      dateOfBirth,
      phoneNumber,
      role,
      friendIds: [],
      observedIds: [],
      isBlocked: false,
      bio,
    };
    dbData.users.push(user);
    saveDB(dbData);
    return user;
  },

  // Aktualizuj wybrane dane użytkownika ("patch")
  // token: string (session token), updates: Partial<Omit<UserWithDbFields, "id" | "password">>
  patchUser: (
    token: string,
    updates: Partial<Omit<UserWithDbFields, "id" | "password">>
  ): UserWithDbFields => {
    const dbData = loadDB();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const user = dbData.users.find((u) => u.id === userId);
    if (!user) throw new Error("Nie znaleziono użytkownika");

    // Omijamy edycję id, password
    const allowedKeys: (keyof typeof updates)[] = [
      "name",
      "surname",
      "email",
      "dateOfBirth",
      "phoneNumber",
      "role",
      "bio",
      "friendIds",
      "observedIds",
      "isBlocked",
    ];
    allowedKeys.forEach((key) => {
      if (typeof updates[key] !== "undefined") {
        (user as any)[key] = updates[key];
      }
    });

    saveDB(dbData);
    return user;
  },

  // Wygeneruj sesję/logowanie
  createSession: ({
    name,
    surname,
    password,
  }: {
    name: string;
    surname?: string;
    password: string;
  }): string => {
    const dbData = loadDB();
    const user = dbData.users.find(
      (u) =>
        u.name === name &&
        (u.surname || "") === (surname || "") &&
        u.password === password
    );
    if (!user) {
      throw new Error("Błędny login lub hasło");
    }
    if (user.isBlocked) throw new Error("Konto zablokowane");
    const token = generateId();
    dbData.sessions.push({ token, userId: user.id });
    saveDB(dbData);
    return token;
  },

  // Dodaj post
  addPost: ({
    token,
    type,
    content,
    pollOptions,
    isPublic = true,
  }: {
    token: string;
    type: PostType;
    content: string;
    pollOptions?: { id: string; label: string; votes: string[] }[];
    isPublic?: boolean;
  }): Post => {
    const dbData = loadDB();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const user = dbData.users.find((u) => u.id === userId);
    if (!user) throw new Error("Nie znaleziono użytkownika");
    const post: Post = {
      id: generateId(),
      authorId: userId,
      type,
      content,
      pollOptions,
      likes: [],
      createdAt: Date.now(),
      isBlocked: false,
      isPublic,
      comments: [],
    };
    dbData.posts.push(post);
    saveDB(dbData);
    return post;
  },

  // Zmień relacje - dodaj/usuń przyjaciela lub obserwowanego
  updateRelation: ({
    token,
    targetId,
    type,
    action,
  }: {
    token: string;
    targetId: string;
    type: "friend" | "observe";
    action: "add" | "remove";
  }) => {
    const dbData = loadDB();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const user = dbData.users.find((u) => u.id === userId);
    const target = dbData.users.find((u) => u.id === targetId);
    if (!user || !target) throw new Error("Nie znaleziono użytkownika");

    if (type === "friend") {
      let arr = user.friendIds;
      if (action === "add" && !arr.includes(targetId)) arr.push(targetId);
      if (action === "remove")
        user.friendIds = arr.filter((id) => id !== targetId);
    } else if (type === "observe") {
      let arr = user.observedIds;
      if (action === "add" && !arr.includes(targetId)) arr.push(targetId);
      if (action === "remove")
        user.observedIds = arr.filter((id) => id !== targetId);
    }
    saveDB(dbData);
    return user;
  },

  // Aktualizuj polubienia posta
  updatePostLike: ({
    token,
    postId,
    action,
  }: {
    token: string;
    postId: string;
    action: "like" | "unlike";
  }) => {
    const dbData = loadDB();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const post = dbData.posts.find((p) => p.id === postId);
    if (!post) throw new Error("Nie znaleziono posta");
    if (action === "like" && !post.likes.includes(userId))
      post.likes.push(userId);
    if (action === "unlike")
      post.likes = post.likes.filter((id) => id !== userId);
    saveDB(dbData);
    return post;
  },

  // Dodaj komentarz do posta
  addPostComment: ({
    token,
    postId,
    content,
  }: {
    token: string;
    postId: string;
    content: string;
  }) => {
    const dbData = loadDB();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const post = dbData.posts.find((p) => p.id === postId);
    if (!post) throw new Error("Nie znaleziono posta");
    post.comments.push({
      userId,
      content,
      date: new Date().toISOString(),
    });
    saveDB(dbData);
    return post;
  },

  // Zmień widoczność postu publiczny/niepubliczny
  setPostVisibility: ({
    postId,
    isPublic,
  }: {
    postId: string;
    isPublic: boolean;
  }) => {
    const dbData = loadDB();
    const post = dbData.posts.find((p) => p.id === postId);
    if (!post) throw new Error("Nie znaleziono posta");
    post.isPublic = !!isPublic;
    saveDB(dbData);
    return post;
  },

  // Blokuj/odblokuj użytkownika
  setUserBlocked: ({
    userId,
    isBlocked,
  }: {
    userId: string;
    isBlocked: boolean;
  }) => {
    const dbData = loadDB();
    const user = dbData.users.find((u) => u.id === userId);
    if (!user) throw new Error("Nie znaleziono użytkownika");
    user.isBlocked = !!isBlocked;
    saveDB(dbData);
    return user;
  },

  // Blokuj/odblokuj post
  setPostBlocked: ({
    postId,
    isBlocked,
  }: {
    postId: string;
    isBlocked: boolean;
  }) => {
    const dbData = loadDB();
    const post = dbData.posts.find((p) => p.id === postId);
    if (!post) throw new Error("Nie znaleziono posta");
    post.isBlocked = !!isBlocked;
    saveDB(dbData);
    return post;
  },

  getUser: (id: string): UserWithDbFields | undefined => {
    const dbData = loadDB();
    return dbData.users.find((u) => u.id === id);
  },

  getPost: (id: string): Post | undefined => {
    const dbData = loadDB();
    return dbData.posts.find((p) => p.id === id);
  },

  getPosts: (): Post[] => {
    const dbData = loadDB();
    return dbData.posts;
  },

  // Funkcja wyszukiwania użytkowników po imieniu lub nazwisku zaczynającym się od query (case-insensitive)
  searchUsers: (query: string): UserWithDbFields[] => {
    const dbData = loadDB();
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];
    return dbData.users.filter((u) => {
      const name = u.name.toLowerCase();
      const surname = (u.surname || "").toLowerCase();
      return (
        name.startsWith(normalizedQuery) || surname.startsWith(normalizedQuery)
      );
    });
  },

  // Usuwanie sesji
  removeSession: (token: string) => {
    const dbData = loadDB();
    dbData.sessions = dbData.sessions.filter((s) => s.token !== token);
    saveDB(dbData);
  },

  // Czyszczenie całej bazy - testy/dev
  clear: () => {
    localStorage.removeItem(DB_KEY);
  },
};
