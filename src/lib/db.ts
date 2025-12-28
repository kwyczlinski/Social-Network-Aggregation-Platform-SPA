// Emulacja "bazy danych" w przeglądarce, wykorzystującej localStorage
// Teraz każda "tabela" ma osobny klucz w localStorage

import type {
  User,
  Post,
  UserRole,
  PostType,
  Session,
  Group,
} from "../types/types";

// Klucze localStorage dla różnych encji
const USERS_KEY = "social_aggregator_users";
const POSTS_KEY = "social_aggregator_posts";
const SESSIONS_KEY = "social_aggregator_sessions";
const GROUPS_KEY = "social_aggregator_groups";

type UserWithDbFields = User & {
  password: string; // niezabezpieczone, do przyszłej zmiany
};

// ---- Pomocnicze funkcje ----

function loadUsers(): UserWithDbFields[] {
  const data = localStorage.getItem(USERS_KEY);
  if (!data) {
    localStorage.setItem(USERS_KEY, JSON.stringify([]));
    return [];
  }
  return JSON.parse(data);
}

function saveUsers(users: UserWithDbFields[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function loadPosts(): Post[] {
  const data = localStorage.getItem(POSTS_KEY);
  if (!data) {
    localStorage.setItem(POSTS_KEY, JSON.stringify([]));
    return [];
  }
  return JSON.parse(data);
}

function savePosts(posts: Post[]) {
  localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
}

function loadSessions(): Session[] {
  const data = localStorage.getItem(SESSIONS_KEY);
  if (!data) {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([]));
    return [];
  }
  return JSON.parse(data);
}

function saveSessions(sessions: Session[]) {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

// ----- NOWE: Grupy -----
function loadGroups(): Group[] {
  const data = localStorage.getItem(GROUPS_KEY);
  if (!data) {
    localStorage.setItem(GROUPS_KEY, JSON.stringify([]));
    return [];
  }
  return JSON.parse(data);
}

function saveGroups(groups: Group[]) {
  localStorage.setItem(GROUPS_KEY, JSON.stringify(groups));
}

// Generuje unikalny id (podstawowy sposób)
function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

// Pomocnicza funkcja: Z tokenu (sesji) wyciągnij użytkownika
function getUserIdFromSession(token: string): string | undefined {
  const sessions = loadSessions();
  const session = sessions.find((s) => s.token === token);
  return session?.userId;
}

// Pomocnicza: Pobierz użytkownika wraz z rolą na podstawie sesji
function getActiveUserWithRole(token: string): UserWithDbFields | undefined {
  const users = loadUsers();
  const userId = getUserIdFromSession(token);
  if (!userId) return undefined;
  return users.find((u) => u.id === userId);
}

// API publiczne

export const db = {
  // --- GROUP CRUD START ---

  addGroup: ({
    token,
    name,
    userIds = undefined,
  }: {
    token: string;
    name: string;
    userIds?: string[];
  }): Group => {
    const groups = loadGroups();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    if (groups.find((g) => g.name === name)) {
      throw new Error("Grupa o takiej nazwie już istnieje");
    }
    const group: Group = {
      id: generateId(),
      name,
      ownerId: userId,
      userIds:
        userIds && userIds.length
          ? Array.from(new Set(userIds.concat(userId)))
          : [userId],
      isBlocked: false,
    };
    groups.push(group);
    saveGroups(groups);
    return group;
  },

  patchGroup: ({
    token,
    groupId,
    name,
  }: {
    token: string;
    groupId: string;
    name?: string;
  }): Group => {
    const groups = loadGroups();
    const userId = getUserIdFromSession(token);
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error("Nie znaleziono grupy");
    // only owner can update (or modify the logic here as appropriate)
    if (group.ownerId !== userId) {
      throw new Error("Tylko właściciel grupy może ją edytować");
    }
    if (typeof name === "string" && name.length > 0) {
      group.name = name;
    }
    saveGroups(groups);
    return group;
  },

  removeGroup: ({ token, groupId }: { token: string; groupId: string }) => {
    const groups = loadGroups();
    const userId = getUserIdFromSession(token);
    const index = groups.findIndex((g) => g.id === groupId);
    if (index === -1) throw new Error("Nie znaleziono grupy");
    const group = groups[index];
    // Only owner can remove
    if (group.ownerId !== userId) {
      throw new Error("Tylko właściciel grupy może ją usunąć");
    }
    groups.splice(index, 1);
    saveGroups(groups);
  },

  // --- Nowa funkcja: Blokuj/odblokuj grupę ---
  setGroupBlocked: ({
    token,
    groupId,
    isBlocked,
  }: {
    token: string;
    groupId: string;
    isBlocked: boolean;
  }) => {
    const groups = loadGroups();
    const user = getActiveUserWithRole(token);
    if (!user)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    if (user.role !== "ADMIN")
      throw new Error("Tylko administrator może blokować grupy");
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error("Nie znaleziono grupy");
    group.isBlocked = !!isBlocked;
    saveGroups(groups);
    return group;
  },

  getGroup: (id: string): Group | undefined => {
    const groups = loadGroups();
    return groups.find((g) => g.id === id);
  },

  getGroups: (): Group[] => {
    return loadGroups();
  },

  joinGroup: ({ token, groupId }: { token: string; groupId: string }) => {
    const groups = loadGroups();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error("Nie znaleziono grupy");
    if (group.isBlocked) throw new Error("Grupa jest zablokowana");
    if (!group.userIds.includes(userId)) {
      group.userIds.push(userId);
      saveGroups(groups);
    }
    return group;
  },

  leaveGroup: ({ token, groupId }: { token: string; groupId: string }) => {
    const groups = loadGroups();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const group = groups.find((g) => g.id === groupId);
    if (!group) throw new Error("Nie znaleziono grupy");
    if (group.isBlocked) throw new Error("Grupa jest zablokowana");
    // owner cannot leave their own group (or implement as needed)
    if (group.ownerId === userId) {
      throw new Error("Właściciel nie może opuścić własnej grupy");
    }
    group.userIds = group.userIds.filter((id) => id !== userId);
    saveGroups(groups);
    return group;
  },

  // --- GROUP CRUD END ---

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
    surname: string;
    password: string;
    email?: string;
    dateOfBirth?: string;
    phoneNumber?: string;
    role?: UserRole;
    bio?: string;
  }): UserWithDbFields => {
    const users = loadUsers();
    // Check for existence: user is unique by email and/or phone number
    if (
      users.find(
        (u) =>
          (email && u.email && u.email === email) ||
          (phoneNumber && u.phoneNumber && u.phoneNumber === phoneNumber)
      )
    ) {
      throw new Error(
        "Użytkownik o podanym adresie email lub numerze telefonu już istnieje"
      );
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
    users.push(user);
    saveUsers(users);
    return user;
  },

  // Aktualizuj wybrane dane użytkownika ("patch")
  patchUser: (
    token: string,
    updates: Partial<Omit<UserWithDbFields, "id" | "password">>
  ): UserWithDbFields => {
    const users = loadUsers();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const user = users.find((u) => u.id === userId);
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

    saveUsers(users);
    return user;
  },

  // Wygeneruj sesję/logowanie - teraz logowanie po email i haśle
  createSession: ({
    email,
    password,
  }: {
    email: string;
    password: string;
  }): string => {
    const users = loadUsers();
    const sessions = loadSessions();
    const user = users.find(
      (u) => u.email === email && u.password === password
    );
    if (!user) {
      throw new Error("Błędny login lub hasło");
    }
    if (user.isBlocked) throw new Error("Konto zablokowane");
    const token = generateId();
    sessions.push({ token, userId: user.id });
    saveSessions(sessions);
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
    const posts = loadPosts();
    const users = loadUsers();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const user = users.find((u) => u.id === userId);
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
    posts.push(post);
    savePosts(posts);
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
    const users = loadUsers();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const user = users.find((u) => u.id === userId);
    const target = users.find((u) => u.id === targetId);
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
    saveUsers(users);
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
    const posts = loadPosts();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const post = posts.find((p) => p.id === postId);
    if (!post) throw new Error("Nie znaleziono posta");
    if (action === "like" && !post.likes.includes(userId))
      post.likes.push(userId);
    if (action === "unlike")
      post.likes = post.likes.filter((id) => id !== userId);
    savePosts(posts);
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
    const posts = loadPosts();
    const userId = getUserIdFromSession(token);
    if (!userId)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    const post = posts.find((p) => p.id === postId);
    if (!post) throw new Error("Nie znaleziono posta");
    post.comments.push({
      userId,
      content,
      date: new Date().toISOString(),
    });
    savePosts(posts);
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
    const posts = loadPosts();
    const post = posts.find((p) => p.id === postId);
    if (!post) throw new Error("Nie znaleziono posta");
    post.isPublic = !!isPublic;
    savePosts(posts);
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
    const users = loadUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) throw new Error("Nie znaleziono użytkownika");
    user.isBlocked = !!isBlocked;
    saveUsers(users);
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
    const posts = loadPosts();
    const post = posts.find((p) => p.id === postId);
    if (!post) throw new Error("Nie znaleziono posta");
    post.isBlocked = !!isBlocked;
    savePosts(posts);
    return post;
  },

  getUser: (id: string): UserWithDbFields | undefined => {
    const users = loadUsers();
    return users.find((u) => u.id === id);
  },

  getPost: (id: string): Post | undefined => {
    const posts = loadPosts();
    return posts.find((p) => p.id === id);
  },

  getPosts: (): Post[] => {
    return loadPosts();
  },

  // Funkcja wyszukiwania użytkowników po imieniu lub nazwisku zaczynającym się od query (case-insensitive)
  searchUsers: (query: string): UserWithDbFields[] => {
    const users = loadUsers();
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];
    return users.filter((u) => {
      if (u.isBlocked) return false;
      const name = u.name.toLowerCase();
      const surname = (u.surname || "").toLowerCase();
      return (
        name.startsWith(normalizedQuery) || surname.startsWith(normalizedQuery)
      );
    });
  },

  // Funkcja wyszukiwania grup po nazwie zaczynającej się od query (case-insensitive)
  searchGroups: (query: string): Group[] => {
    const groups = loadGroups();
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];
    return groups.filter((g) => {
      if (g.isBlocked) return false;
      const name = g.name.toLowerCase();
      return name.startsWith(normalizedQuery);
    });
  },

  // Usuwanie sesji
  removeSession: (token: string) => {
    const sessions = loadSessions();
    const newSessions = sessions.filter((s) => s.token !== token);
    saveSessions(newSessions);
  },

  // --- Nowa funkcja: walidacja tokena sesji ---
  validateSessionToken: (token: string): boolean => {
    if (!token) return false;
    const sessions = loadSessions();
    return sessions.some((s) => s.token === token);
  },

  // Czyszczenie całej bazy - testy/dev
  clear: () => {
    localStorage.removeItem(USERS_KEY);
    localStorage.removeItem(POSTS_KEY);
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem(GROUPS_KEY);
  },
};
