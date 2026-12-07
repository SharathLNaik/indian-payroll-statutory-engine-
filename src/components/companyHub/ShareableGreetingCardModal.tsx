import React, { useState, useRef } from 'react';
import {
  X,
  Download,
  Share2,
  Sparkles,
  Award,
  Building,
  Check,
  ShieldAlert,
  Send,
} from 'lucide-react';
import { CelebrationCard } from '../../types/companyHub';
import { getHubSettings } from '../../utils/companyHubStorage';

interface ShareableGreetingCardModalProps {
  card: CelebrationCard;
  senderName: string;
  senderDepartment: string;
  initialMessage?: string;
  isOpen: boolean;
  onClose: () => void;
  onPostToFeed?: (msg: string) => void;
}

type CardTheme = 'indigo' | 'emerald' | 'sunset' | 'royal' | 'gold';

export const ShareableGreetingCardModal: React.FC<ShareableGreetingCardModalProps> = ({
  card,
  senderName,
  senderDepartment,
  initialMessage = '',
  isOpen,
  onClose,
  onPostToFeed,
}) => {
  const [selectedTheme, setSelectedTheme] = useState<CardTheme>('indigo');
  const [customMessage, setCustomMessage] = useState(
    initialMessage ||
      (card.type === 'BIRTHDAY'
        ? 'Happy Birthday! Wishing you joy, continuous learning, and great success ahead!'
        : card.type === 'ANNIVERSARY'
        ? `Congratulations on completing ${card.milestoneYears || 5} years! Thank you for your inspiring contributions!`
        : 'Welcome to the NexGen Technologies family! Delighted to have you with us!')
  );
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [isPosted, setIsPosted] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const hubSettings = getHubSettings();

  if (!isOpen) return null;

  const themeClasses: Record<CardTheme, { bg: string; text: string; accent: string; badge: string }> = {
    indigo: {
      bg: 'bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-950',
      text: 'text-white',
      accent: 'border-indigo-400/40',
      badge: 'bg-indigo-500/30 text-indigo-200 border-indigo-400/50',
    },
    emerald: {
      bg: 'bg-gradient-to-br from-emerald-900 via-teal-800 to-slate-950',
      text: 'text-white',
      accent: 'border-emerald-400/40',
      badge: 'bg-emerald-500/30 text-emerald-200 border-emerald-400/50',
    },
    sunset: {
      bg: 'bg-gradient-to-br from-amber-900 via-rose-900 to-purple-950',
      text: 'text-white',
      accent: 'border-rose-400/40',
      badge: 'bg-rose-500/30 text-rose-200 border-rose-400/50',
    },
    royal: {
      bg: 'bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950',
      text: 'text-white',
      accent: 'border-blue-400/40',
      badge: 'bg-blue-500/30 text-blue-200 border-blue-400/50',
    },
    gold: {
      bg: 'bg-gradient-to-br from-amber-950 via-yellow-900 to-stone-900',
      text: 'text-amber-50',
      accent: 'border-amber-400/40',
      badge: 'bg-amber-500/30 text-amber-200 border-amber-400/50',
    },
  };

  const currentStyle = themeClasses[selectedTheme];

  const handleDownload = () => {
    // Generate an instant SVG representation download
    const svgContent = `
      <svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
        <rect width="600" height="400" rx="20" fill="#1e1b4b" />
        <text x="300" y="60" text-anchor="middle" fill="#a5b4fc" font-family="sans-serif" font-size="16" font-weight="bold">NEXGEN TECHNOLOGIES INDIA</text>
        <text x="300" y="110" text-anchor="middle" fill="#fbbf24" font-family="sans-serif" font-size="24" font-weight="bold">${card.occasionTitle}</text>
        <circle cx="300" cy="180" r="45" fill="#4338ca" stroke="#818cf8" stroke-width="3" />
        <text x="300" y="255" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="bold">${card.employeeName}</text>
        <text x="300" y="280" text-anchor="middle" fill="#cbd5e1" font-family="sans-serif" font-size="14">${card.designation} • ${card.department}</text>
        <text x="300" y="325" text-anchor="middle" fill="#f8fafc" font-family="sans-serif" font-size="13" font-style="italic">"${customMessage.replace(/"/g, '')}"</text>
        <text x="300" y="365" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="12">Wished by ${senderName} (${senderDepartment})</text>
      </svg>
    `;

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GreetingCard_${card.employeeName.replace(/\s+/g, '_')}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setIsDownloaded(true);
    setTimeout(() => setIsDownloaded(false), 2500);
  };

  const handlePostToFeed = () => {
    if (onPostToFeed) {
      onPostToFeed(`[Graphic Card Shared] ${customMessage}`);
    }
    setIsPosted(true);
    setTimeout(() => {
      setIsPosted(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden text-slate-800 flex flex-col max-h-[92vh]">
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Shareable Celebration Greeting Card
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body with Card Canvas Preview */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Theme Palette Bar */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Choose Card Theme:</span>
            <div className="flex space-x-2">
              {(['indigo', 'emerald', 'sunset', 'royal', 'gold'] as CardTheme[]).map((theme) => (
                <button
                  key={theme}
                  type="button"
                  onClick={() => setSelectedTheme(theme)}
                  className={`w-7 h-7 rounded-full transition cursor-pointer border-2 ${
                    selectedTheme === theme ? 'border-indigo-600 scale-110 shadow-sm' : 'border-white'
                  } ${
                    theme === 'indigo'
                      ? 'bg-indigo-700'
                      : theme === 'emerald'
                      ? 'bg-emerald-600'
                      : theme === 'sunset'
                      ? 'bg-rose-600'
                      : theme === 'royal'
                      ? 'bg-slate-900'
                      : 'bg-amber-600'
                  }`}
                  title={theme}
                />
              ))}
            </div>
          </div>

          {/* Graphical Card Preview Area */}
          <div
            ref={cardRef}
            className={`${currentStyle.bg} ${currentStyle.text} rounded-2xl p-6 shadow-xl border ${currentStyle.accent} relative overflow-hidden transition-all duration-300`}
          >
            {/* Background Decorative Circles */}
            <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/5 blur-xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-white/5 blur-xl pointer-events-none" />

            {/* Corporate Header */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10 text-xs">
              <div className="flex items-center space-x-1.5 opacity-90">
                <Building className="w-3.5 h-3.5" />
                <span className="font-bold tracking-wider uppercase text-[10px]">
                  NexGen Technologies India
                </span>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${currentStyle.badge}`}>
                {card.badgeLabel || 'Special Milestone'}
              </span>
            </div>

            {/* Center Recipient Section */}
            <div className="text-center py-6">
              {/* Recipient Avatar */}
              <div className="relative inline-block mb-3">
                <img
                  src={card.employeeAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${card.employeeCode}`}
                  alt={card.employeeName}
                  className="w-20 h-20 rounded-full mx-auto object-cover border-4 border-white/20 shadow-md bg-white/10"
                />
                <div className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-xs font-bold shadow-xs">
                  {card.type === 'BIRTHDAY' ? '🎂' : card.type === 'ANNIVERSARY' ? '🏆' : '🌟'}
                </div>
              </div>

              <div className="text-amber-300 text-xs font-bold tracking-widest uppercase mb-1">
                {card.occasionTitle}
              </div>
              <h2 className="text-xl font-extrabold tracking-tight text-white mb-0.5">
                {card.employeeName}
              </h2>
              <p className="text-xs text-slate-300">
                {card.designation} • {card.department}
              </p>

              {/* Sender Custom Message Quote */}
              <div className="mt-4 px-4 py-3 rounded-xl bg-white/10 backdrop-blur-xs border border-white/10 text-xs italic text-slate-100 leading-relaxed max-w-md mx-auto">
                &ldquo;{customMessage}&rdquo;
              </div>

              {/* Card Footer Signature */}
              <div className="mt-4 text-[11px] text-slate-400">
                Warmly presented by <span className="text-white font-medium">{senderName}</span> ({senderDepartment})
              </div>
            </div>
          </div>

          {/* Edit Message Inline */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Customize Card Inscription:
            </label>
            <input
              type="text"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Add your warm wishes..."
            />
          </div>

          {/* External Share Policy Notice */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-start space-x-2.5 text-xs">
            <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-700">
                Data Privacy &amp; Sharing Guard (DPDP Act)
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {hubSettings.allowExternalSharing
                  ? 'External sharing is currently enabled by HR for WhatsApp / LinkedIn.'
                  : 'External sharing to third-party social networks (LinkedIn, WhatsApp) is turned off by default to protect employee privacy under the DPDP Act. Internal sharing and image downloads are active.'}
              </p>
            </div>
          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition cursor-pointer"
          >
            Close
          </button>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleDownload}
              className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg shadow-xs transition cursor-pointer flex items-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>{isDownloaded ? 'Downloaded ✓' : 'Download Graphic (SVG)'}</span>
            </button>

            {onPostToFeed && (
              <button
                type="button"
                onClick={handlePostToFeed}
                className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition cursor-pointer flex items-center space-x-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isPosted ? 'Posted to Feed ✓' : 'Post Card to Feed'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
