// Emulacja "bazy danych" w przeglądarce, wykorzystującej localStorage

import {
  type User,
  type Post,
  type UserRole,
  type Session,
  type Notification,
  type SocialEvent,
  type Message,
  type Conversation,
} from "@/types";

import {
  USERS_KEY,
  POSTS_KEY,
  SESSIONS_KEY,
  NOTIFICATIONS_KEY,
  SOCIAL_EVENTS_KEY,
  CONVERSATIONS_KEY,
  NOTIF_EVENT_KEY,
  POST_BLOCKED_KEY,
  USER_BLOCKED_KEY,
  SOCIAL_EVENT_CHANGE_KEY,
  CONVERSATIONS_EVENT_KEY,
} from "./constans";

import {
  generateId,
  createConversationId,
  createStore,
  toggleBlock,
} from "./utils";

// inicjalizacja pustych localStorage gdy nie istnieją, dla powiadomień nie potrzebne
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

interface UserWithPassword extends User {
  password: string;
}

const UserStore = createStore<UserWithPassword>(USERS_KEY);
const PostStore = createStore<Post>(POSTS_KEY);
const SessionStore = createStore<Session>(SESSIONS_KEY);
const NotificationStore = createStore<Notification>(NOTIFICATIONS_KEY);
const SocialEventStore = createStore<SocialEvent>(SOCIAL_EVENTS_KEY);
const ConversationStore = createStore<Conversation>(CONVERSATIONS_KEY);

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

function isEmailUsed(email?: string): boolean {
  if (!email) return true;
  const users = UserStore.load();
  const normalized = email.trim().toLowerCase();
  return users.some(
    (u) => u.email && u.email.trim().toLowerCase() === normalized
  );
}

function createSession({
  email,
  password,
}: {
  email: string;
  password: string;
}): string[] {
  const users = UserStore.load();
  const sessions = SessionStore.load();
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find(
    (u) => u.email && u.email === normalizedEmail && u.password === password
  );
  if (!user) {
    throw new Error("Błędny login lub hasło");
  }
  if (user.isBlocked) throw new Error("Konto zablokowane");
  const session_token = generateId();
  const expiration = Date.now() + 864e5;
  sessions.push({
    session_token: session_token,
    userId: user.id,
    expiration,
  });
  SessionStore.save(sessions);
  return [session_token, user.id];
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
    email: string;
    dateOfBirth: string;
    phoneNumber: string;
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
      email: email.trim().toLowerCase(),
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

  // gdy nie istnieje, tworzymy
  getConversation: (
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

    const convId = createConversationId(userId, friendId);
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

  // zwraca rozmowy użytkownika z nie zablokowanymi znajomymi
  getConversations: (session_token: string): Conversation[] => {
    const userId = auth.getUserId(session_token);
    if (!userId) return [];
    const users = UserStore.load();
    const user = users.find((u) => u.id === userId);
    if (!user || user.isBlocked) return [];

    return ConversationStore.load().filter((c) => {
      if (!c.participantIds.includes(userId)) {
        return false;
      } else {
        const friendId = c.participantIds.filter((id) => id !== userId)[0];
        const friend = users.find((u) => u.id === friendId);
        if (!friend || friend?.isBlocked) return false;
        return true;
      }
    });
  },

  markConversationRead: (
    session_token: string,
    conversationId: string
  ): boolean => {
    const userId = auth.getUserId(session_token);
    if (!userId) return false;

    const conversations = ConversationStore.load();
    const conv = conversations.find((c) => c.id === conversationId);

    if (!conv || !conv.participantIds.includes(userId)) return false;

    const lastMsg = conv.messages[conv.messages.length - 1];

    // oznaczanie jako odczytane gdy odbiorca najnowszej wiadomości wysyła prośbę
    if (lastMsg.senderId !== userId) {
      conv.isRead = true;
      ConversationStore.save(conversations);
    }
    return true;
  },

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
      if (!event.participants.includes(userId)) {
        event.participants.push(userId);
      }
      updatedParticipants = [...event.participants];
    });

    // podajemy nową listę użytkowników do aktulizacji licznika
    if (result) {
      db.broadcast("eventChange", {
        eventId,
        participants: updatedParticipants,
        type: "takePart",
      });
    }
    return result;
  },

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
        participants: updatedParticipants,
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

  getClosestSignedInEvent: ({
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

    // znajomi znajomych ze zliczaniem powtórzeń dla zwiększenia trafności propozycji
    for (const friendId of user.friendIds) {
      const friend = allUsers.find((u) => u.id === friendId);
      if (!friend) continue;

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

    // spłaszczenie z powtórzeniami id znajomych znajomych
    let suggestions: string[] = [];
    for (const [id, count] of Object.entries(friendIdWeights)) {
      for (let i = 0; i < count; i++) {
        suggestions.push(id);
      }
    }
    // id znajomych znajomych się powtarzają dla zwiększenia prawdopodobieństwa wyboru,
    // id obserwowani przez znajomych są tylko raz jeżeli nie są w liście znajomych znajomych
    suggestions = [...suggestions, ...Array.from(suggestedFollowedIds)];

    if (suggestions.length === 0) return [];

    // losowy wybór propozycji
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

  getUser: (id: string | null): User | undefined => {
    const dbUser = UserStore.load().find((u) => u.id === id);
    if (!dbUser) return undefined;
    const { password, ...user } = dbUser;
    // nie wysyłamy hasła!
    return user;
  },

  getAllUsers: ({ session_token }: { session_token: string }): User[] => {
    try {
      ensureAdmin(session_token);
    } catch {
      return [];
    }
    return UserStore.load().map(({ password, ...rest }) => rest);
  },

  getAllPosts: ({ session_token }: { session_token: string }): Post[] => {
    try {
      ensureAdmin(session_token);
    } catch {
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

  getUnreadNotifications: (session_token: string): Notification[] => {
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

    // Posty spoza sieci
    const outsidePosts = basePosts
      .filter(
        (post) =>
          post.authorId !== userId &&
          !user?.friendIds.includes(post.authorId) &&
          !user?.followedIds.includes(post.authorId)
      )
      .sort((a, b) => b.likes.length - a.likes.length);

    // Łączone, okrojene o aktualny batch
    const fullFeed = [...relationPosts, ...outsidePosts];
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

    return filteredPosts.slice(offset, offset + amount);
  },

  // clear: () => {
  //   localStorage.removeItem(USERS_KEY);
  //   localStorage.removeItem(POSTS_KEY);
  //   localStorage.removeItem(SESSIONS_KEY);
  //   localStorage.removeItem(NOTIFICATIONS_KEY);
  //   localStorage.removeItem(SOCIAL_EVENTS_KEY);
  //   localStorage.removeItem(CONVERSATIONS_KEY);
  // },
};
