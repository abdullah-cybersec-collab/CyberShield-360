import type { Language, WorkspaceView } from '../types';

export interface UiStrings {
  brand: string;
  nav: {
    platform: string;
    encryption: string;
    modules: string;
    faq: string;
    signIn: string;
    signingIn: string;
  };
  controls: {
    darkMode: string;
    lightMode: string;
    switchToUrdu: string;
    switchToEnglish: string;
    readPage: string;
    stopReading: string;
    searchTools: string;
    signOut: string;
    workspace: string;
  };
  landing: {
    eyebrow: string;
    heroTitleBefore: string;
    heroTitleAccent: string;
    heroSubtitle: string;
    launchWorkspace: string;
    connectingGoogle: string;
    reviewSecurityModel: string;
    previewPalette: string;
    stat1Val: string;
    stat1Sub: string;
    stat2Val: string;
    stat2Sub: string;
    stat3Val: string;
    stat3Sub: string;
    tabGlobe: string;
    tabCipher: string;
    globeTitle: string;
    globeDesc: string;
    cipherTitle: string;
    randomize: string;
    cipherPreviewLabel: string;
    continueWithGoogle: string;
    archEyebrow: string;
    archTitle: string;
    archDesc: string;
    modulesEyebrow: string;
    modulesTitle: string;
    modulesDesc: string;
    openModule: string;
    faqEyebrow: string;
    faqTitle: string;
    footerTagline: string;
  };
  sidebar: {
    subtitle: string;
    coreModules: string;
    systemLogs: string;
    vaultBadgeTitle: string;
    vaultBadgeDesc: string;
  };
  views: Record<WorkspaceView, string>;
  dashboard: {
    eyebrow: string;
    titleBefore: string;
    titleAccent: string;
    subtitle: string;
    openVaultBtn: string;
    runBreachBtn: string;
    kpiVault: string;
    kpiVaultSub: string;
    kpiBreach: string;
    kpiBreachSub: string;
    kpiMalware: string;
    kpiMalwareSub: string;
    kpiFlags: string;
    kpiFlagsSub: string;
    quickLaunchTitle: string;
    recentActivityTitle: string;
    viewAllActivity: string;
    emptyActivity: string;
  };
  assistant: {
    name: string;
    tagline: string;
    placeholder: string;
    send: string;
    listening: string;
    micStart: string;
    micStop: string;
    micUnsupported: string;
    autoRead: string;
    speakAnswer: string;
    stopSpeaking: string;
    explainPageResult: string;
    clearChat: string;
    welcome: string;
    contextPrefix: string;
    quickActionsLabel: string;
    quickScanUrl: string;
    quickStartQuiz: string;
    quickOpenVault: string;
    quickReportIncident: string;
    sampleQuestions: string[];
  };
}

export const UI_TEXT: Record<Language, UiStrings> = {
  en: {
    brand: 'CyberShield 360',
    nav: {
      platform: 'Platform',
      encryption: 'Encryption',
      modules: 'Modules',
      faq: 'FAQ',
      signIn: 'Sign In',
      signingIn: 'Signing in...',
    },
    controls: {
      darkMode: 'Dark',
      lightMode: 'Light',
      switchToUrdu: 'اردو',
      switchToEnglish: 'EN',
      readPage: 'Read Page',
      stopReading: 'Stop Reading',
      searchTools: 'Search tools',
      signOut: 'Sign Out',
      workspace: 'Workspace',
    },
    landing: {
      eyebrow: 'AES-256-GCM Encrypted Vault · On-Device Threat Inspection',
      heroTitleBefore: 'Your digital perimeter,',
      heroTitleAccent: 'encrypted by design.',
      heroSubtitle:
        'CyberShield 360 unifies an AES-256-GCM encrypted password vault, local malware inspection, phishing header analysis, URL risk scoring, and security training in one private workspace.',
      launchWorkspace: 'Launch Workspace with Google',
      connectingGoogle: 'Connecting Google Account...',
      reviewSecurityModel: 'Review Security Model',
      previewPalette: 'Preview Workspace Palette',
      stat1Val: 'AES-256',
      stat1Sub: 'GCM authenticated storage',
      stat2Val: '6 Tools',
      stat2Sub: 'Integrated threat modules',
      stat3Val: 'Zero-Leak',
      stat3Sub: 'No plaintext DB credentials',
      tabGlobe: 'Perimeter Globe',
      tabCipher: 'AES-256 Live Demo',
      globeTitle: 'Protected Workspace Access',
      globeDesc:
        'Drag the 3D globe above to inspect simulated global telemetry routes, or switch tabs to test live AES-256-GCM encryption.',
      cipherTitle: 'Try Live AES-256-GCM',
      randomize: 'Randomize',
      cipherPreviewLabel: 'Database Ciphertext Preview',
      continueWithGoogle: 'Continue with Google',
      archEyebrow: 'Database Protection Pipeline',
      archTitle: 'Zero plaintext usernames, emails, or passwords at rest',
      archDesc:
        'Sensitive fields are cryptographically sealed on the server using AES-256-GCM prior to storage, preventing exposure even under direct database inspection.',
      modulesEyebrow: 'Integrated Security Suite',
      modulesTitle: 'Six defensive modules in a single workspace',
      modulesDesc:
        'Manage encrypted credentials alongside rapid local threat analyzers for files, emails, URLs, and phishing awareness.',
      openModule: 'Open',
      faqEyebrow: 'Security Answers',
      faqTitle: 'Frequently asked questions',
      footerTagline: 'CyberShield 360 · AES-256-GCM Encrypted Security Workspace',
    },
    sidebar: {
      subtitle: 'Security Workspace',
      coreModules: 'Core Modules',
      systemLogs: 'System & Logs',
      vaultBadgeTitle: 'AES-256-GCM Vault Active',
      vaultBadgeDesc: 'Usernames, emails, and passwords are encrypted prior to database storage.',
    },
    views: {
      dashboard: 'Dashboard',
      passwords: 'Password Manager',
      breach: 'Breach Checker',
      malware: 'MalwareScan',
      mail: 'MailGuard',
      links: 'LinkLens',
      phisaware: 'PhisAware Lab',
      activity: 'Scan History',
      security: 'Security Center',
      contact: 'Contact Information',
    },
    dashboard: {
      eyebrow: 'CyberShield Threat Operations · AES-256-GCM Database Security',
      titleBefore: 'Your Digital Perimeter,',
      titleAccent: 'Guarded & Encrypted.',
      subtitle:
        'Store passwords and usernames/emails encrypted with AES-256-GCM in Cloud Firestore, inspect suspicious file signatures locally, verify data breaches, and analyze phishing lures.',
      openVaultBtn: 'Open Encrypted Vault',
      runBreachBtn: 'Run Breach Check',
      kpiVault: 'Vault Credentials',
      kpiVaultSub: 'AES-256-GCM encrypted records',
      kpiBreach: 'Breaches Checked',
      kpiBreachSub: 'Exposure intelligence queries',
      kpiMalware: 'Files Analyzed',
      kpiMalwareSub: 'Local browser inspections',
      kpiFlags: 'Threat Flags',
      kpiFlagsSub: 'High & medium risk detections',
      quickLaunchTitle: 'Security Suite Quick Launch',
      recentActivityTitle: 'Recent Activity Stream',
      viewAllActivity: 'View All Activity',
      emptyActivity:
        'No recent activity recorded yet. Save an encrypted credential or run a scan to begin.',
    },
    assistant: {
      name: 'Shield Assistant',
      tagline: 'Context-Aware Security Advisor',
      placeholder: 'Ask about phishing, links, passwords, or speak your question...',
      send: 'Send',
      listening: 'Listening... speak your question',
      micStart: 'Speak question (Voice input)',
      micStop: 'Stop listening',
      micUnsupported: 'Speech input requires Chrome or Edge.',
      autoRead: 'Voice replies',
      speakAnswer: 'Listen',
      stopSpeaking: 'Stop',
      explainPageResult: 'Explain Current Screen',
      clearChat: 'Clear',
      welcome:
        'Hi! I am Shield Assistant. Ask me things like "Is this link safe?", "Explain phishing", or "What should I do after clicking a bad link?" — or use the voice mic button.',
      contextPrefix: 'Context',
      quickActionsLabel: 'Quick Actions',
      quickScanUrl: 'Scan this URL',
      quickStartQuiz: 'Start quiz',
      quickOpenVault: 'Open Vault',
      quickReportIncident: 'Report incident',
      sampleQuestions: [
        'Explain phishing',
        'Is this link safe?',
        'What should I do after clicking a bad link?',
      ],
    },
  },
  ur: {
    brand: 'سائبر شیلڈ 360',
    nav: {
      platform: 'پلیٹ فارم',
      encryption: 'انکرپشن',
      modules: 'ماڈیولز',
      faq: 'سوالات',
      signIn: 'سائن ان',
      signingIn: 'سائن ان ہو رہا ہے...',
    },
    controls: {
      darkMode: 'ڈارک',
      lightMode: 'لائٹ',
      switchToUrdu: 'اردو',
      switchToEnglish: 'English',
      readPage: 'صفحہ سنیں',
      stopReading: 'پڑھنا بند کریں',
      searchTools: 'ٹولز تلاش کریں',
      signOut: 'سائن آؤٹ',
      workspace: 'ورک اسپیس',
    },
    landing: {
      eyebrow: 'AES-256-GCM انکرپٹڈ والٹ · ڈیوائس پر خطرات کا معائنہ',
      heroTitleBefore: 'آپ کی ڈیجیٹل حفاظت،',
      heroTitleAccent: 'پیدائشی طور پر انکرپٹڈ۔',
      heroSubtitle:
        'سائبر شیلڈ 360 ایک نجی ورک اسپیس میں AES-256-GCM انکرپٹڈ پاس ورڈ والٹ، مقامی میلویئر اسکینر، فشنگ ای میل تجزیہ، لنک رسک اسکورنگ اور تربیتی لیب کو یکجا کرتا ہے۔',
      launchWorkspace: 'گوگل کے ساتھ ورک اسپیس کھولیں',
      connectingGoogle: 'گوگل اکاؤنٹ منسلک ہو رہا ہے...',
      reviewSecurityModel: 'سیکیورٹی ماڈل دیکھیں',
      previewPalette: 'ورک اسپیس رنگ منتخب کریں',
      stat1Val: 'AES-256',
      stat1Sub: 'تصدیق شدہ انکرپٹڈ اسٹوریج',
      stat2Val: '6 ٹولز',
      stat2Sub: 'مربوط سیکیورٹی ماڈیولز',
      stat3Val: 'زیرو لیک',
      stat3Sub: 'ڈیٹا بیس میں کوئی سادہ متن نہیں',
      tabGlobe: 'عالمی گلوب',
      tabCipher: 'AES-256 لائیو ڈیمو',
      globeTitle: 'محفوظ ورک اسپیس رسائی',
      globeDesc:
        'عالمی سیکیورٹی روٹس دیکھنے کے لیے تھری ڈی گلوب کو گھمائیں یا لائیو AES-256-GCM انکرپشن ٹیسٹ کریں۔',
      cipherTitle: 'لائیو AES-256-GCM آزمائیں',
      randomize: 'نیا نمونہ',
      cipherPreviewLabel: 'ڈیٹا بیس سائفر ٹیکسٹ پیش نظارہ',
      continueWithGoogle: 'گوگل کے ساتھ جاری رکھیں',
      archEyebrow: 'ڈیٹا بیس تحفظ کا نظام',
      archTitle: 'ڈیٹا بیس میں یوزرنیم، ای میل یا پاس ورڈ کبھی سادہ متن میں محفوظ نہیں ہوتے',
      archDesc:
        'تمام حساس معلومات کو ڈیٹا بیس میں محفوظ کرنے سے پہلے سرور پر AES-256-GCM کے ذریعے سیل کر دیا جاتا ہے۔',
      modulesEyebrow: 'مربوط سیکیورٹی سوٹ',
      modulesTitle: 'ایک ہی ورک اسپیس میں چھ دفاعی ماڈیولز',
      modulesDesc:
        'انکرپٹڈ پاس ورڈز کے ساتھ ساتھ فائلوں، ای میلز، مشکوک لنکس اور فشنگ آگاہی کا فوری تجزیہ کریں۔',
      openModule: 'کھولیں',
      faqEyebrow: 'سیکیورٹی جوابات',
      faqTitle: 'اکثر پوچھے گئے سوالات',
      footerTagline: 'سائبر شیلڈ 360 · AES-256-GCM انکرپٹڈ سیکیورٹی ورک اسپیس',
    },
    sidebar: {
      subtitle: 'انکرپٹڈ ورک اسپیس',
      coreModules: 'بنیادی ماڈیولز',
      systemLogs: 'سسٹم اور لاگز',
      vaultBadgeTitle: 'AES-256-GCM والٹ فعال ہے',
      vaultBadgeDesc: 'یوزرنیم، ای میلز اور پاس ورڈز ڈیٹا بیس سے پہلے انکرپٹ ہوتے ہیں۔',
    },
    views: {
      dashboard: 'ڈیش بورڈ',
      passwords: 'پاس ورڈ مینیجر',
      breach: 'ڈیٹا بریچ چیکر',
      malware: 'میلویئر اسکین',
      mail: 'میل گارڈ',
      links: 'لنک لینز',
      phisaware: 'فش اویئر لیب',
      activity: 'اسکین ہسٹری',
      security: 'سیکیورٹی سینٹر',
      contact: 'رابطہ کی معلومات',
    },
    dashboard: {
      eyebrow: 'سائبر شیلڈ تھریٹ آپریشنز · AES-256-GCM ڈیٹا بیس سیکیورٹی',
      titleBefore: 'آپ کا ڈیجیٹل دائرہ،',
      titleAccent: 'محفوظ اور انکرپٹڈ۔',
      subtitle:
        'اپنے پاس ورڈز اور یوزرنیم/ای میلز کو AES-256-GCM کے ساتھ کلاؤڈ فائر اسٹور میں محفوظ کریں، فائلوں اور مشکوک لنکس کا تجزیہ کریں اور فشنگ سے بچاؤ سیکھیں۔',
      openVaultBtn: 'انکرپٹڈ والٹ کھولیں',
      runBreachBtn: 'بریچ چیک چلائیں',
      kpiVault: 'والٹ پاس ورڈز',
      kpiVaultSub: 'AES-256-GCM انکرپٹڈ ریکارڈز',
      kpiBreach: 'بریچ چیکس',
      kpiBreachSub: 'ڈیٹا لیک انکوائریاں',
      kpiMalware: 'اسکین شدہ فائلیں',
      kpiMalwareSub: 'براؤزر میں مقامی معائنہ',
      kpiFlags: 'خطرے کے اشارے',
      kpiFlagsSub: 'ہائی اور درمیانے خطرات',
      quickLaunchTitle: 'سیکیورٹی ٹولز فوری لانچ',
      recentActivityTitle: 'حالیہ سرگرمیاں',
      viewAllActivity: 'مکمل ہسٹری دیکھیں',
      emptyActivity:
        'ابھی کوئی سرگرمی ریکارڈ نہیں ہوئی۔ شروع کرنے کے لیے پاس ورڈ محفوظ کریں یا اسکین چلائیں۔',
    },
    assistant: {
      name: 'شیلڈ اسسٹنٹ',
      tagline: 'سیاق و سباق کے مطابق سیکیورٹی مشیر',
      placeholder: 'فشنگ، لنکس یا پاس ورڈ کے بارے میں پوچھیں یا مائیک سے بولیں...',
      send: 'بھیجیں',
      listening: 'سن رہا ہے... اپنا سوال بولیں',
      micStart: 'بول کر سوال پوچھیں',
      micStop: 'سننا بند کریں',
      micUnsupported: 'وائس ان پٹ کروم یا ایج براؤزر میں دستیاب ہے۔',
      autoRead: 'جواب پڑھ کر سنائیں',
      speakAnswer: 'سنیں',
      stopSpeaking: 'روکیں',
      explainPageResult: 'موجودہ اسکرین کی وضاحت کریں',
      clearChat: 'صاف کریں',
      welcome:
        'سلام! میں شیلڈ اسسٹنٹ ہوں۔ مجھ سے پوچھیں جیسے "Is this link safe?"، "فشنگ کیا ہے؟"، یا "غلط لنک پر کلک ہو جائے تو کیا کریں؟" — یا مائیک بٹن استعمال کریں۔',
      contextPrefix: 'موجودہ اسکرین',
      quickActionsLabel: 'فوری اقدامات',
      quickScanUrl: 'اس لنک کو اسکین کریں',
      quickStartQuiz: 'کوئز شروع کریں',
      quickOpenVault: 'والٹ کھولیں',
      quickReportIncident: 'واقعہ رپورٹ کریں',
      sampleQuestions: [
        'فشنگ کی وضاحت کریں',
        'کیا یہ لنک محفوظ ہے؟',
        'غلط لنک پر کلک کرنے کے بعد کیا کروں؟',
      ],
    },
  },
};
