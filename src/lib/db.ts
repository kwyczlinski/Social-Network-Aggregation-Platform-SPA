// Emulacja "bazy danych" w przeglądarce, wykorzystującej localStorage

import {
  type User,
  type Post,
  type UserRole,
  type PostType,
  type Session,
  type Notification,
  SocialEvent,
  type Message,
  type Conversation,
} from "@/types/types";

// klucze localStorage dla różnych encji
const USERS_KEY = "social_aggregator_users";
const POSTS_KEY = "social_aggregator_posts";
const SESSIONS_KEY = "social_aggregator_sessions";
const NOTIFICATIONS_KEY = "social_aggregator_notifications";
const SOCIAL_EVENTS_KEY = "social_aggregator_social_events";
const CONVERSATIONS_KEY = "social_aggregator_conversations";

// Klucze pomocnicze dla szyny zdarzeń
const NOTIF_EVENT_KEY = "storage_notif_event";
const POST_BLOCKED_KEY = "storage_post_blocked_event";
const USER_BLOCKED_KEY = "storage_user_blocked_event";
const SOCIAL_EVENT_CHANGE_KEY = "storage_social_event_change_event";
const CONVERSATIONS_EVENT_KEY = "storage_convarsations_event";

// dodawanie pustych localStorage
if (typeof window !== "undefined") {
  [
    USERS_KEY,
    POSTS_KEY,
    SESSIONS_KEY,
    NOTIFICATIONS_KEY,
    SOCIAL_EVENTS_KEY,
    CONVERSATIONS_KEY,
  ].forEach((key) => {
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
});

const UserStore = createStore<UserWithPassword>(USERS_KEY);
const PostStore = createStore<Post>(POSTS_KEY);
const SessionStore = createStore<Session>(SESSIONS_KEY);
const NotificationStore = createStore<Notification>(NOTIFICATIONS_KEY);
const SocialEventStore = createStore<SocialEvent>(SOCIAL_EVENTS_KEY);
const ConversationStore = createStore<Conversation>(CONVERSATIONS_KEY);

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

const auth = {
  verifySessionToken: (session_token: string | null): boolean => {
    if (!session_token) return false;
    const sessions = SessionStore.load();
    const session = sessions.find((s) => s.session_token === session_token);
    if (!session) return false;
    const now = Date.now();
    return session.expiration > now;
  },
  getUserId: (session_token: string): string | undefined => {
    if (!auth.verifySessionToken(session_token)) return undefined;
    const sessions = SessionStore.load();
    const session = sessions.find((s) => s.session_token === session_token);
    return session?.userId;
  },
};

// Helper: check admin by session token
function ensureAdmin(session_token: string) {
  const userId = auth.getUserId(session_token);
  if (!userId) {
    throw new Error("Nie znaleziono sesji");
  }
  const user = UserStore.load().find((u) => u.id === userId);
  if (!user || user.role !== "ADMIN") {
    throw new Error("Brak uprawnień – wymagany ADMIN");
  }
  return user;
}

function getActiveUserWithRole(
  session_token: string
): UserWithPassword | undefined {
  const userId = auth.getUserId(session_token);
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
  shouldBlock: boolean
) => {
  return store.updateItem(id, (item) => {
    item.isBlocked = !!shouldBlock;
  });
};

function createConversationId(ids: string[]) {
  return ids.slice().sort().join("_");
}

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
      followedIds: [],
      isBlocked: false,
      bio,
    };
    users.push(user);
    UserStore.save(users);
    return user;
  },

  getUserIdFromSession: (session_token: string) =>
    auth.getUserId(session_token),

  patchUser: (
    session_token: string,
    updates: Partial<Omit<UserWithPassword, "id" | "password">>
  ): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId) return false;

    let didUpdate = false;
    const result = UserStore.updateItem(userId, (user) => {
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
        "followedIds",
        "isBlocked",
      ];
      allowedKeys.forEach((key) => {
        if (typeof updates[key] !== "undefined") {
          (user as any)[key] = updates[key];
          didUpdate = true;
        }
      });
    });
    return Boolean(result && didUpdate);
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
    const expiration = Date.now() + 24 * 60 * 60 * 1000;
    sessions.push({
      session_token: session_token,
      userId: user.id,
      expiration,
    });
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
    if (!userId) {
      throw new Error("Nieprawidłowy token sesji lub użytkownik niezalogowany");
    }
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

  sendMessage: ({
    session_token,
    conversationId,
    text,
  }: {
    session_token: string;
    conversationId: string;
    text: string;
  }): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId) return false;

    const conversations = ConversationStore.load();
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv || !conv.participantIds.includes(userId)) return false;

    const message: Message = {
      id: generateId(),
      senderId: userId,
      text,
      timestamp: Date.now(),
    };
    conv.messages.push(message);
    conv.isRead = false;
    ConversationStore.save(conversations);

    db.broadcast("chat", {
      conversationId: conv.id,
      message,
    });

    const targetId = new Array(...conv.participantIds).filter(
      (id) => id !== userId
    )[0];

    const user = db.getUser(userId);
    if (user)
      db.addNotification({
        recipientId: targetId,
        senderId: userId,
        message: `${user.name} wysłał${
          user.name.endsWith("a") ? "a" : ""
        } Tobie wiadomość`,
        type: "MESSAGE",
      });

    return true;
  },

  // Create a conversation with a friend if it doesn't exist. Returns Conversation.
  createConversation: (
    session_token: string,
    friendId: string
  ): Conversation | null => {
    const userId = auth.getUserId(session_token);
    if (!userId || userId === friendId) return null;

    const users = UserStore.load();
    const thisUser = users.find((u) => u.id === userId);
    const friendUser = users.find((u) => u.id === friendId);
    if (
      !thisUser ||
      !friendUser ||
      thisUser.isBlocked ||
      friendUser.isBlocked ||
      !thisUser.friendIds.includes(friendId)
    )
      return null;

    const convId = createConversationId([userId, friendId]);
    let allConvs = ConversationStore.load();
    let conv = allConvs.find((c) => c.id === convId);

    if (!conv) {
      conv = {
        id: convId,
        participantIds: [userId, friendId],
        messages: [],
        isRead: true,
      };
      allConvs.push(conv);
      ConversationStore.save(allConvs);
    }

    return conv;
  },

  // Get a conversation by its id, only if the user is a participant.
  getConversation: (
    session_token: string,
    conversationId: string
  ): Conversation | null => {
    const userId = auth.getUserId(session_token);
    if (!userId) return null;

    const conv = ConversationStore.load().find((c) => c.id === conversationId);
    if (!conv || !conv.participantIds.includes(userId)) return null;

    // Optionally, check if any user is blocked
    const users = UserStore.load();
    const [userA, userB] = conv.participantIds.map((id) =>
      users.find((u) => u.id === id)
    );
    if (!userA || !userB || userA.isBlocked || userB.isBlocked) return null;

    return conv;
  },

  // Pobiera wszystkie rozmowy użytkownika od razu
  getConversations: (session_token: string): Conversation[] => {
    const userId = auth.getUserId(session_token);
    if (!userId) return [];
    return ConversationStore.load().filter((c) =>
      c.participantIds.includes(userId)
    );
  },

  // Mark a conversation as read by conversationId (must be participant)
  markConversationRead: (
    session_token: string,
    conversationId: string
  ): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId) return false;

    const conversations = ConversationStore.load();
    const conv = conversations.find((c) => c.id === conversationId);

    if (!conv || !conv.participantIds.includes(userId)) return false;

    conv.isRead = true;
    ConversationStore.save(conversations);
    return true;
  },

  createSocialEvent: ({
    session_token,
    title,
    description,
    date,
    location,
  }: {
    session_token: string;
    title: string;
    description: string;
    date: string;
    location: string;
  }): SocialEvent => {
    const userId = auth.getUserId(session_token);
    if (!userId) {
      throw new Error("Nieprawidłowy token sesji lub użytkownik niezalogowany");
    }

    const events = SocialEventStore.load();
    const event: SocialEvent = {
      id: generateId(),
      organiserId: userId,
      title,
      description,
      date,
      location,
      participants: [userId], // creator joins by default
    };
    events.push(event);
    SocialEventStore.save(events);
    return event;
  },

  // Edit a social event (creator or ADMIN)
  updateSocialEvent: ({
    session_token,
    eventId,
    updates,
  }: {
    session_token: string;
    eventId: string;
    updates: Partial<Omit<SocialEvent, "id" | "creatorId" | "participants">>;
  }): SocialEvent => {
    const userId = auth.getUserId(session_token);
    const event = SocialEventStore.load().find((e) => e.id === eventId);
    if (!event) throw new Error("Nie znaleziono wydarzenia");
    if (event.organiserId !== userId) {
      // allow admin override to edit any event
      const user = UserStore.load().find((u) => u.id === userId);
      if (!user || user.role !== "ADMIN")
        throw new Error("Brak uprawnień do edycji wydarzenia");
    }
    return SocialEventStore.updateItem(eventId, (existing) => {
      Object.assign(existing, updates);
    });
  },

  // Delete a social event (creator or ADMIN)
  deleteSocialEvent: ({
    session_token,
    eventId,
  }: {
    session_token: string;
    eventId: string;
  }) => {
    const userId = auth.getUserId(session_token);
    const events = SocialEventStore.load();
    const idx = events.findIndex((e) => e.id === eventId);
    if (idx === -1) throw new Error("Nie znaleziono wydarzenia");
    const event = events[idx];
    if (event.organiserId !== userId) {
      // allow admin override
      const user = UserStore.load().find((u) => u.id === userId);
      if (!user || user.role !== "ADMIN")
        throw new Error("Brak uprawnień do usunięcia wydarzenia");
    }
    events.splice(idx, 1);
    SocialEventStore.save(events);
  },
  // User takes part in event
  takePartInSocialEvent: ({
    session_token,
    eventId,
  }: {
    session_token: string;
    eventId: string;
  }): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId) return false;

    let updatedParticipants: string[] = [];

    const result = !!SocialEventStore.updateItem(eventId, (event) => {
      if (!event.participants) event.participants = []; // Dodatkowe zabezpieczenie
      if (!event.participants.includes(userId)) {
        event.participants.push(userId);
      }
      updatedParticipants = [...event.participants]; // Kopiujemy nową listę
    });

    if (result) {
      db.broadcast("eventChange", {
        eventId,
        participants: updatedParticipants, // To jest kluczowe dla useLSEvent!
        type: "takePart",
      });
    }
    return result;
  },

  // User withdraws from event
  withdrawFromSocialEvent: ({
    session_token,
    eventId,
  }: {
    session_token: string;
    eventId: string;
  }): boolean => {
    const userId = auth.getUserId(session_token);
    let updatedParticipants: string[] = [];

    const result = !!SocialEventStore.updateItem(eventId, (event) => {
      if (event.participants) {
        event.participants = event.participants.filter((uid) => uid !== userId);
        updatedParticipants = [...event.participants];
      }
    });

    if (result) {
      db.broadcast("eventChange", {
        eventId,
        participants: updatedParticipants, // To jest kluczowe dla useLSEvent!
        type: "withdraw",
      });
    }
    return result;
  },

  getSocialEvents: ({
    session_token,
  }: {
    session_token: string;
  }): SocialEvent[] => {
    const userId = auth.getUserId(session_token);
    if (!userId) {
      return [];
    }
    return SocialEventStore.load();
  },

  getClosestSignedEvent: ({
    session_token,
  }: {
    session_token: string;
  }): SocialEvent | null => {
    const userId = auth.getUserId(session_token);
    if (!userId) {
      return null;
    }
    const events = SocialEventStore.load();
    const now = new Date();
    const signedEvents = events.filter(
      (e) =>
        Array.isArray(e.participants) &&
        e.participants.includes(userId) &&
        new Date(e.date) >= now
    );
    if (signedEvents.length === 0) return null;
    signedEvents.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return signedEvents[0];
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

  addRelation: ({
    session_token,
    targetId,
  }: {
    session_token: string;
    targetId: string;
  }): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId || userId === targetId) return false;

    const all = UserStore.load();
    const user = all.find((u) => u.id === userId);
    const target = all.find((u) => u.id === targetId);

    if (!user || !target) return false;

    let updatedFollowed = false;
    if (!user.followedIds.includes(targetId)) {
      user.followedIds.push(targetId);
      updatedFollowed = true;

      db.addNotification({
        recipientId: targetId,
        senderId: userId,
        message: `${user.name} zaczął${
          user.name.endsWith("a") ? "a" : ""
        } Cię obserwować`,
        type: "FOLLOW",
      });
    }

    // użytkownicy wzajemnie się obserwują
    if (
      user.followedIds.includes(targetId) &&
      target.followedIds.includes(userId)
    ) {
      if (!user.friendIds.includes(targetId)) {
        user.friendIds.push(targetId);
        db.addNotification({
          recipientId: targetId,
          senderId: userId,
          message: `${user.name} i Ty jesteście teraz znajomymi`,
          type: "FRIEND",
        });
      }
      if (!target.friendIds.includes(userId)) {
        target.friendIds.push(userId);
        db.addNotification({
          recipientId: userId,
          senderId: targetId,
          message: `${target.name} i Ty jesteście teraz znajomymi`,
          type: "FRIEND",
        });
      }
    }

    UserStore.save(all);
    return updatedFollowed;
  },

  removeRelation: ({
    session_token,
    targetId,
  }: {
    session_token: string;
    targetId: string;
  }): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId || userId === targetId) return false;

    const all = UserStore.load();
    const user = all.find((u) => u.id === userId);
    const target = all.find((u) => u.id === targetId);

    if (!user || !target) return false;

    let changed = false;

    if (
      user.friendIds.includes(targetId) &&
      target.friendIds.includes(userId)
    ) {
      user.friendIds = user.friendIds.filter((id) => id !== targetId);
      target.friendIds = target.friendIds.filter((id) => id !== userId);
      target.followedIds.push(userId);

      changed = true;
      db.addNotification({
        recipientId: targetId,
        senderId: userId,
        message: `${user.name} nie jest już Twoim znajomym`,
        type: "FRIEND",
      });
    }

    if (user.followedIds.includes(targetId)) {
      user.followedIds = user.followedIds.filter((id) => id !== targetId);
      changed = true;
    }
    UserStore.save(all);
    return changed;
  },

  getRelationSuggestion: (session_token: string): string[] => {
    const userId = auth.getUserId(session_token);
    if (!userId) return [];

    const allUsers = UserStore.load();
    const user = allUsers.find((u) => u.id === userId);
    if (!user) return [];

    const myFriends = new Set(user.friendIds);
    const myFollowed = new Set(user.followedIds);

    const friendIdWeights: Record<string, number> = {};
    const suggestedFollowedIds = new Set<string>();

    // 1. Friends of friends: multiple appearances allowed (as in original)
    for (const friendId of user.friendIds) {
      const friend = allUsers.find((u) => u.id === friendId);
      if (!friend) continue;

      // znajomi znajomych z krotnością występowania
      for (const fofId of friend.friendIds) {
        if (
          fofId !== userId &&
          !myFriends.has(fofId) &&
          !myFollowed.has(fofId)
        ) {
          friendIdWeights[fofId] = (friendIdWeights[fofId] || 0) + 1;
        }
      }
    }

    // obserwowani przez znajomych, nie będący w proponowanych znajomych znajomych
    for (const friendId of user.friendIds) {
      const friend = allUsers.find((u) => u.id === friendId);
      if (!friend) continue;

      for (const follId of friend.followedIds) {
        if (
          follId !== userId &&
          !myFriends.has(follId) &&
          !(follId in friendIdWeights) &&
          !suggestedFollowedIds.has(follId)
        ) {
          suggestedFollowedIds.add(follId);
        }
      }
    }

    // spłaszczenie z powtórzeniami (tylko id znajomych znajomych)
    let suggestions: string[] = [];
    for (const [id, count] of Object.entries(friendIdWeights)) {
      for (let i = 0; i < count; i++) {
        suggestions.push(id);
      }
    }
    // id znajomych znajomych się powtarzają dla zwiększenia prawdopodobieństwa wyboru,
    // id followedIds przez znajomych są tylko raz jeżeli nie są w liście znajomych znajomych
    suggestions = [...suggestions, ...Array.from(suggestedFollowedIds)];

    if (suggestions.length === 0) return [];

    const results: string[] = [];
    const count = Math.min(5, new Set(suggestions).size);
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * suggestions.length);
      const pickedId = suggestions[idx];

      results.push(pickedId);
      suggestions = suggestions.filter((id) => id !== pickedId);
    }

    return results;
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

    // Replacing deprecated usage of PostStore.find and UserStore.find:
    const posts = PostStore.load();
    const users = UserStore.load();
    const post = posts.find((post: Post) => post.id === postId);
    const user = users.find((user: User) => user.id === userId);

    if (post && user && action === "like" && post.authorId !== userId)
      db.addNotification({
        recipientId: post.authorId,
        senderId: userId,
        message: `${user.name} polubił${
          user.name.endsWith("a") ? "a" : ""
        } Twój post`,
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

    // Replacing deprecated usage of PostStore.find and UserStore.find:
    const posts = PostStore.load();
    const users = UserStore.load();
    const post = posts.find((post: Post) => post.id === postId);
    const user = users.find((user: User) => user.id === userId);

    if (post && user && post.authorId !== userId)
      db.addNotification({
        recipientId: post.authorId,
        senderId: userId,
        message: `${user.name} skomentował${
          user.name.endsWith("a") ? "a" : ""
        } Twój post`,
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

  setUserBlocked: (userId: string, doBlock: boolean) => {
    toggleBlock(UserStore, userId, doBlock);
    if (doBlock) {
      db.broadcast("userBlocked", { userId });
    }
  },

  setPostBlocked: (postId: string, doBlock: boolean) => {
    toggleBlock(PostStore, postId, doBlock);
    if (doBlock) {
      db.broadcast("postBlocked", { postId });
    }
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

  // --- Add: getAllUsers for ADMIN only ---
  getAllUsers: ({ session_token }: { session_token: string }): User[] => {
    try {
      ensureAdmin(session_token);
    } catch (err) {
      return [];
    }
    return UserStore.load().map(({ password, ...rest }) => rest);
  },

  // --- Add: getAllPosts for ADMIN only ---
  getAllPosts: ({ session_token }: { session_token: string }): Post[] => {
    try {
      ensureAdmin(session_token);
    } catch (err) {
      return [];
    }
    let allPosts: Post[] = PostStore.load();
    return allPosts;
  },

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

  validateSessionToken: (session_token: string | null): boolean => {
    return auth.verifySessionToken(session_token);
  },

  broadcast: (
    type: "notif" | "chat" | "postBlocked" | "userBlocked" | "eventChange",
    data?: any
  ) => {
    const eventKeyMap: Record<string, string> = {
      notif: NOTIF_EVENT_KEY,
      chat: CONVERSATIONS_EVENT_KEY,
      postBlocked: POST_BLOCKED_KEY,
      userBlocked: USER_BLOCKED_KEY,
      eventChange: SOCIAL_EVENT_CHANGE_KEY,
    };

    const key = eventKeyMap[type];
    if (!key) return;

    const payload =
      data !== undefined ? JSON.stringify(data) : Date.now().toString();

    localStorage.setItem(key, payload);
    window.dispatchEvent(new CustomEvent(key, { detail: data }));
    localStorage.removeItem(key);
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
    const userId = auth.getUserId(session_token);
    if (!userId) return [];
    const all = NotificationStore.load();
    return all.filter((n: Notification) => n.recipientId === userId);
  },

  deleteNotification: (notificationId: string) => {
    const all = NotificationStore.load();
    const filtered = all.filter((n: Notification) => n.id !== notificationId);
    NotificationStore.save(filtered);
  },

  deleteAllUserNotifications: (session_token: string) => {
    const userId = auth.getUserId(session_token);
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
    const userId = auth.getUserId(session_token);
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
          user?.followedIds.includes(post.authorId)
      )
      .sort((a, b) => b.createdAt - a.createdAt);

    // Posty publiczne
    const publicPosts = basePosts
      .filter(
        (post) =>
          post.isPublic &&
          post.authorId !== userId &&
          !user?.friendIds.includes(post.authorId) &&
          !user?.followedIds.includes(post.authorId)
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

  getUserPosts: ({
    session_token,
    userId,
    timestamp,
    amount = 10,
    offset = 0,
  }: {
    session_token: string;
    userId: string;
    timestamp?: number;
    amount?: number;
    offset?: number;
  }): Post[] | string[] => {
    if (!auth.verifySessionToken(session_token)) return [];
    if (!userId) return [];

    const allPosts = PostStore.load();
    let filteredPosts = allPosts.filter(
      (post: Post) =>
        post.authorId === userId &&
        !post.isBlocked &&
        (typeof timestamp === "undefined" || post.createdAt <= timestamp)
    );
    filteredPosts = filteredPosts.sort((a, b) => b.createdAt - a.createdAt);

    // Add batching
    return filteredPosts.slice(offset, offset + amount);
  },

  clear: () => {
    localStorage.removeItem(USERS_KEY);
    localStorage.removeItem(POSTS_KEY);
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem(NOTIFICATIONS_KEY);
    localStorage.removeItem(SOCIAL_EVENTS_KEY);
    localStorage.removeItem(CONVERSATIONS_KEY);
  },
};
