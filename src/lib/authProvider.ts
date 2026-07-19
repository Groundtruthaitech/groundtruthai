export interface AuthUser {
  email: string;
}

interface StoredUser extends AuthUser {
  password: string;
}

const USERS_KEY = "heritage-sentinel-demo-users";
const SESSION_KEY = "heritage-sentinel-session";

function readUsers(): StoredUser[] {
  try {
    return JSON.parse(window.localStorage.getItem(USERS_KEY) ?? "[]") as StoredUser[];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function writeSession(user: AuthUser | null) {
  if (!user) {
    window.localStorage.removeItem(SESSION_KEY);
    return;
  }
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export const authProvider = {
  async getSession(): Promise<AuthUser | null> {
    const stored = window.localStorage.getItem(SESSION_KEY);
    if (!stored) return null;
    try {
      return JSON.parse(stored) as AuthUser;
    } catch {
      return null;
    }
  },

  async login(email: string, password: string): Promise<AuthUser> {
    await delay(180);
    const normalizedEmail = email.trim().toLowerCase();
    const user = readUsers().find((item) => item.email === normalizedEmail && item.password === password);
    if (!user) throw new Error("Invalid demo credentials.");
    const session = { email: user.email };
    writeSession(session);
    return session;
  },

  async signup(email: string, password: string): Promise<AuthUser> {
    await delay(180);
    const normalizedEmail = email.trim().toLowerCase();
    const users = readUsers();
    if (!users.some((user) => user.email === normalizedEmail)) {
      users.push({ email: normalizedEmail, password });
      writeUsers(users);
    }
    const session = { email: normalizedEmail };
    writeSession(session);
    return session;
  },

  async logout(): Promise<void> {
    await delay(80);
    writeSession(null);
  }
};

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
