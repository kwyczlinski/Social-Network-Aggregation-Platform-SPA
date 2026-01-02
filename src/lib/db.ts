// Emulacja "bazy danych" w przeglądarce, wykorzystującej localStorage

import type {
  User,
  Post,
  UserRole,
  PostType,
  Session,
  Notification,
} from "@/types/types";

// klucze localStorage dla różnych encji
const USERS_KEY = "social_aggregator_users";
const POSTS_KEY = "social_aggregator_posts";
const SESSIONS_KEY = "social_aggregator_sessions";
const NOTIFICATIONS_KEY = "social_aggregator_notifications";

// Klucze pomocnicze dla szyny zdarzeń
const NOTIF_EVENT_KEY = "storage_notif_event";
const CHAT_EVENT_KEY = "storage_chat_event";

// dodawanie pustych localStorage
if (typeof window !== "undefined") {
  [USERS_KEY, POSTS_KEY, SESSIONS_KEY, NOTIFICATIONS_KEY].forEach((key) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify([]));
    }
  });
}

type UserWithPassword = User & {
  password: string; // niezabezpieczone, do przyszłej zmiany
};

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
  find: (predicate: (item: T) => boolean): T | undefined => {
    const items = JSON.parse(localStorage.getItem(key) || "[]") as T[];
    return items.find(predicate);
  },
});

const UserStore = createStore<UserWithPassword>(USERS_KEY);
const PostStore = createStore<Post>(POSTS_KEY);
const SessionStore = createStore<Session>(SESSIONS_KEY);
const NotificationStore = createStore<Notification>(NOTIFICATIONS_KEY);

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

function isEmailUsed(email?: string): boolean {
  if (!email) return true;
  const users = UserStore.load();
  const normalized = email.trim().toLowerCase();
  return users.some(
    (u) => u.email && u.email.trim().toLowerCase() === normalized
  );
}

// uniwersalna funkcja do blokowania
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

  pollVote: ({
    session_token,
    postId,
    optionId,
  }: {
    session_token: string;
    postId: string;
    optionId: string;
  }): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId) return false;
    let succeeded = true;

    const updated = PostStore.updateItem(postId, (post: Post) => {
      if (!post.pollOptions) succeeded = false;
      else {
        // usunąć głosy użytkownika
        for (let opt of post.pollOptions) {
          if (Array.isArray(opt.votes)) {
            const i = opt.votes.indexOf(userId);
            if (i >= 0) opt.votes.splice(i, 1);
          }
        }
        // dodanie wybranego głosu
        const selectedOption = post.pollOptions.find(
          (opt) => opt.id === optionId
        );
        if (selectedOption) {
          if (!selectedOption.votes.includes(userId)) {
            selectedOption.votes.push(userId);
          }
        }
      }
    });

    // boolean dla optimistic UI
    return !!updated && succeeded;
  },

  toggleFriend: ({
    session_token,
    targetId,
  }: {
    session_token: string;
    targetId: string;
  }): boolean => {
    const userId = auth.getUserId(session_token);
    const all = UserStore.load();
    const user = all.find((u) => u.id === userId);
    const target = all.find((u) => u.id === targetId);

    if (!user || !target) return false;

    const isFriend = user.friendIds.includes(targetId);

    if (isFriend) {
      user.friendIds = user.friendIds.filter((id) => id !== targetId);
      target.friendIds = target.friendIds.filter((id) => id !== userId);
    } else {
      user.friendIds.push(targetId);
      db.addNotification({
        recipientId: targetId,
        senderId: userId,
        message: `${user.name} wysłał Ci zaproszenie do znajomych`,
        type: "FRIEND_INVITE",
      });
    }

    UserStore.save(all);
    return true;
  },

  toggleObserve: ({
    session_token,
    targetId,
  }: {
    session_token: string;
    targetId: string;
  }): boolean => {
    const userId = auth.getUserId(session_token);
    const all = UserStore.load();
    const user = all.find((u) => u.id === userId);
    const target = all.find((u) => u.id === targetId);

    if (!user || !target) return false;

    const isObserving = user.observedIds.includes(targetId);

    if (isObserving) {
      user.observedIds = user.observedIds.filter((id) => id !== targetId);
    } else {
      user.observedIds.push(targetId);
      db.addNotification({
        recipientId: targetId,
        senderId: userId,
        message: `${user.name} zaczął Cię obserwować`,
        type: "OBSERVE",
      });
    }

    UserStore.save(all);
    return true;
  },

  updatePostLike: ({
    session_token,
    postId,
    action,
  }: {
    session_token: string;
    postId: string;
    action: "like" | "unlike";
  }): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId) return false;

    const result = PostStore.updateItem(postId, (post) => {
      if (action === "like" && !post.likes.includes(userId))
        post.likes.push(userId);
      if (action === "unlike")
        post.likes = post.likes.filter((id) => id !== userId);
    });

    const post = PostStore.find((post: Post) => post.id === postId);
    const user = UserStore.find((user: User) => user.id === userId);

    if (post && user && action === "like" && post.authorId !== userId)
      db.addNotification({
        recipientId: post.authorId,
        senderId: userId,
        message: `${user.name} polubił Twój post`,
        type: "LIKE",
      });

    return !!result;
  },

  addPostComment: ({
    session_token,
    postId,
    content,
  }: {
    session_token: string;
    postId: string;
    content: string;
  }): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId) return false;

    const result = PostStore.updateItem(postId, (post) => {
      post.comments.push({
        id: generateId(),
        authorId: userId,
        content,
        createdAt: Date.now(),
      });
    });

    const post = PostStore.find((post: Post) => post.id === postId);
    const user = UserStore.find((user: User) => user.id === userId);

    if (post && user && post.authorId !== userId)
      db.addNotification({
        recipientId: post.authorId,
        senderId: userId,
        message: `${user.name} skomentował Twój post`,
        type: "COMMENT",
      });

    return !!result;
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

  setPostBlocked: (postId: string, isBlocked: boolean) => {
    toggleBlock(PostStore, postId, isBlocked);

    const event = new CustomEvent("postBlocked", { detail: { postId } });
    window.dispatchEvent(event);
  },

  getUser: (id: string): User | undefined => {
    const dbUser = UserStore.load().find((u) => u.id === id);
    if (!dbUser) return undefined;
    const { password, ...user } = dbUser;
    return user;
  },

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

  broadcast: (type: "notif" | "chat") => {
    const key = type === "notif" ? NOTIF_EVENT_KEY : CHAT_EVENT_KEY;
    localStorage.setItem(key, Date.now().toString());
    window.dispatchEvent(new Event(key));
  },

  addNotification: (
    notif: Omit<Notification, "id" | "isRead" | "createdAt">
  ) => {
    const notifications = NotificationStore.load();
    const newNotif: Notification = {
      ...notif,
      id: generateId(),
      isRead: false,
      createdAt: Date.now(),
    };
    NotificationStore.save([newNotif, ...notifications]);

    db.broadcast("notif");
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

  getFeed: ({
    session_token,
    amount = 10,
    offset = 0,
    timestamp,
  }: {
    session_token: string;
    amount?: number;
    offset?: number;
    timestamp: number;
  }): Post[] => {
    const userId = getUserIdFromSession(session_token);
    if (!userId) return [];

    const user = UserStore.load().find(
      (u: UserWithPassword) => u.id === userId
    );
    const allPosts = PostStore.load();

    const basePosts = allPosts.filter(
      (post: Post) => !post.isBlocked && post.createdAt <= timestamp
    );

    // Posty znajomych i obserwowanych
    const relationPosts = basePosts
      .filter(
        (post) =>
          user?.friendIds.includes(post.authorId) ||
          user?.observedIds.includes(post.authorId)
      )
      .sort((a, b) => b.createdAt - a.createdAt);

    // Posty publiczne
    const publicPosts = basePosts
      .filter(
        (post) =>
          post.isPublic &&
          post.authorId !== userId &&
          !user?.friendIds.includes(post.authorId) &&
          !user?.observedIds.includes(post.authorId)
      )
      .sort((a, b) => b.likes.length - a.likes.length);

    // Łączone, okrojene o aktualny batch
    const fullFeed = [...relationPosts, ...publicPosts];
    if (!(offset + amount > fullFeed.length))
      return fullFeed.slice(offset, offset + amount);

    const feedPart = fullFeed.slice(offset);
    const feed = [...feedPart, ...fullFeed.slice(0, amount - feedPart.length)];
    return feed;
  },

  clear: () => {
    localStorage.removeItem(USERS_KEY);
    localStorage.removeItem(POSTS_KEY);
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem(NOTIFICATIONS_KEY);
  },
};

// ############################################# Development/testing
export { UserStore, PostStore };
