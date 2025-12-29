// Emulacja "bazy danych" w przeglądarce, wykorzystującej localStorage

import type {
  User,
  Post,
  UserRole,
  PostType,
  Session,
  Group,
  Notification,
} from "@/types/types";

// Klucze localStorage dla różnych encji
const USERS_KEY = "social_aggregator_users";
const POSTS_KEY = "social_aggregator_posts";
const SESSIONS_KEY = "social_aggregator_sessions";
const GROUPS_KEY = "social_aggregator_groups";
const NOTIFICATIONS_KEY = "social_aggregator_notifications";

// dodawanie pustych localStorage
if (typeof window !== "undefined") {
  [USERS_KEY, POSTS_KEY, SESSIONS_KEY, GROUPS_KEY, NOTIFICATIONS_KEY].forEach(
    (key) => {
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify([]));
      }
    }
  );
}

type UserWithPassword = User & {
  password: string; // niezabezpieczone, do przyszłej zmiany
};

// --- Generic Storage Factory ---

const createStore = <T>(key: string) => ({
  load: (): T[] => {
    const data = localStorage.getItem(key);
    if (!data) {
      localStorage.setItem(key, JSON.stringify([]));
      return [];
    }
    return JSON.parse(data) as T[];
  },
  save: (data: T[]) => localStorage.setItem(key, JSON.stringify(data)),
  updateItem: (id: string, callback: (item: T) => void): T => {
    const items = JSON.parse(localStorage.getItem(key) || "[]") as T[];
    const item = items.find((i: any) => i.id === id);
    if (!item) throw new Error("Not found");
    callback(item);
    localStorage.setItem(key, JSON.stringify(items));
    return item;
  },
});

const UserStore = createStore<UserWithPassword>(USERS_KEY);
const GroupStore = createStore<Group>(GROUPS_KEY);
const PostStore = createStore<Post>(POSTS_KEY);
const SessionStore = createStore<Session>(SESSIONS_KEY);
const NotificationStore = createStore<Notification>(NOTIFICATIONS_KEY);

// ---- Helpers ----

// Generuje unikalny id (podstawowy sposób)
function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getUserIdFromSession(session_token: string): string | undefined {
  const sessions = SessionStore.load();
  const session = sessions.find((s) => s.session_token === session_token);
  return session?.userId;
}

const auth = {
  getUserId: (session_token: string): string => {
    const id = getUserIdFromSession(session_token);
    if (!id) throw new Error("Nie znaleziono aktywnej sesji.");
    return id;
  },
  ensureOwner: (
    item: { ownerId?: string; authorId?: string },
    userId: string
  ) => {
    const ownerId = item.ownerId || item.authorId;
    if (ownerId !== userId)
      throw new Error("Brak uprawnień (nie jesteś właścicielem)");
  },
};

function getActiveUserWithRole(
  session_token: string
): UserWithPassword | undefined {
  const userId = getUserIdFromSession(session_token);
  if (!userId) return undefined;
  return UserStore.load().find((u) => u.id === userId);
}

// Dodatkowa funkcja: sprawdzanie czy email jest już zajęty (case insensitive)
function isEmailUsed(email?: string): boolean {
  if (!email) return true;
  const users = UserStore.load();
  const normalized = email.trim().toLowerCase();
  return users.some(
    (u) => u.email && u.email.trim().toLowerCase() === normalized
  );
}

// High-level toggle for blocks
const toggleBlock = <T extends { isBlocked: boolean }>(
  store: ReturnType<typeof createStore<T>>,
  id: string,
  status: boolean
) => {
  return store.updateItem(id, (item) => {
    item.isBlocked = !!status;
  });
};

// ---- API ----

export const db = {
  addGroup: ({
    session_token,
    name,
    userIds = undefined,
  }: {
    session_token: string;
    name: string;
    userIds?: string[];
  }): Group => {
    const groups = GroupStore.load();
    const userId = auth.getUserId(session_token);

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
    GroupStore.save(groups);
    return group;
  },

  patchGroup: ({
    session_token,
    groupId,
    name,
  }: {
    session_token: string;
    groupId: string;
    name?: string;
  }): Group => {
    const userId = auth.getUserId(session_token);
    return GroupStore.updateItem(groupId, (group) => {
      auth.ensureOwner(group, userId);
      if (typeof name === "string" && name.length > 0) {
        group.name = name;
      }
    });
  },

  removeGroup: ({
    session_token,
    groupId,
  }: {
    session_token: string;
    groupId: string;
  }) => {
    const userId = auth.getUserId(session_token);
    const groups = GroupStore.load();
    const index = groups.findIndex((g) => g.id === groupId);
    if (index === -1) throw new Error("Nie znaleziono grupy");
    auth.ensureOwner(groups[index], userId);

    groups.splice(index, 1);
    GroupStore.save(groups);
  },

  setGroupBlocked: ({
    session_token,
    groupId,
    isBlocked,
  }: {
    session_token: string;
    groupId: string;
    isBlocked: boolean;
  }) => {
    const user = getActiveUserWithRole(session_token);
    if (!user)
      throw new Error("Nie znaleziono aktywnej sesji. Zaloguj się ponownie.");
    if (user.role !== "ADMIN")
      throw new Error("Tylko administrator może blokować grupy");
    return toggleBlock(GroupStore, groupId, isBlocked);
  },

  getGroup: (id: string): Group | undefined => {
    return GroupStore.load().find((g) => g.id === id);
  },

  getGroups: (): Group[] => {
    return GroupStore.load();
  },

  joinGroup: ({
    session_token,
    groupId,
  }: {
    session_token: string;
    groupId: string;
  }) => {
    const userId = auth.getUserId(session_token);
    return GroupStore.updateItem(groupId, (group) => {
      if (group.isBlocked) throw new Error("Grupa jest zablokowana");
      if (!group.userIds.includes(userId)) {
        group.userIds.push(userId);
      }
    });
  },

  leaveGroup: ({
    session_token,
    groupId,
  }: {
    session_token: string;
    groupId: string;
  }) => {
    const userId = auth.getUserId(session_token);
    return GroupStore.updateItem(groupId, (group) => {
      if (group.isBlocked) throw new Error("Grupa jest zablokowana");
      if (group.ownerId === userId) {
        throw new Error("Właściciel nie może opuścić własnej grupy");
      }
      group.userIds = group.userIds.filter((id) => id !== userId);
    });
  },

  isEmailUsed: isEmailUsed,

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
  }): UserWithPassword => {
    if (email && isEmailUsed(email)) {
      throw new Error("A user with the provided email address already exists");
    }
    const users = UserStore.load();
    const user: UserWithPassword = {
      id: generateId(),
      password,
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
    UserStore.save(users);
    return user;
  },

  getUserIdFromSession: (session_token: string) =>
    getUserIdFromSession(session_token),

  patchUser: (
    session_token: string,
    updates: Partial<Omit<UserWithPassword, "id" | "password">>
  ): UserWithPassword => {
    const userId = auth.getUserId(session_token);

    return UserStore.updateItem(userId, (user) => {
      if (
        typeof updates.email === "string" &&
        updates.email !== user.email &&
        isEmailUsed(updates.email)
      ) {
        throw new Error(
          "A user with the provided email address already exists"
        );
      }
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
    });
  },

  createSession: ({
    email,
    password,
  }: {
    email: string;
    password: string;
  }): string[] => {
    const users = UserStore.load();
    const sessions = SessionStore.load();
    const normalizedEmail = email.trim().toLowerCase();
    const user = users.find(
      (u) =>
        u.email &&
        u.email.trim().toLowerCase() === normalizedEmail &&
        u.password === password
    );
    if (!user) {
      throw new Error("Błędny login lub hasło");
    }
    if (user.isBlocked) throw new Error("Konto zablokowane");
    const session_token = generateId();
    sessions.push({ session_token: session_token, userId: user.id });
    SessionStore.save(sessions);
    return [session_token, user.id];
  },

  addPost: ({
    session_token,
    type,
    content,
    pollOptions,
    isPublic = true,
  }: {
    session_token: string;
    type: PostType;
    content: string;
    pollOptions?: { id: string; label: string; votes: string[] }[];
    isPublic?: boolean;
  }): Post => {
    const userId = auth.getUserId(session_token);
    const users = UserStore.load();
    const user = users.find((u) => u.id === userId);
    if (!user) throw new Error("Nie znaleziono użytkownika");
    const posts = PostStore.load();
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
    PostStore.save(posts);
    return post;
  },

  updateRelation: ({
    session_token,
    targetId,
    type,
    action,
  }: {
    session_token: string;
    targetId: string;
    type: "friend" | "observe";
    action: "add" | "remove";
  }) => {
    const userId = auth.getUserId(session_token);
    return UserStore.updateItem(userId, (user) => {
      const all = UserStore.load();
      const target = all.find((u) => u.id === targetId);
      if (!target) throw new Error("Nie znaleziono użytkownika");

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
    });
  },

  updatePostLike: ({
    session_token,
    postId,
    action,
  }: {
    session_token: string;
    postId: string;
    action: "like" | "unlike";
  }) => {
    const userId = auth.getUserId(session_token);
    return PostStore.updateItem(postId, (post) => {
      if (action === "like" && !post.likes.includes(userId))
        post.likes.push(userId);
      if (action === "unlike")
        post.likes = post.likes.filter((id) => id !== userId);
    });
  },

  addPostComment: ({
    session_token,
    postId,
    content,
  }: {
    session_token: string;
    postId: string;
    content: string;
  }) => {
    const userId = auth.getUserId(session_token);
    return PostStore.updateItem(postId, (post) => {
      post.comments.push({
        userId,
        content,
        date: new Date().toISOString(),
      });
    });
  },

  setPostVisibility: ({
    postId,
    isPublic,
  }: {
    postId: string;
    isPublic: boolean;
  }) => {
    return PostStore.updateItem(postId, (post) => {
      post.isPublic = !!isPublic;
    });
  },

  setUserBlocked: (userId: string, isBlocked: boolean) =>
    toggleBlock(UserStore, userId, isBlocked),

  setPostBlocked: (postId: string, isBlocked: boolean) =>
    toggleBlock(PostStore, postId, isBlocked),

  getUser: (id: string): UserWithPassword | undefined =>
    UserStore.load().find((u) => u.id === id),

  getPost: (id: string): Post | undefined =>
    PostStore.load().find((p) => p.id === id),

  getPosts: (): Post[] => PostStore.load(),

  // Funkcja wyszukiwania użytkowników po imieniu i/lub nazwisku zaczynającym się od query (case-insensitive)
  searchUsers: (query: string): UserWithPassword[] => {
    const users = UserStore.load();
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];
    return users.filter((u) => {
      if (u.isBlocked) return false;
      const name = u.name.toLowerCase();
      const surname = (u.surname || "").toLowerCase();
      const fullName = `${name} ${surname}`.trim();
      const reversedFullName = surname ? `${surname} ${name}`.trim() : "";
      return (
        name.startsWith(normalizedQuery) ||
        surname.startsWith(normalizedQuery) ||
        fullName.startsWith(normalizedQuery) ||
        reversedFullName.startsWith(normalizedQuery)
      );
    });
  },

  searchGroups: (query: string): Group[] => {
    const groups = GroupStore.load();
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];
    return groups.filter((g) => {
      if (g.isBlocked) return false;
      const name = g.name.toLowerCase();
      return name.startsWith(normalizedQuery);
    });
  },

  removeSession: (session_token: string) => {
    const sessions = SessionStore.load();
    const newSessions = sessions.filter(
      (s) => s.session_token !== session_token
    );
    SessionStore.save(newSessions);
  },

  validateSessionToken: (session_token: string): boolean => {
    if (!session_token) return false;
    const sessions = SessionStore.load();
    return sessions.some((s) => s.session_token === session_token);
  },

  addNotification: (
    notif: Omit<Notification, "id" | "isRead" | "createdAt">
  ) => {
    const notifications = NotificationStore.load();
    const newNotif: Notification = {
      ...notif,
      id: Date.now().toString(),
      isRead: false,
      createdAt: Date.now(),
    };
    NotificationStore.save([newNotif, ...notifications]);

    window.dispatchEvent(
      new CustomEvent("notifications_updated", {
        detail: { recipientId: notif.recipientId },
      })
    );
  },

  getUserNotifications: (session_token: string): Notification[] => {
    const userId = getUserIdFromSession(session_token);
    const all = NotificationStore.load();
    return all.filter((n: Notification) => n.recipientId === userId);
  },

  deleteNotification: (notificationId: string) => {
    const all = NotificationStore.load();
    const filtered = all.filter((n: Notification) => n.id !== notificationId);
    NotificationStore.save(filtered);
  },

  deleteAllUserNotifications: (session_token: string) => {
    const userId = getUserIdFromSession(session_token);
    if (!userId) return;
    const all = NotificationStore.load();
    const filtered = all.filter((n: Notification) => n.recipientId !== userId);
    NotificationStore.save(filtered);
  },

  clear: () => {
    localStorage.removeItem(USERS_KEY);
    localStorage.removeItem(POSTS_KEY);
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem(GROUPS_KEY);
    localStorage.removeItem(NOTIFICATIONS_KEY);
  },
};
//######################################################
//##################DeVeLoPmEnT###OnLy##################
//######################################################
if (typeof window !== "undefined")
  UserStore.save([
    {
      id: "1767038048675_9eollgc3",
      password: "test123!",
      name: "test",
      surname: "test",
      email: "test@test",
      dateOfBirth: "1900-01-01",
      phoneNumber: "11111111111",
      role: "USER",
      friendIds: [],
      observedIds: [],
      isBlocked: false,
      bio: "",
    },
  ]);

//######################################################
//######################################################
