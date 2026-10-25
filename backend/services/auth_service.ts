import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { Db } from "../db/mysql.ts";

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  skill_level?: number;
  is_admin?: boolean;
  created_at?: string;
}

/** bcrypt work factor for every stored password. */
export const BCRYPT_COST = 12;

/** How long a login lasts. The cookie maxAge in index.ts uses the same value. */
export const SESSION_TTL_MS = Number(process.env.SESSION_TTL_HOURS || 168) * 60 * 60 * 1000;

// Compared against when the email is unknown, so a missing account takes as
// long to reject as a wrong password (no account enumeration by timing).
const DUMMY_HASH = bcrypt.hashSync("projectflow-timing-equaliser", BCRYPT_COST);

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

/** The cookie holds the raw token; the sessions table only ever sees its hash. */
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export class AuthService {
  private db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  /**
   * Check email + password against users.password_hash and open a session.
   */
  async authenticateUser(
    email: string,
    password: string
  ): Promise<{ accessToken: string; user: AuthUser }> {
    const { data: userData, error } = await this.db
      .from("users")
      .select("id, full_name, email, password_hash, skill_level, is_admin, created_at")
      .eq("email", String(email).trim())
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    const passwordMatches = await bcrypt.compare(String(password), userData?.password_hash ?? DUMMY_HASH);
    if (!userData || !passwordMatches) {
      throw new Error("Invalid credentials");
    }

    const accessToken = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    // Opportunistic cleanup keeps the table small without a scheduled job.
    await this.db.execute("DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP(6)");
    await this.db.execute("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)", [
      hashToken(accessToken),
      userData.id,
      expiresAt,
    ]);

    const user: AuthUser = {
      id: userData.id,
      email: userData.email,
      full_name: userData.full_name || userData.email.split("@")[0],
      skill_level: userData.skill_level ?? 1,
      is_admin: userData.is_admin ?? false,
      created_at: userData.created_at,
    };

    return { accessToken, user };
  }

  /**
   * Resolve a session cookie to the signed-in user's profile.
   */
  async getUserFromToken(token: string): Promise<AuthUser> {
    const [rows] = await this.db.query(
      `SELECT u.id, u.full_name, u.email, u.skill_level, u.is_admin, u.created_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.id = ? AND s.expires_at > UTC_TIMESTAMP(6)`,
      [hashToken(token)]
    );

    const userData = rows[0];
    if (!userData) {
      throw new Error("Invalid or expired token");
    }

    const user: AuthUser = {
      id: userData.id,
      email: userData.email || "",
      full_name: userData.full_name || (userData.email ? userData.email.split("@")[0] : "User"),
      skill_level: userData.skill_level ?? 1,
      is_admin: userData.is_admin ?? false,
      created_at: userData.created_at,
    };

    return user;
  }

  /**
   * Sign out: ends every session of the token's owner ("global", as before).
   */
  async logout(token?: string): Promise<boolean> {
    if (token) {
      try {
        await this.db.execute(
          `DELETE FROM sessions
            WHERE user_id = (SELECT user_id FROM (SELECT user_id FROM sessions WHERE id = ?) AS owner)`,
          [hashToken(token)]
        );
      } catch {
        // Session was already expired or removed
      }
    }
    return true;
  }

  /** Ends every session a user has (password reset, account changes). */
  async revokeUserSessions(userId: string): Promise<void> {
    await this.db.execute("DELETE FROM sessions WHERE user_id = ?", [userId]);
  }
}

export default AuthService;
