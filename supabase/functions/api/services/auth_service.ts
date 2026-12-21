import { SupabaseClient, createClient } from "@supabase/supabase-js";

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  skill_level?: number;
  is_admin?: boolean;
  created_at?: string;
}

export class AuthService {
  private supabaseClient: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabaseClient = supabaseClient;
  }

  /**
   * Authenticate user with Supabase Auth and fetch their profile.
   */
  async authenticateUser(
    email: string,
    password: string
  ): Promise<{ accessToken: string; user: AuthUser }> {
    // Create an isolated auth client so that signInWithPassword does NOT mutate
    // the server's shared admin client into an 'authenticated' non-admin user role.
    const authClient = createClient(
      process.env.SUPABASE_URL || "",
      process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "",
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data: authResponse, error: authError } =
      await authClient.auth.signInWithPassword({
        email,
        password,
      });

    if (authError || !authResponse.session || !authResponse.user) {
      throw new Error(authError?.message || "Invalid credentials");
    }

    const accessToken = authResponse.session.access_token;
    const userId = authResponse.user.id;

    // Fetch user profile metadata from the database (users table)
    const { data: userData, error: profileError } = await this.supabaseClient
      .from("users")
      .select("id, full_name, email, skill_level, is_admin")
      .eq("id", userId)
      .maybeSingle();

    if (profileError) {
      console.warn("Profile query warning:", profileError.message);
    }

    // Build user response with fallback to auth metadata if profile row isn't populated yet
    const user: AuthUser = {
      id: userId,
      email: authResponse.user.email || email,
      full_name:
        userData?.full_name ||
        authResponse.user.user_metadata?.full_name ||
        email.split("@")[0],
      skill_level: userData?.skill_level ?? 1,
      is_admin: userData?.is_admin ?? false,
      created_at: authResponse.user.created_at,
    };

    return { accessToken, user };
  }

  /**
   * Verify access token and return the authenticated user's profile.
   */
  async getUserFromToken(token: string): Promise<AuthUser> {
    const { data: authData, error: authError } =
      await this.supabaseClient.auth.getUser(token);

    if (authError || !authData.user) {
      throw new Error("Invalid or expired token");
    }

    const userId = authData.user.id;

    const { data: userData } = await this.supabaseClient
      .from("users")
      .select("id, full_name, email, skill_level, is_admin")
      .eq("id", userId)
      .maybeSingle();

    const user: AuthUser = {
      id: userId,
      email: authData.user.email || "",
      full_name:
        userData?.full_name ||
        authData.user.user_metadata?.full_name ||
        (authData.user.email ? authData.user.email.split("@")[0] : "User"),
      skill_level: userData?.skill_level ?? 1,
      is_admin: userData?.is_admin ?? false,
      created_at: authData.user.created_at,
    };

    return user;
  }

  /**
   * Sign out the user session.
   */
  async logout(token?: string): Promise<boolean> {
    if (token) {
      try {
        await this.supabaseClient.auth.admin.signOut(token, "global");
      } catch {
        // Token was already expired or revoked
      }
    }
    return true;
  }
}

export default AuthService;
