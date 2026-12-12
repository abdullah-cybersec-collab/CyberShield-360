export type ThemeKey = 'cyber' | 'matrix' | 'neon' | 'sunset' | 'ocean';

export type ColorMode = 'dark' | 'light';

export type Language = 'en' | 'ur';

export interface AssistantPageContext {
  activeView: WorkspaceView | 'landing';
  viewTitle: string;
  contextSummary: string;
}

export type CategoryType = 'Developer' | 'Social Media' | 'Financial' | 'Personal';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export type ModuleName =
  | 'Password Manager'
  | 'Breach Checker'
  | 'MalwareScan'
  | 'MailGuard'
  | 'LinkLens'
  | 'PhisAware'
  | 'Security Center';

export type WorkspaceView =
  | 'dashboard'
  | 'passwords'
  | 'breach'
  | 'malware'
  | 'mail'
  | 'links'
  | 'phisaware'
  | 'activity'
  | 'security'
  | 'contact';

export interface ContactMessageItem {
  id: string;
  senderName: string;
  senderEmail: string;
  message: string;
  senderUid: string;
  createdAtMs: number;
}

export interface EncryptedEnvelope {
  ciphertext: string;
  iv: string;
  tag: string;
}

export interface UserProfileStored {
  uid: string;
  usernameCiphertext: string;
  usernameIv: string;
  usernameTag: string;
  emailCiphertext: string;
  emailIv: string;
  emailTag: string;
  encryptionAlgorithm: 'AES-256-GCM';
  phisBestScore: number;
  phisAttempts: number;
  theme: ThemeKey;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfileDecrypted {
  uid: string;
  username: string;
  email: string;
  phisBestScore: number;
  phisAttempts: number;
  theme: ThemeKey;
  rawEncrypted: UserProfileStored;
}

export interface VaultEntryStored {
  id: string;
  ownerId: string;
  serviceName: string;
  domain: string;
  category: CategoryType;
  usernameCiphertext: string;
  usernameIv: string;
  usernameTag: string;
  passwordCiphertext: string;
  passwordIv: string;
  passwordTag: string;
  encryptionAlgorithm: 'AES-256-GCM';
  strengthScore: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VaultEntryDecrypted {
  id: string;
  serviceName: string;
  domain: string;
  category: CategoryType;
  username: string;
  password: string;
  strengthScore: number;
  decryptionError?: boolean;
  rawEncrypted: VaultEntryStored;
}

export interface ScanLogItem {
  id: string;
  ownerId: string;
  module: ModuleName;
  target: string;
  risk: RiskLevel;
  signalsCount: number;
  createdAtMs: number;
}

export interface SecurityEventItem {
  id: string;
  ownerId: string;
  eventType: 'sign_in' | 'vault_write' | 'vault_decrypt' | 'profile_update' | 'security_audit';
  detail: string;
  createdAtMs: number;
}

export interface CryptoStatus {
  algorithm: string;
  keyDerivation: string;
  keyConfigured: boolean;
  aadBound: boolean;
}
