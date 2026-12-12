import type { RiskLevel } from '../types';

export interface FindingItem {
  msg: string;
  pts: number;
}

export interface FileScanReport {
  fileName: string;
  fileSize: number;
  sha256: string;
  entropy: number;
  score: number;
  risk: RiskLevel;
  findings: FindingItem[];
  truncatedHash: boolean;
}

export interface UrlAnalysisReport {
  score: number;
  risk: RiskLevel;
  findings: FindingItem[];
  parts: {
    protocol: string;
    host: string;
    registeredDomain: string;
    path: string;
  } | null;
  note: string;
}

export interface EmailAnalysisReport {
  from: string;
  replyTo: string;
  returnPath: string;
  subject: string;
  findings: FindingItem[];
  links: Array<{ url: string; score: number }>;
  score: number;
  risk: RiskLevel;
}

export interface BreachRecord {
  name: string;
  date: string;
  entries: string;
  dataTypes: string[];
  severity: 'High' | 'Critical';
}

export interface PhishScenario {
  from: string;
  addr: string;
  subj: string;
  time: string;
  ctx?: string;
  body: string[];
  links: Array<[string, string]>;
  attach?: string;
  phish: boolean;
  flags: string[];
  why: string;
  tip: string;
}

export const EICAR_TEST_STRING =
  'X5O!P%@AP[4\\PZX54(P^)7CC)7}$' + 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE!' + '$H+H*';
const EICAR_SHA256 = '275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f';

const DANGEROUS_EXT = [
  'exe', 'scr', 'bat', 'cmd', 'com', 'pif', 'vbs', 'vbe', 'js', 'jse', 'wsf', 'ps1', 'msi', 'jar', 'lnk', 'hta', 'dll',
];
const COMPRESSED_EXT = [
  'zip', 'rar', '7z', 'gz', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'mp3', 'mp4', 'mkv', 'pdf', 'docx', 'xlsx', 'pptx', 'apk', 'jar',
];

const MALWARE_PATTERNS: Array<[RegExp, string, number]> = [
  [/powershell(\.exe)?\s+.*-(enc|encodedcommand)/i, 'Encoded PowerShell command', 30],
  [/FromBase64String|atob\(/i, 'Base64 decoding routine (often hides payloads)', 10],
  [/WScript\.Shell|Scripting\.FileSystemObject|CreateObject\(/i, 'Uses Windows scripting objects', 20],
  [/certutil\s+-urlcache|bitsadmin\s+\/transfer|Invoke-WebRequest|DownloadString|DownloadFile/i, 'Downloads additional payloads from the internet', 25],
  [/cmd(\.exe)?\s+\/c/i, 'Spawns a command shell', 15],
  [/eval\s*\(|unescape\(|String\.fromCharCode/i, 'JavaScript obfuscation functions', 15],
  [/\/JavaScript|\/OpenAction|\/Launch/, 'PDF contains active content (JavaScript or auto-launch)', 25],
  [/Auto_Open|AutoOpen|Document_Open|vbaProject\.bin/i, 'Office auto-run macro markers', 30],
];

function shannonEntropy(bytes: Uint8Array): number {
  if (bytes.length === 0) return 0;
  const freq = new Array<number>(256).fill(0);
  for (let i = 0; i < bytes.length; i++) freq[bytes[i]]++;
  let entropy = 0;
  for (const count of freq) {
    if (count > 0) {
      const p = count / bytes.length;
      entropy -= p * Math.log2(p);
    }
  }
  return entropy;
}

export async function scanLocalFile(file: File): Promise<FileScanReport> {
  const MAX_BYTES = 8 * 1024 * 1024;
  const buf = await file.slice(0, MAX_BYTES).arrayBuffer();
  const bytes = new Uint8Array(buf);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  const sha256 = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const entropy = shannonEntropy(bytes);
  const text = new TextDecoder('latin1').decode(bytes.slice(0, 400000));
  const name = file.name;
  const parts = name.toLowerCase().split('.');
  const ext = parts.length > 1 ? parts.pop() || '' : '';
  const findings: FindingItem[] = [];

  if (sha256 === EICAR_SHA256 || text.includes('EICAR-STANDARD-ANTIVIRUS-TEST-FILE!')) {
    findings.push({
      msg: 'Matches the EICAR antivirus test signature (harmless industry test file)',
      pts: 100,
    });
  }
  if (/\.(pdf|docx?|xlsx?|pptx?|jpe?g|png|gif|txt|zip|rtf)\.(exe|scr|bat|cmd|js|vbs|ps1|com|jar|msi|hta|lnk)$/i.test(name)) {
    findings.push({
      msg: 'Double extension: the file pretends to be a document but is executable',
      pts: 40,
    });
  } else if (DANGEROUS_EXT.includes(ext)) {
    findings.push({ msg: `.${ext} files can execute code on your computer`, pts: 20 });
  }
  if (bytes[0] === 0x4d && bytes[1] === 0x5a && !['exe', 'dll', 'scr', 'com', 'sys', 'msi'].includes(ext)) {
    findings.push({
      msg: 'Starts with a Windows executable header (MZ) while disguised with another extension',
      pts: 40,
    });
  }
  if (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46 && ext) {
    findings.push({ msg: 'Linux executable (ELF) disguised with a file extension', pts: 40 });
  }
  if (entropy > 7.2 && bytes.length > 2048 && !COMPRESSED_EXT.includes(ext)) {
    findings.push({
      msg: `Very high entropy (${entropy.toFixed(2)} bits/byte) suggests packing or obfuscation`,
      pts: 20,
    });
  }
  for (const [pattern, msg, pts] of MALWARE_PATTERNS) {
    if (pattern.test(text)) findings.push({ msg, pts });
  }

  const score = Math.min(100, findings.reduce((sum, x) => sum + x.pts, 0));
  const risk: RiskLevel = score >= 50 ? 'High' : score >= 20 ? 'Medium' : 'Low';
  return {
    fileName: name,
    fileSize: file.size,
    sha256,
    entropy,
    score,
    risk,
    findings,
    truncatedHash: file.size > MAX_BYTES,
  };
}

const BRANDS: Record<string, string[]> = {
  paypal: ['paypal.com'],
  microsoft: ['microsoft.com', 'office.com', 'outlook.com', 'live.com'],
  apple: ['apple.com', 'icloud.com'],
  amazon: ['amazon.com', 'amazon.co.uk'],
  google: ['google.com', 'gmail.com', 'youtube.com'],
  netflix: ['netflix.com'],
  facebook: ['facebook.com', 'facebookmail.com'],
  instagram: ['instagram.com'],
  linkedin: ['linkedin.com'],
  dhl: ['dhl.com'],
  hbl: ['hbl.com'],
  meezan: ['meezanbank.com'],
  easypaisa: ['easypaisa.com.pk'],
  jazzcash: ['jazzcash.com.pk'],
  daraz: ['daraz.pk'],
  fbr: ['fbr.gov.pk'],
  nadra: ['nadra.gov.pk'],
};
const SUSPICIOUS_TLDS = ['xyz', 'top', 'click', 'zip', 'tk', 'ml', 'ga', 'cf', 'gq', 'work', 'support', 'live', 'info', 'buzz', 'icu', 'ru'];
const URL_SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'ow.ly', 'rebrand.ly', 'shorturl.at'];

function registeredDomain(host: string): string {
  const parts = host.toLowerCase().replace(/\.$/, '').split('.');
  if (parts.length <= 2) return parts.join('.');
  if (parts[parts.length - 1].length === 2 && ['com', 'co', 'org', 'net', 'gov', 'edu', 'ac'].includes(parts[parts.length - 2])) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function checkBrandLookalike(host: string): string | null {
  const normalized = host.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e');
  const tokens = normalized.split(/[.\-_]/);
  for (const [brand, validDomains] of Object.entries(BRANDS)) {
    const matched = tokens.some((tok) => (brand.length >= 6 ? tok.includes(brand) : tok === brand));
    if (matched && !validDomains.some((d) => host === d || host.endsWith('.' + d))) {
      return brand;
    }
  }
  return null;
}

export function analyzeUrlRisk(raw: string): UrlAnalysisReport | null {
  let target = raw.trim();
  let note = '';
  if (/^(javascript|data|vbscript):/i.test(target)) {
    return {
      score: 100,
      risk: 'High',
      findings: [{ msg: `Dangerous URL scheme (${target.split(':')[0]}:) can execute scripts`, pts: 100 }],
      parts: null,
      note,
    };
  }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(target)) {
    target = 'http://' + target;
    note = 'No protocol scheme was provided, so http:// was assumed for inspection.';
  }
  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    return null;
  }
  if (!parsed.hostname || (!parsed.hostname.includes('.') && !/^\d+$/.test(parsed.hostname))) {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const rd = registeredDomain(host);
  const findings: FindingItem[] = [];

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || /^0x[0-9a-f]+$/i.test(host) || /^\d{8,10}$/.test(host)) {
    findings.push({ msg: 'Host is a raw IP address instead of a domain name', pts: 30 });
  }
  const lookalike = checkBrandLookalike(host);
  if (lookalike) {
    findings.push({
      msg: `Brand name "${lookalike}" appears in the host, while the registered domain is ${rd}`,
      pts: 25,
    });
  }
  if (host.includes('xn--')) {
    findings.push({ msg: 'Punycode (xn--) domain may use homograph look-alike characters', pts: 20 });
  }
  if (parsed.username) {
    findings.push({ msg: 'Contains user-info (@) credentials that can obscure the real destination', pts: 25 });
  }
  if (parsed.protocol === 'http:') {
    findings.push({ msg: 'Connection is unencrypted (HTTP rather than HTTPS)', pts: 10 });
  }
  const tld = host.split('.').pop() || '';
  if (SUSPICIOUS_TLDS.includes(tld)) {
    findings.push({ msg: `Top-level domain .${tld} is frequently abused in phishing campaigns`, pts: 10 });
  }
  if (URL_SHORTENERS.includes(rd)) {
    findings.push({ msg: 'URL shortener hides the final destination host', pts: 15 });
  }
  if (host.split('.').length - rd.split('.').length >= 3) {
    findings.push({ msg: 'Unusually deep subdomain nesting', pts: 10 });
  }
  if ((host.match(/-/g) || []).length >= 3) {
    findings.push({ msg: 'Excessive hyphens in the domain name', pts: 10 });
  }
  if (parsed.port && !['80', '443'].includes(parsed.port)) {
    findings.push({ msg: `Uses non-standard port (${parsed.port})`, pts: 10 });
  }
  const sensitiveKeywords = [
    'login', 'signin', 'verify', 'secure', 'update', 'account', 'banking', 'confirm', 'wallet', 'password', 'invoice', 'payment',
  ].filter((kw) => (host + parsed.pathname).toLowerCase().includes(kw));
  if (sensitiveKeywords.length > 0) {
    findings.push({
      msg: 'Sensitive keywords detected: ' + sensitiveKeywords.join(', '),
      pts: Math.min(20, sensitiveKeywords.length * 7),
    });
  }
  if (/[?&](url|redirect|redir|next|target|link)=https?/i.test(parsed.search)) {
    findings.push({ msg: 'Contains an embedded redirect parameter to another website', pts: 10 });
  }
  if (target.length > 100) {
    findings.push({ msg: `Long URL (${target.length} characters)`, pts: 5 });
  }
  if ((parsed.href.match(/%[0-9a-f]{2}/gi) || []).length >= 5) {
    findings.push({ msg: 'Heavy percent-encoding can mask destination paths', pts: 5 });
  }

  const score = Math.min(100, findings.reduce((sum, x) => sum + x.pts, 0));
  const risk: RiskLevel = score >= 60 ? 'High' : score >= 30 ? 'Medium' : 'Low';
  return {
    score,
    risk,
    findings,
    parts: {
      protocol: parsed.protocol,
      host,
      registeredDomain: rd,
      path: parsed.pathname + parsed.search || '/',
    },
    note,
  };
}

const FREE_MAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'proton.me', 'protonmail.com'];

export const SAMPLE_PHISHING_EMAIL = `From: "PayPal Support" <service@paypal-secure-login.xyz>
Reply-To: verify@mail-support-desk.top
Return-Path: <bounce@mailer77.cheap-hosting.ru>
Subject: URGENT: Your account has been limited - verify within 24 hours
Authentication-Results: mx.example.com; spf=fail; dkim=fail; dmarc=fail

Dear customer,

We detected unusual activity on your account. Your account will be suspended immediately unless you confirm your password and card number within 24 hours.

<a href="http://185.234.12.9/paypal/login.php">https://www.paypal.com/signin</a>

Attachment: Account_Statement.html

PayPal Security Team`;

export function analyzeEmailContent(raw: string): EmailAnalysisReport {
  const headerVal = (name: string): string => {
    const match = raw.match(new RegExp('^' + name + ':\\s*(.+)$', 'im'));
    return match ? match[1].trim() : '';
  };
  const extractAddr = (s: string): string => {
    const match = s.match(/<([^>]+)>/) || s.match(/([^\s<>"']+@[^\s<>"']+)/);
    return match ? match[1].toLowerCase() : '';
  };
  const extractDomain = (a: string): string =>
    a.includes('@') ? a.split('@').pop()?.replace(/[>\s]/g, '') || '' : '';

  const from = headerVal('From');
  const replyTo = headerVal('Reply-To');
  const returnPath = headerVal('Return-Path');
  const subject = headerVal('Subject');

  const fromDom = extractDomain(extractAddr(from));
  const replyDom = extractDomain(extractAddr(replyTo));
  const retDom = extractDomain(extractAddr(returnPath));
  const displayName = from.replace(/<.*>/, '').replace(/["']/g, '').trim().toLowerCase();

  const findings: FindingItem[] = [];

  if (fromDom) {
    const lookalike = checkBrandLookalike(fromDom);
    if (lookalike) {
      findings.push({
        msg: `Sender domain ${fromDom} imitates "${lookalike}" without matching the official domain`,
        pts: 30,
      });
    } else {
      const displayBrand = Object.keys(BRANDS).find(
        (b) =>
          displayName.split(/\W+/).includes(b) &&
          !BRANDS[b].some((d) => fromDom === d || fromDom.endsWith('.' + d))
      );
      if (displayBrand) {
        findings.push({
          msg: `Display name mentions "${displayBrand}" while the address originates from ${fromDom}`,
          pts: 25,
        });
      }
    }
    if (
      FREE_MAIL_DOMAINS.includes(fromDom) &&
      /ceo|director|manager|president|\bhr\b|support|helpdesk|security|admin|billing/.test(displayName)
    ) {
      findings.push({
        msg: 'Authority or department title sent from a free consumer webmail domain',
        pts: 20,
      });
    }
  }

  if (replyDom && fromDom && registeredDomain(replyDom) !== registeredDomain(fromDom)) {
    findings.push({
      msg: `Reply-To domain (${replyDom}) differs from sender domain (${fromDom})`,
      pts: 25,
    });
  }
  if (retDom && fromDom && registeredDomain(retDom) !== registeredDomain(fromDom)) {
    findings.push({
      msg: `Return-Path domain (${retDom}) mismatches sender domain`,
      pts: 10,
    });
  }

  for (const proto of ['spf', 'dkim', 'dmarc']) {
    if (new RegExp(proto + '=(fail|softfail|permerror)', 'i').test(raw)) {
      findings.push({
        msg: `${proto.toUpperCase()} authentication failed: sender identity may be spoofed`,
        pts: 15,
      });
    }
  }

  const urgencyHits = [
    ...new Set(
      (
        raw.match(
          /urgent|immediately|within \d+ (hours?|days?)|suspend\w*|locked|final notice|act now|expires? (today|soon)|unusual activity|verify your|confirm your/gi
        ) || []
      ).map((s) => s.toLowerCase())
    ),
  ];
  if (urgencyHits.length > 0) {
    findings.push({
      msg: 'Pressure or urgency phrasing: ' + urgencyHits.slice(0, 5).join(', '),
      pts: urgencyHits.length >= 3 ? 20 : 10,
    });
  }
  if (/password|passcode|\botp\b|\bpin\b|cnic|card number|cvv|login details|ssn|bank account/i.test(raw)) {
    findings.push({ msg: 'Requests sensitive secrets (password, card, OTP, or ID)', pts: 15 });
  }
  if (/gift card|wire transfer|bitcoin|crypto wallet|western union/i.test(raw)) {
    findings.push({ msg: 'Requests an irreversible or untraceable payment method', pts: 15 });
  }
  if (/qr code|scan the code/i.test(raw)) {
    findings.push({ msg: 'Asks recipient to scan a QR code (QR phishing)', pts: 10 });
  }
  if (/^dear (customer|user|client|member|account holder)/im.test(raw)) {
    findings.push({ msg: 'Uses generic impersonal salutation', pts: 5 });
  }

  const attachLine = raw
    .split('\n')
    .filter((l) => /attach|filename/i.test(l))
    .join(' ');
  const riskyAttach = attachLine.match(
    /[\w\-. ]+\.(exe|scr|js|vbs|bat|cmd|html?|hta|iso|lnk|jar|zip|rar|docm|xlsm)\b/i
  );
  if (riskyAttach) {
    findings.push({ msg: 'Risky attachment type detected: ' + riskyAttach[0].trim(), pts: 25 });
  }

  const urlSet = new Set<string>();
  for (const match of raw.match(/https?:\/\/[^\s<>"')]+/gi) || []) {
    urlSet.add(match);
  }
  for (const match of raw.matchAll(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gis)) {
    const shown = match[2].replace(/<[^>]+>/g, '').trim();
    if (/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/i.test(shown)) {
      const a = analyzeUrlRisk(shown);
      const b = analyzeUrlRisk(match[1]);
      if (a?.parts && b?.parts && a.parts.registeredDomain !== b.parts.registeredDomain) {
        findings.push({
          msg: `Displayed link text shows ${a.parts.registeredDomain} but points to ${b.parts.registeredDomain}`,
          pts: 25,
        });
      }
    }
  }

  const links = [...urlSet]
    .slice(0, 8)
    .map((url) => ({ url, report: analyzeUrlRisk(url) }))
    .filter((x): x is { url: string; report: UrlAnalysisReport } => x.report !== null)
    .map((x) => ({ url: x.url, score: x.report.score }));

  const maxLinkScore = Math.max(0, ...links.map((l) => l.score));
  if (maxLinkScore >= 60) {
    findings.push({ msg: 'Contains a link with high-risk phishing indicators', pts: 30 });
  } else if (maxLinkScore >= 30) {
    findings.push({ msg: 'Contains a suspicious link', pts: 15 });
  }

  const score = Math.min(100, findings.reduce((sum, x) => sum + x.pts, 0));
  const risk: RiskLevel = score >= 60 ? 'High' : score >= 30 ? 'Medium' : 'Low';
  return { from, replyTo, returnPath, subject, findings, links, score, risk };
}

const BREACH_SAMPLE_DB: Record<string, BreachRecord[]> = {
  'breached@example.com': [
    {
      name: 'Canva Security Incident',
      date: 'May 2019',
      entries: '137,000,000 accounts',
      dataTypes: ['Passwords (salted bcrypt)', 'Email addresses', 'Usernames', 'Names'],
      severity: 'High',
    },
    {
      name: 'Wattpad Data Breach',
      date: 'June 2020',
      entries: '268,000,000 accounts',
      dataTypes: ['Email addresses', 'Usernames', 'Passwords', 'IP Addresses'],
      severity: 'Critical',
    },
    {
      name: 'Collection #1 Breach List',
      date: 'January 2019',
      entries: '773,000,000 records',
      dataTypes: ['Email addresses', 'Passwords'],
      severity: 'High',
    },
  ],
};

export function checkDataBreach(query: string): BreachRecord[] {
  return BREACH_SAMPLE_DB[query.trim().toLowerCase()] || [];
}

export const PHIS_SCENARIOS: PhishScenario[] = [
  {
    from: 'PayPal Service',
    addr: 'service@paypal-secure-login.xyz',
    subj: 'Action required: your account has been limited',
    time: 'Mon 09:14',
    body: [
      'Dear customer,',
      'We noticed unusual activity and have temporarily limited your account. Confirm your identity within 24 hours or your account will be permanently closed.',
      '{0}',
      'PayPal Security Team',
    ],
    links: [['Restore my account now', 'http://paypal-secure-login.xyz/verify?id=88213']],
    phish: true,
    flags: [
      'Sender domain paypal-secure-login.xyz is not paypal.com',
      'Generic greeting ("Dear customer")',
      'Threat plus a 24-hour deadline creates panic',
      'The button points to a look-alike .xyz site',
    ],
    why: 'Real PayPal emails come from paypal.com and never threaten closure with a short deadline. The button leads to a different domain built to look official.',
    tip: 'Hover over links before clicking. If you are worried, open the official site by typing its address yourself.',
  },
  {
    from: 'Google',
    addr: 'no-reply@accounts.google.com',
    subj: 'Security alert: new sign-in on Windows',
    time: 'Tue 18:42',
    body: [
      'Hi,',
      'Your Google Account was just signed in to from a new Windows device. If this was you, you do not need to do anything.',
      'If it was not you, review the activity here: {0}',
    ],
    links: [['Check activity', 'https://myaccount.google.com/notifications']],
    phish: false,
    flags: [
      'Sender is accounts.google.com',
      'Link points to myaccount.google.com, a real Google domain',
      'No request for a password or payment',
      'Says no action is needed if it was you',
    ],
    why: 'Routine security alerts look alarming, but this one is consistent: official sender and link domains, no demand for secrets, and no artificial deadline.',
    tip: 'Even for genuine alerts, the safest habit is to open the site yourself instead of using the email link.',
  },
  {
    from: 'FBR Tax Refund Cell',
    addr: 'refund@fbr-gov-pk.com',
    subj: 'Income tax refund of Rs. 48,720 approved',
    time: 'Wed 11:03',
    ctx: 'You have not applied for any tax refund.',
    body: [
      'Dear taxpayer,',
      'Your refund has been approved. To receive it, submit your CNIC, bank account number and the OTP sent to your phone.',
      '{0}',
      'The refund expires in 48 hours.',
    ],
    links: [['Claim refund', 'http://fbr-gov-pk.com/refund/claim']],
    phish: true,
    flags: [
      'Government bodies use .gov.pk, not fbr-gov-pk.com',
      'Asks for CNIC, bank account and OTP',
      'OTPs must never be shared',
      'Unexpected money plus an expiry deadline',
    ],
    why: 'Scammers use unexpected refunds to rush you. A real tax authority never asks for an OTP, and official portals use .gov.pk.',
    tip: 'No genuine organisation asks for your OTP. Treat any OTP request as a scam.',
  },
  {
    from: 'Hamza Raza (CEO)',
    addr: 'hamza.raza.ceo@gmail.com',
    subj: 'Quick favour - are you at your desk?',
    time: 'Thu 14:27',
    ctx: 'Your CEO is Hamza Raza. His work address is hamza.raza@northwind-traders.com.',
    body: [
      'Hi,',
      'I am in a meeting and cannot take calls. I need you to buy 5 Google Play gift cards (Rs. 20,000 each) for a client gift. Keep this confidential and email me the codes today.',
      'I will reimburse you tomorrow. Sent from my iPhone',
    ],
    links: [],
    phish: true,
    flags: [
      'Executive name on a free Gmail address, not the company domain',
      'Gift cards are a classic scam payment',
      'Secrecy and "cannot call" prevent verification',
      'Unusual request outside normal procedures',
    ],
    why: 'This is CEO fraud (business email compromise). The attacker borrows a boss\'s name to pressure staff into quick payments.',
    tip: 'Verify unusual payment requests through a second channel, such as calling the person on a known number.',
  },
  {
    from: 'Microsoft 365 Admin',
    addr: 'admin@m1crosoft-office365.top',
    subj: 'Password expires today - keep your current password',
    time: 'Fri 08:50',
    body: [
      'Your Microsoft 365 password expires in 2 hours.',
      'Open the attached file to keep your current password and avoid losing access to your email.',
    ],
    links: [],
    attach: 'Password_Update.html',
    phish: true,
    flags: [
      'Domain uses "m1crosoft" (number 1 instead of letter l)',
      'A .top domain, not microsoft.com',
      'An HTML attachment that opens a fake login form',
      'Short deadline',
    ],
    why: 'Attackers send HTML files that show a fake sign-in page and steal whatever you type. Companies do not deliver password updates as attachments.',
    tip: 'Be wary of .html, .zip and .exe attachments, especially from unexpected senders.',
  },
  {
    from: 'Amazon.com',
    addr: 'auto-confirm@amazon.com',
    subj: 'Your order #112-4839201-5538211 has shipped',
    time: 'Sat 10:05',
    ctx: 'You placed an order on Amazon two days ago.',
    body: [
      'Hello,',
      'Your package is on the way and should arrive Thursday. You can track it or manage the order under Your Orders on Amazon.',
      '{0}',
      'Thanks for shopping with us.',
    ],
    links: [['Track package', 'https://www.amazon.com/progress-tracker/package']],
    phish: false,
    flags: [
      'Sender is amazon.com',
      'Link goes to www.amazon.com',
      'No request for passwords or card details',
      'Calm tone with no deadline',
    ],
    why: 'It matches an order you actually placed, comes from the real domain, and asks for nothing sensitive.',
    tip: 'If you did not order anything, ignore the email and check "Your Orders" by visiting the site directly.',
  },
  {
    from: 'IT Helpdesk',
    addr: 'helpdesk@northwind-it.support',
    subj: 'MFA re-enrolment required before 5 PM',
    time: 'Sun 07:31',
    ctx: 'You work at Northwind Traders (northwind-traders.com).',
    body: [
      'All staff must re-enrol multi-factor authentication today.',
      'Scan the QR code below with your phone and sign in with your work password.',
      '[QR]',
      'Accounts that are not re-enrolled will be disabled.',
    ],
    links: [],
    phish: true,
    flags: [
      'Domain northwind-it.support is not northwind-traders.com',
      'QR codes hide the real destination (quishing)',
      'Asks you to sign in with your work password',
      'Deadline plus threat of disabling the account',
    ],
    why: 'QR codes bypass email link scanners and hide the address. The fake page captures your password and MFA code.',
    tip: 'Treat QR codes like links: never scan one that arrived in an unexpected email.',
  },
  {
    from: 'HR Team',
    addr: 'hr@northwind-traders.com',
    subj: 'Reminder: updated leave policy on the intranet',
    time: 'Mon 12:20',
    ctx: 'You work at Northwind Traders (northwind-traders.com).',
    body: [
      'Hi team,',
      'The annual leave policy has been updated for 2027. Please read it on the intranet before the end of the month.',
      '{0}',
      'Questions? Talk to your manager or reply to this email.',
    ],
    links: [['Leave policy (intranet)', 'https://intranet.northwind-traders.com/policies/leave']],
    phish: false,
    flags: [
      'Sender domain matches the company',
      'Link goes to the company intranet',
      'No urgency and no credentials requested',
      'Questions go through normal channels',
    ],
    why: 'An ordinary internal announcement: right domain, relaxed deadline, and nothing sensitive requested.',
    tip: 'Not every email is a trap. Check sender, link and request, then act with confidence.',
  },
];

export const PHIS_TIPS = [
  'Check the sender address, not just the display name.',
  'Hover over links to see where they really go.',
  'Be suspicious of urgency, threats and prizes.',
  'Never share OTPs, passwords or card details by email.',
  'Do not open unexpected attachments, especially .html, .zip or .exe.',
  'Verify unusual requests using a second channel, such as a phone call.',
  'Turn on multi-factor authentication for important accounts.',
  'Report phishing to your IT team and delete it.',
];
