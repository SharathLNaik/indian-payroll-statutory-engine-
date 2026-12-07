import React, { useState } from 'react';
import {
  X,
  Send,
  Sparkles,
  Lock,
  Globe,
  Share2,
  Smile,
  Check,
} from 'lucide-react';
import { CelebrationCard, FeedComment } from '../../types/companyHub';
import { postCardComment } from '../../utils/companyHubStorage';

interface WishCelebrationModalProps {
  card: CelebrationCard;
  currentUser: {
    employeeCode: string;
    name: string;
    avatar: string;
    department: string;
  };
  isOpen: boolean;
  onClose: () => void;
  onCommentPosted?: (comment: FeedComment) => void;
  onOpenShareCard?: (card: CelebrationCard, initialMessage: string) => void;
}

export const WishCelebrationModal: React.FC<WishCelebrationModalProps> = ({
  card,
  currentUser,
  isOpen,
  onClose,
  onCommentPosted,
  onOpenShareCard,
}) => {
  const [message, setMessage] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('🎉');
  const [isPrivate, setIsPrivate] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  // Templates tailored to occasion
  const templates: string[] =
    card.type === 'BIRTHDAY'
      ? [
          '🎂 Happy Birthday! Wishing you a fantastic year filled with joy, good health, and success!',
          '🌟 Warmest birthday wishes! Hope your day is as wonderful and bright as you are!',
          '🎉 Happy Birthday! May this year bring you exciting opportunities and accomplishments!',
        ]
      : card.type === 'ANNIVERSARY'
      ? [
          `🏆 Heartiest congratulations on your ${card.milestoneYears || ''} year milestone! Thank you for your continued dedication!`,
          '🎉 Happy Work Anniversary! Proud to have you on the team and cheering for many more years ahead!',
          '🌟 Congratulations on completing another remarkable year with us! Cheers to your contributions!',
        ]
      : [
          '🌟 Welcome to the NexGen team! We are thrilled to have you onboard and look forward to collaborating!',
          '🚀 A very warm welcome! Hope your onboarding journey is smooth and rewarding!',
          '🤝 Glad to have you join our team! Wishing you a fulfilling and successful journey here!',
        ];

  const quickEmojis = ['🎉', '🎂', '🏆', '🌟', '👏', '💐', '🚀', '❤️'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    const newComment = postCardComment(card.id, {
      cardId: card.id,
      senderCode: currentUser.employeeCode,
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
      senderDepartment: currentUser.department,
      message: message.trim(),
      emoji: selectedEmoji,
      isPrivate,
    });

    if (newComment && onCommentPosted) {
      onCommentPosted(newComment);
    }

    setIsSubmitted(true);
    setTimeout(() => {
      setIsSubmitted(false);
      onClose();
    }, 1200);
  };

  const handleSelectTemplate = (tmpl: string) => {
    setMessage(tmpl);
  };

  const handleLaunchCardShare = () => {
    if (onOpenShareCard) {
      onOpenShareCard(card, message || templates[0]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden text-slate-800">
        {/* Header with celebration banner */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-xl border border-white/30">
              {card.type === 'BIRTHDAY' ? '🎂' : card.type === 'ANNIVERSARY' ? '🏆' : '🌟'}
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                {card.type === 'NEW_JOINEE' ? 'Welcome Colleague' : 'Send Greeting & Wishes'}
              </h2>
              <p className="text-xs text-indigo-100">
                To <span className="font-semibold">{card.employeeName}</span> • {card.department}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/20 text-white/80 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="p-8 text-center">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <Check className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Wish Sent Successfully!</h3>
            <p className="text-xs text-slate-500 mt-1">
              {isPrivate
                ? 'Your private message was securely delivered to the recipient.'
                : 'Your greeting was posted on the company celebration card thread.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Quick 1-Click Templates */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5 flex items-center">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 mr-1" />
                <span>Quick Templates (Click to fill in &lt; 3 clicks):</span>
              </label>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {templates.map((tmpl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectTemplate(tmpl)}
                    className={`w-full text-left text-xs p-2 rounded-lg border transition cursor-pointer ${
                      message === tmpl
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-medium'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    {tmpl}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Message Field */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Personalized Note:
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a personal wish or modify template above..."
                rows={3}
                className="w-full text-xs p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
              />
            </div>

            {/* Emoji Selector */}
            <div>
              <span className="text-xs font-medium text-slate-600 block mb-1">
                Add an Emoji / Reaction:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {quickEmojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setSelectedEmoji(emoji)}
                    className={`w-8 h-8 rounded-lg text-base flex items-center justify-center border transition cursor-pointer ${
                      selectedEmoji === emoji
                        ? 'bg-indigo-100 border-indigo-400 scale-110'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Delivery Option: Public vs Private with Visual Cards */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <span className="text-xs font-bold text-slate-700 block">
                Visibility &amp; Delivery Mode:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsPrivate(false)}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                    !isPrivate
                      ? 'bg-indigo-50/80 border-indigo-400 ring-1 ring-indigo-400'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center space-x-1.5">
                    <Globe className={`w-3.5 h-3.5 ${!isPrivate ? 'text-indigo-600' : 'text-slate-500'}`} />
                    <span className={`text-xs font-bold ${!isPrivate ? 'text-indigo-900' : 'text-slate-700'}`}>
                      Post Publicly
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1">
                    Visible to everyone on company feed
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsPrivate(true)}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                    isPrivate
                      ? 'bg-amber-50/80 border-amber-400 ring-1 ring-amber-400'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center space-x-1.5">
                    <Lock className={`w-3.5 h-3.5 ${isPrivate ? 'text-amber-600' : 'text-slate-500'}`} />
                    <span className={`text-xs font-bold ${isPrivate ? 'text-amber-900' : 'text-slate-700'}`}>
                      Send Privately
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1">
                    Direct &amp; confidential to recipient
                  </span>
                </button>
              </div>

              {/* Share Card Trigger */}
              {onOpenShareCard && (
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleLaunchCardShare}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center space-x-1 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Open Shareable Graphic Card Designer →</span>
                  </button>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end space-x-2 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!message.trim()}
                className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg shadow-sm transition cursor-pointer flex items-center space-x-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Deliver Greeting</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
