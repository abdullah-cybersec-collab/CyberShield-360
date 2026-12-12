import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Github,
  Inbox,
  Mail,
  MapPin,
  MessageSquare,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import {
  deleteContactMessageAdmin,
  fetchContactMessagesAdmin,
  submitContactMessage,
} from '../../lib/vaultService';
import { EASE_OUT_EXPO, SpotlightCard } from '../MotionPrimitives';
import type { ContactMessageItem, Language } from '../../types';

interface ContactViewProps {
  defaultName?: string;
  defaultEmail?: string;
  senderUid?: string;
  isVerifiedAdmin?: boolean;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
  onContextUpdate?: (summary: string) => void;
  language?: Language;
}

const DEVELOPER_INFO = {
  name: 'Abdullah Ansar',
  email: 'abdullahansar483@gmail.com',
  location: 'Islamabad',
  githubLabel: 'github.com/abdullah-cybersec-collab',
  githubUrl: 'https://github.com/abdullah-cybersec-collab',
};

export function ContactView({
  defaultName = '',
  defaultEmail = '',
  senderUid = 'guest',
  isVerifiedAdmin = false,
  onNotify,
  onContextUpdate,
  language = 'en',
}: ContactViewProps) {
  const isUr = language === 'ur';

  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [sentReceipt, setSentReceipt] = useState<{
    id: string;
    senderName: string;
    senderEmail: string;
    message: string;
  } | null>(null);

  // Admin inbox state (only queried when signed in as verified developer email)
  const [inboxLoading, setInboxLoading] = useState(false);
  const [inboxMessages, setInboxMessages] = useState<ContactMessageItem[]>([]);

  useEffect(() => {
    if (defaultName && !name) setName(defaultName);
  }, [defaultName, name]);

  useEffect(() => {
    if (defaultEmail && !email) setEmail(defaultEmail);
  }, [defaultEmail, email]);

  useEffect(() => {
    if (!onContextUpdate) return;
    onContextUpdate(
      `Viewing Contact Information for developer ${DEVELOPER_INFO.name} (${DEVELOPER_INFO.email}, ${DEVELOPER_INFO.location}).`
    );
  }, [onContextUpdate]);

  const loadInbox = useCallback(async () => {
    if (!isVerifiedAdmin) return;
    setInboxLoading(true);
    try {
      const items = await fetchContactMessagesAdmin();
      setInboxMessages(items);
    } catch {
      onNotify(
        isUr ? 'موصول شدہ پیغامات لوڈ نہیں ہو سکے۔' : 'Could not load contact inbox messages.',
        'error'
      );
    } finally {
      setInboxLoading(false);
    }
  }, [isVerifiedAdmin, isUr, onNotify]);

  useEffect(() => {
    if (isVerifiedAdmin) {
      void loadInbox();
    } else {
      setInboxMessages([]);
    }
  }, [isVerifiedAdmin, loadInbox]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_INFO.email);
      setCopiedEmail(true);
      onNotify(isUr ? 'ای میل کاپی ہو گئی۔' : 'Email address copied to clipboard.');
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = DEVELOPER_INFO.email;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(helper);
        if (!copied) throw new Error('execCommand copy failed');
        setCopiedEmail(true);
        onNotify(isUr ? 'ای میل کاپی ہو گئی۔' : 'Email address copied to clipboard.');
        window.setTimeout(() => setCopiedEmail(false), 1800);
      } catch {
        onNotify('Copy failed — please select the email address manually.', 'error');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (!cleanName) {
      onNotify(isUr ? 'براہ کرم اپنا نام درج کریں۔' : 'Please enter your name.', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      onNotify(
        isUr ? 'براہ کرم درست ای میل پتہ درج کریں۔' : 'Please enter a valid email address.',
        'error'
      );
      return;
    }
    if (!cleanMessage) {
      onNotify(
        isUr ? 'براہ کرم بھیجنے کے لیے پیغام لکھیں۔' : 'Please write your message before sending.',
        'error'
      );
      return;
    }

    setSending(true);
    try {
      const docId = await submitContactMessage({
        senderName: cleanName,
        senderEmail: cleanEmail,
        message: cleanMessage,
        senderUid,
      });
      setSentReceipt({
        id: docId,
        senderName: cleanName,
        senderEmail: cleanEmail,
        message: cleanMessage,
      });
      setMessage('');
      onNotify(
        isUr
          ? 'آپ کا پیغام محفوظ طریقے سے بھیج دیا گیا ہے!'
          : 'Your message has been sent to Abdullah Ansar.'
      );
      if (isVerifiedAdmin) {
        void loadInbox();
      }
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : isUr
            ? 'پیغام بھیجنے میں مسئلہ پیش آیا۔ دوبارہ کوشش کریں۔'
            : 'Unable to send message right now. Please try again.';
      onNotify(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteInboxMessage = async (id: string) => {
    try {
      await deleteContactMessageAdmin(id);
      setInboxMessages((prev) => prev.filter((item) => item.id !== id));
      onNotify(isUr ? 'پیغام حذف کر دیا گیا۔' : 'Message deleted.');
    } catch {
      onNotify(isUr ? 'پیغام حذف نہیں ہو سکا۔' : 'Failed to delete message.', 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <SpotlightCard className="surface-panel rounded-3xl p-6 sm:p-8 space-y-7">
        {/* Header */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl accent-btn flex items-center justify-center shrink-0">
              <Send className="w-4 h-4" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
              {isUr ? 'رابطہ کریں' : 'Get In Touch'}
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {isUr
              ? 'کوئی سوال پوچھنا ہو یا رابطہ کرنا ہو تو بلا جھجک پیغام بھیجیں۔'
              : 'Have a question or want to connect? Feel free to contact me.'}
          </p>
        </div>

        {/* Contact Details List */}
        <div className="divide-y divide-slate-200 dark:divide-slate-800/80 border-y border-slate-200 dark:border-slate-800/80">
          {/* Developer Name */}
          <div className="py-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700 flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {isUr ? 'ڈویلپر کا نام' : 'Developer Name'}
              </div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-0.5 truncate">
                {DEVELOPER_INFO.name}
              </div>
            </div>
          </div>

          {/* Email Address */}
          <div className="py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {isUr ? 'ای میل پتہ' : 'Email Address'}
                </div>
                <a
                  href={`mailto:${DEVELOPER_INFO.email}`}
                  className="text-sm font-medium accent-text hover:underline mt-0.5 block truncate"
                >
                  {DEVELOPER_INFO.email}
                </a>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label={isUr ? 'ای میل کاپی کریں' : 'Copy email address'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors shrink-0 whitespace-nowrap"
            >
              {copiedEmail ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{isUr ? 'کاپی ہو گیا' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{isUr ? 'کاپی' : 'Copy'}</span>
                </>
              )}
            </button>
          </div>

          {/* Location */}
          <div className="py-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {isUr ? 'مقام' : 'Location'}
              </div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                {isUr ? 'اسلام آباد' : DEVELOPER_INFO.location}
              </div>
            </div>
          </div>

          {/* GitHub */}
          <div className="py-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700 flex items-center justify-center shrink-0">
              <Github className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white">GitHub</div>
              <a
                href={DEVELOPER_INFO.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline mt-0.5 break-all"
              >
                <span>{DEVELOPER_INFO.githubLabel}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </div>
        </div>

        {/* Send Me a Message Form */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </span>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {isUr ? 'مجھے پیغام بھیجیں' : 'Send Me a Message'}
            </h2>
          </div>

          {sentReceipt ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {isUr
                      ? 'شکریہ! آپ کا پیغام موصول ہو گیا ہے۔'
                      : `Thank you, ${sentReceipt.senderName}! Your message has been received.`}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isUr
                      ? `آپ کا پیغام کلاؤڈ ڈیٹا بیس میں محفوظ کر لیا گیا ہے۔ ضرورت پڑنے پر آپ کو ${sentReceipt.senderEmail} پر جواب دیا جائے گا۔`
                      : `Your message has been securely recorded. Reply will be sent to ${sentReceipt.senderEmail}.`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSentReceipt(null)}
                  className="px-4 py-2 rounded-xl accent-btn text-xs font-semibold whitespace-nowrap"
                >
                  {isUr ? 'ایک اور پیغام بھیجیں' : 'Send Another Message'}
                </button>
                <a
                  href={`mailto:${DEVELOPER_INFO.email}?subject=${encodeURIComponent(
                    `CyberShield 360 Inquiry from ${sentReceipt.senderName}`
                  )}&body=${encodeURIComponent(
                    `${sentReceipt.message}\n\nFrom: ${sentReceipt.senderName} (${sentReceipt.senderEmail})`
                  )}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{isUr ? 'ای میل ایپ میں کھولیں' : 'Also Open in Email App'}</span>
                </a>
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label
                  htmlFor="contact-name"
                  className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{isUr ? 'نام' : 'Name'}</span>
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isUr ? 'اپنا نام درج کریں' : 'Enter your name'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{isUr ? 'ای میل' : 'Email'}</span>
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isUr ? 'اپنا ای میل درج کریں' : 'Enter your email'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                  <span>{isUr ? 'پیغام' : 'Message'}</span>
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  maxLength={3000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={isUr ? 'اپنا پیغام لکھیں...' : 'Write your message...'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 resize-y min-h-[104px]"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl accent-btn text-sm font-bold disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>
                  {sending
                    ? isUr
                      ? 'بھیجا جا رہا ہے...'
                      : 'Sending...'
                    : isUr
                      ? 'پیغام بھیجیں'
                      : 'Send Message'}
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Footer Attribution */}
        <div className="pt-2 flex items-center gap-4">
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <p className="text-xs italic text-slate-500 dark:text-slate-400 text-center">
            {isUr
              ? 'ڈیزائن اور تیاری: عبداللہ انصار'
              : `Designed & Developed by ${DEVELOPER_INFO.name}`}
          </p>
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>
      </SpotlightCard>

      {/* Admin-only Received Messages Inbox (visible strictly to verified abdullahansar483@gmail.com) */}
      {isVerifiedAdmin && (
        <div className="surface-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Inbox className="w-4 h-4 accent-sec-text" />
              <span>{isUr ? 'موصول شدہ پیغامات' : 'Developer Inbox Messages'}</span>
            </h2>
            <button
              type="button"
              onClick={() => void loadInbox()}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {isUr ? 'تازہ کریں' : 'Refresh'}
            </button>
          </div>

          {inboxLoading ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {isUr ? 'پیغامات لوڈ ہو رہے ہیں...' : 'Loading messages...'}
            </div>
          ) : inboxMessages.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {isUr ? 'ابھی تک کوئی پیغام موصول نہیں ہوا۔' : 'No messages received yet.'}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {inboxMessages.map((item) => (
                <li key={item.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {item.senderName}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <a
                        href={`mailto:${item.senderEmail}`}
                        className="font-mono accent-text hover:underline"
                      >
                        {item.senderEmail}
                      </a>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {new Date(item.createdAtMs).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {item.message}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteInboxMessage(item.id)}
                    aria-label="Delete message"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
