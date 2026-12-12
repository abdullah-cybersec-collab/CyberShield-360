import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  decryptItemsWithServer,
  encryptFieldsWithServer,
  evaluatePasswordStrength,
} from './cryptoClient';
import type {
  CategoryType,
  ContactMessageItem,
  ModuleName,
  RiskLevel,
  ScanLogItem,
  SecurityEventItem,
  ThemeKey,
  UserProfileDecrypted,
  UserProfileStored,
  VaultEntryDecrypted,
  VaultEntryStored,
} from '../types';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export async function ensureEncryptedUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
}): Promise<UserProfileDecrypted> {
  const { uid, displayName, email } = params;
  const profilePath = `users/${uid}`;
  const profileRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(profileRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, profilePath);
  }

  if (!snap.exists()) {
    const cleanName = (displayName || email.split('@')[0] || 'Security User').slice(0, 120);
    const cleanEmail = (email || 'unknown@example.com').slice(0, 200);
    const enc = await encryptFieldsWithServer({
      username: cleanName,
      email: cleanEmail,
    });

    const newProfile: UserProfileStored = {
      uid,
      usernameCiphertext: enc.username.ciphertext,
      usernameIv: enc.username.iv,
      usernameTag: enc.username.tag,
      emailCiphertext: enc.email.ciphertext,
      emailIv: enc.email.iv,
      emailTag: enc.email.tag,
      encryptionAlgorithm: 'AES-256-GCM',
      phisBestScore: 0,
      phisAttempts: 0,
      theme: 'cyber',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(profileRef, newProfile);
      snap = await getDoc(profileRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, profilePath);
    }
  }

  const stored = snap.data() as UserProfileStored;
  const decryptedMap = await decryptItemsWithServer([
    {
      id: uid,
      fields: {
        username: {
          ciphertext: stored.usernameCiphertext,
          iv: stored.usernameIv,
          tag: stored.usernameTag,
        },
        email: {
          ciphertext: stored.emailCiphertext,
          iv: stored.emailIv,
          tag: stored.emailTag,
        },
      },
    },
  ]);

  const res = decryptedMap[uid];
  if (!res?.ok && displayName && email) {
    // Re-encrypt profile with current server key if preview ephemeral key rotated
    const enc = await encryptFieldsWithServer({
      username: displayName.slice(0, 120),
      email: email.slice(0, 200),
    });
    try {
      await updateDoc(profileRef, {
        usernameCiphertext: enc.username.ciphertext,
        usernameIv: enc.username.iv,
        usernameTag: enc.username.tag,
        emailCiphertext: enc.email.ciphertext,
        emailIv: enc.email.iv,
        emailTag: enc.email.tag,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, profilePath);
    }
    return {
      uid,
      username: displayName,
      email,
      phisBestScore: stored.phisBestScore ?? 0,
      phisAttempts: stored.phisAttempts ?? 0,
      theme: stored.theme ?? 'cyber',
      rawEncrypted: {
        ...stored,
        usernameCiphertext: enc.username.ciphertext,
        usernameIv: enc.username.iv,
        usernameTag: enc.username.tag,
        emailCiphertext: enc.email.ciphertext,
        emailIv: enc.email.iv,
        emailTag: enc.email.tag,
      },
    };
  }

  return {
    uid,
    username: res?.decrypted?.username || displayName || 'User',
    email: res?.decrypted?.email || email || '',
    phisBestScore: stored.phisBestScore ?? 0,
    phisAttempts: stored.phisAttempts ?? 0,
    theme: stored.theme ?? 'cyber',
    rawEncrypted: stored,
  };
}

export async function updateProfileTheme(uid: string, theme: ThemeKey): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      theme,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateProfilePhisStats(
  uid: string,
  phisBestScore: number,
  phisAttempts: number
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      phisBestScore: Math.max(0, Math.min(100, Math.round(phisBestScore))),
      phisAttempts: Math.max(0, Math.round(phisAttempts)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateEncryptedProfileIdentity(
  uid: string,
  username: string,
  email: string
): Promise<UserProfileStored['usernameCiphertext']> {
  const path = `users/${uid}`;
  const enc = await encryptFieldsWithServer({
    username: username.trim().slice(0, 120),
    email: email.trim().slice(0, 200),
  });
  try {
    await updateDoc(doc(db, 'users', uid), {
      usernameCiphertext: enc.username.ciphertext,
      usernameIv: enc.username.iv,
      usernameTag: enc.username.tag,
      emailCiphertext: enc.email.ciphertext,
      emailIv: enc.email.iv,
      emailTag: enc.email.tag,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
  return enc.username.ciphertext;
}

export async function fetchDecryptedVaultEntries(uid: string): Promise<VaultEntryDecrypted[]> {
  const colPath = `users/${uid}/vaultEntries`;
  let snap;
  try {
    const q = query(
      collection(db, 'users', uid, 'vaultEntries'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    snap = await getDocs(q);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }

  const storedEntries: VaultEntryStored[] = snap.docs.map((d) => ({
    ...(d.data() as Omit<VaultEntryStored, 'id'>),
    id: d.id,
  }));

  if (storedEntries.length === 0) return [];

  const decryptPayload = storedEntries.map((entry) => ({
    id: entry.id,
    fields: {
      username: {
        ciphertext: entry.usernameCiphertext,
        iv: entry.usernameIv,
        tag: entry.usernameTag,
      },
      password: {
        ciphertext: entry.passwordCiphertext,
        iv: entry.passwordIv,
        tag: entry.passwordTag,
      },
    },
  }));

  const decryptedMap = await decryptItemsWithServer(decryptPayload);

  return storedEntries.map((entry) => {
    const dec = decryptedMap[entry.id];
    if (!dec?.ok || !dec.decrypted) {
      return {
        id: entry.id,
        serviceName: entry.serviceName,
        domain: entry.domain,
        category: entry.category,
        username: '[Encrypted with a previous key — edit to re-encrypt]',
        password: '',
        strengthScore: entry.strengthScore,
        decryptionError: true,
        rawEncrypted: entry,
      };
    }
    return {
      id: entry.id,
      serviceName: entry.serviceName,
      domain: entry.domain,
      category: entry.category,
      username: dec.decrypted.username,
      password: dec.decrypted.password,
      strengthScore: entry.strengthScore,
      decryptionError: false,
      rawEncrypted: entry,
    };
  });
}

export async function saveEncryptedVaultEntry(params: {
  uid: string;
  entryId?: string;
  serviceName: string;
  domain: string;
  category: CategoryType;
  username: string;
  password: string;
}): Promise<string> {
  const { uid, entryId, serviceName, domain, category, username, password } = params;
  const cleanService = serviceName.trim().slice(0, 120);
  let cleanDomain = domain.trim().slice(0, 256);
  if (!cleanDomain) {
    const slug = cleanService.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'example';
    cleanDomain = `https://${slug}.com`;
  } else if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(cleanDomain)) {
    cleanDomain = `https://${cleanDomain}`;
  }

  const strengthScore = evaluatePasswordStrength(password);
  const enc = await encryptFieldsWithServer({
    username: username.trim().slice(0, 1024),
    password: password.slice(0, 1024),
  });

  if (entryId) {
    const path = `users/${uid}/vaultEntries/${entryId}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'vaultEntries', entryId), {
        serviceName: cleanService,
        domain: cleanDomain,
        category,
        usernameCiphertext: enc.username.ciphertext,
        usernameIv: enc.username.iv,
        usernameTag: enc.username.tag,
        passwordCiphertext: enc.password.ciphertext,
        passwordIv: enc.password.iv,
        passwordTag: enc.password.tag,
        strengthScore,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
    return entryId;
  }

  const colPath = `users/${uid}/vaultEntries`;
  try {
    const created = await addDoc(collection(db, 'users', uid, 'vaultEntries'), {
      ownerId: uid,
      serviceName: cleanService,
      domain: cleanDomain,
      category,
      usernameCiphertext: enc.username.ciphertext,
      usernameIv: enc.username.iv,
      usernameTag: enc.username.tag,
      passwordCiphertext: enc.password.ciphertext,
      passwordIv: enc.password.iv,
      passwordTag: enc.password.tag,
      encryptionAlgorithm: 'AES-256-GCM',
      strengthScore,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return created.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, colPath);
  }
}

export async function deleteVaultEntry(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/vaultEntries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'vaultEntries', entryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchScanLogs(uid: string): Promise<ScanLogItem[]> {
  const colPath = `users/${uid}/scanLogs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'scanLogs'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as {
        ownerId: string;
        module: ModuleName;
        target: string;
        risk: RiskLevel;
        signalsCount: number;
        createdAt: unknown;
      };
      return {
        id: d.id,
        ownerId: data.ownerId,
        module: data.module,
        target: data.target,
        risk: data.risk,
        signalsCount: data.signalsCount,
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function createScanLog(params: {
  uid: string;
  module: ModuleName;
  target: string;
  risk: RiskLevel;
  signalsCount: number;
}): Promise<void> {
  const colPath = `users/${params.uid}/scanLogs`;
  try {
    await addDoc(collection(db, 'users', params.uid, 'scanLogs'), {
      ownerId: params.uid,
      module: params.module,
      target: params.target.slice(0, 256) || 'Item',
      risk: params.risk,
      signalsCount: Math.max(0, Math.min(1000, Math.round(params.signalsCount))),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, colPath);
  }
}

export async function clearAllScanLogs(uid: string): Promise<void> {
  const colPath = `users/${uid}/scanLogs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'scanLogs'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, colPath);
  }
}

export async function fetchSecurityEvents(uid: string): Promise<SecurityEventItem[]> {
  const colPath = `users/${uid}/securityEvents`;
  try {
    const q = query(
      collection(db, 'users', uid, 'securityEvents'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as {
        ownerId: string;
        eventType: SecurityEventItem['eventType'];
        detail: string;
        createdAt: unknown;
      };
      return {
        id: d.id,
        ownerId: data.ownerId,
        eventType: data.eventType,
        detail: data.detail,
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function logSecurityEvent(
  uid: string,
  eventType: SecurityEventItem['eventType'],
  detail: string
): Promise<void> {
  const colPath = `users/${uid}/securityEvents`;
  try {
    await addDoc(collection(db, 'users', uid, 'securityEvents'), {
      ownerId: uid,
      eventType,
      detail: detail.slice(0, 256),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, colPath);
  }
}

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 30);
}

export function isValidUsernameFormat(normalized: string): boolean {
  return /^[a-z0-9_.]{3,30}$/.test(normalized);
}

export async function checkUsernameAvailable(rawUsername: string): Promise<boolean> {
  const normalized = normalizeUsername(rawUsername);
  if (!isValidUsernameFormat(normalized)) return false;
  const path = `usernames/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'usernames', normalized));
    return !snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function reserveEncryptedUsername(params: {
  uid: string;
  username: string;
  email: string;
}): Promise<void> {
  const normalized = normalizeUsername(params.username);
  if (!isValidUsernameFormat(normalized)) {
    throw new Error('Username must be 3–30 characters using letters, numbers, "." or "_".');
  }
  const path = `usernames/${normalized}`;
  const docRef = doc(db, 'usernames', normalized);
  const existing = await getDoc(docRef);
  if (existing.exists()) {
    const existingOwner = (existing.data() as { ownerId?: string })?.ownerId;
    if (existingOwner === params.uid) return;
    throw new Error('This username is already taken. Try another handle.');
  }

  const enc = await encryptFieldsWithServer({
    email: params.email.trim().toLowerCase().slice(0, 200),
  });

  try {
    await setDoc(docRef, {
      ownerId: params.uid,
      emailCiphertext: enc.email.ciphertext,
      emailIv: enc.email.iv,
      emailTag: enc.email.tag,
      encryptionAlgorithm: 'AES-256-GCM',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function resolveEmailForUsernameLogin(
  rawUsername: string,
  password: string
): Promise<string> {
  const normalized = normalizeUsername(rawUsername);
  if (!isValidUsernameFormat(normalized)) {
    throw new Error('Sorry, your username or password was incorrect. Please double-check them.');
  }

  let snap;
  try {
    snap = await getDoc(doc(db, 'usernames', normalized));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `usernames/${normalized}`);
  }

  if (!snap.exists()) {
    throw new Error('Sorry, your username or password was incorrect. Please double-check them.');
  }

  const data = snap.data() as {
    ownerId?: string;
    emailCiphertext?: string;
    emailIv?: string;
    emailTag?: string;
  };

  if (!data?.ownerId || !data.emailCiphertext || !data.emailIv || !data.emailTag) {
    throw new Error('Account lookup record is incomplete.');
  }

  const resp = await fetch('/api/auth/resolve-username-login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uid: data.ownerId,
      password,
      emailEnvelope: {
        ciphertext: data.emailCiphertext,
        iv: data.emailIv,
        tag: data.emailTag,
      },
    }),
  });

  const payload = (await resp.json().catch(() => ({}))) as {
    email?: string;
    code?: string;
    error?: string;
  };

  if (!resp.ok || !payload.email) {
    const codePrefix = payload.code ? `${payload.code}::` : '';
    throw new Error(
      `${codePrefix}${payload.error || 'Sorry, your username or password was incorrect.'}`
    );
  }

  return payload.email;
}

export async function requestAccountRecoveryByUsername(rawUsername: string): Promise<void> {
  const normalized = normalizeUsername(rawUsername);
  if (!isValidUsernameFormat(normalized)) {
    throw new Error('Please enter a valid email address or username (3–30 characters).');
  }

  let snap;
  try {
    snap = await getDoc(doc(db, 'usernames', normalized));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `usernames/${normalized}`);
  }

  if (!snap.exists()) {
    // Generic success so account enumeration is prevented while avoiding UX confusion
    return;
  }

  const data = snap.data() as {
    ownerId?: string;
    emailCiphertext?: string;
    emailIv?: string;
    emailTag?: string;
  };

  if (!data?.ownerId || !data.emailCiphertext || !data.emailIv || !data.emailTag) {
    return;
  }

  const resp = await fetch('/api/auth/request-account-recovery', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uid: data.ownerId,
      emailEnvelope: {
        ciphertext: data.emailCiphertext,
        iv: data.emailIv,
        tag: data.emailTag,
      },
    }),
  });

  if (!resp.ok) {
    const payload = (await resp.json().catch(() => ({}))) as {
      code?: string;
      error?: string;
    };
    const codePrefix = payload.code ? `${payload.code}::` : '';
    throw new Error(`${codePrefix}${payload.error || 'Could not send account recovery email.'}`);
  }
}

export async function submitContactMessage(params: {
  senderName: string;
  senderEmail: string;
  message: string;
  senderUid?: string;
}): Promise<string> {
  const cleanName = params.senderName.trim().slice(0, 120);
  const cleanEmail = params.senderEmail.trim().toLowerCase().slice(0, 254);
  const cleanMessage = params.message.trim().slice(0, 3000);
  const senderUid = (params.senderUid || 'guest').slice(0, 128);

  if (!cleanName) throw new Error('Please enter your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!cleanMessage) throw new Error('Please write a message before sending.');

  const colPath = 'contactMessages';
  try {
    const created = await addDoc(collection(db, 'contactMessages'), {
      senderName: cleanName,
      senderEmail: cleanEmail,
      message: cleanMessage,
      senderUid,
      createdAt: serverTimestamp(),
    });
    return created.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, colPath);
  }
}

export async function fetchContactMessagesAdmin(): Promise<ContactMessageItem[]> {
  const colPath = 'contactMessages';
  try {
    const q = query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as {
        senderName: string;
        senderEmail: string;
        message: string;
        senderUid: string;
        createdAt: unknown;
      };
      return {
        id: d.id,
        senderName: data.senderName,
        senderEmail: data.senderEmail,
        message: data.message,
        senderUid: data.senderUid,
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function deleteContactMessageAdmin(messageId: string): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', messageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}


