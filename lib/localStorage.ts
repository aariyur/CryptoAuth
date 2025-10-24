import { promises as fs } from "fs";
import path from "path";
import { FingerprintData } from "./fingerprint";

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const FINGERPRINTS_DIR = path.join(DATA_DIR, "fingerprints");

export interface UserRecord {
  user_id: string;
  tenant_id: string;
  email?: string;
  template_hash: string;
  fingerprint_id: string;
  baseline_embedding: number[]; // The embedding vector for comparison
  created_at: string;
  last_login?: string;
  version: string;
}

export interface FingerprintRecord {
  fingerprint_id: string;
  user_id: string;
  tenant_id: string;
  fingerprint_data: FingerprintData;
  fingerprint_string: string; // The embedding-ready string
  ip_address?: string;
  created_at: string;
  event_type: "signup" | "login";
  verification_score?: number;
  anomaly_flags?: {
    keystrokeAnomaly: boolean;
    mouseMovementAnomaly: boolean;
    deviceChange: boolean;
    severityLevel: string;
    reasons: string[];
  };
}

/**
 * Initialize the data directory and files
 */
async function ensureDataDirectory() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.mkdir(FINGERPRINTS_DIR, { recursive: true });
  } catch (error) {
    // Directory might already exist
  }

  // Create users.json if it doesn't exist
  try {
    await fs.access(USERS_FILE);
  } catch {
    await fs.writeFile(USERS_FILE, JSON.stringify([], null, 2));
  }
}

/**
 * Read all users from the JSON file
 */
async function readUsers(): Promise<UserRecord[]> {
  await ensureDataDirectory();
  try {
    const data = await fs.readFile(USERS_FILE, "utf-8");
    return JSON.parse(data);
  } catch {
    return [];
  }
}

/**
 * Write users to the JSON file
 */
async function writeUsers(users: UserRecord[]) {
  await ensureDataDirectory();
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

/**
 * Store a new user record
 */
export async function storeUser(user: UserRecord) {
  const users = await readUsers();

  // Check if user already exists (by tenant_id and user_id)
  const existingIndex = users.findIndex(
    u => u.tenant_id === user.tenant_id && u.user_id === user.user_id
  );

  if (existingIndex >= 0) {
    // Update existing user
    users[existingIndex] = { ...users[existingIndex], ...user };
  } else {
    // Add new user
    users.push(user);
  }

  await writeUsers(users);
}

/**
 * Get a user by tenant_id and user_id
 */
export async function getUser(tenant_id: string, user_id: string): Promise<UserRecord | null> {
  const users = await readUsers();
  return users.find(u => u.tenant_id === tenant_id && u.user_id === user_id) || null;
}

/**
 * Get the baseline fingerprint data for a user
 */
export async function getBaselineFingerprint(tenant_id: string, user_id: string): Promise<FingerprintRecord | null> {
  const fingerprints = await getUserFingerprints(tenant_id, user_id);
  // Return the first signup fingerprint (baseline)
  const baseline = fingerprints.find(fp => fp.event_type === "signup");
  return baseline || null;
}

/**
 * Store a fingerprint record
 */
export async function storeFingerprint(fingerprint: FingerprintRecord) {
  await ensureDataDirectory();

  const filename = `${fingerprint.fingerprint_id}.json`;
  const filepath = path.join(FINGERPRINTS_DIR, filename);

  await fs.writeFile(filepath, JSON.stringify(fingerprint, null, 2));
}

/**
 * Get a fingerprint by ID
 */
export async function getFingerprint(fingerprint_id: string): Promise<FingerprintRecord | null> {
  await ensureDataDirectory();

  const filepath = path.join(FINGERPRINTS_DIR, `${fingerprint_id}.json`);

  try {
    const data = await fs.readFile(filepath, "utf-8");
    return JSON.parse(data);
  } catch {
    return null;
  }
}

/**
 * Get all fingerprints for a specific user
 */
export async function getUserFingerprints(tenant_id: string, user_id: string): Promise<FingerprintRecord[]> {
  await ensureDataDirectory();

  try {
    const files = await fs.readdir(FINGERPRINTS_DIR);
    const fingerprints: FingerprintRecord[] = [];

    for (const file of files) {
      if (file.endsWith('.json')) {
        const filepath = path.join(FINGERPRINTS_DIR, file);
        const data = await fs.readFile(filepath, "utf-8");
        const fingerprint = JSON.parse(data) as FingerprintRecord;

        if (fingerprint.tenant_id === tenant_id && fingerprint.user_id === user_id) {
          fingerprints.push(fingerprint);
        }
      }
    }

    return fingerprints.sort((a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  } catch {
    return [];
  }
}

/**
 * Get all users (for admin purposes)
 */
export async function getAllUsers(): Promise<UserRecord[]> {
  return readUsers();
}

/**
 * Delete a user and all their fingerprints
 */
export async function deleteUser(tenant_id: string, user_id: string) {
  // Remove from users.json
  const users = await readUsers();
  const filteredUsers = users.filter(
    u => !(u.tenant_id === tenant_id && u.user_id === user_id)
  );
  await writeUsers(filteredUsers);

  // Remove all fingerprints
  const fingerprints = await getUserFingerprints(tenant_id, user_id);
  for (const fp of fingerprints) {
    const filepath = path.join(FINGERPRINTS_DIR, `${fp.fingerprint_id}.json`);
    try {
      await fs.unlink(filepath);
    } catch {
      // Ignore errors
    }
  }
}

/**
 * Update user's last login time
 */
export async function updateLastLogin(tenant_id: string, user_id: string) {
  const users = await readUsers();
  const user = users.find(u => u.tenant_id === tenant_id && u.user_id === user_id);

  if (user) {
    user.last_login = new Date().toISOString();
    await writeUsers(users);
  }
}
