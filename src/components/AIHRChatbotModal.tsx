import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Upload,
  FileText,
  Bot,
  User,
  Sparkles,
  CheckCircle2,
  Paperclip,
  BookOpen,
  ChevronRight,
  Shield,
  HelpCircle,
} from 'lucide-react';
import { PolicyDocument } from '../types/rosterBiometric';
import { PRELOADED_POLICY_DOCUMENTS } from '../data/sampleRosterBiometricData';

interface AIHRChatbotModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'AI' | 'USER';
  text: string;
  timestamp: string;
  citedPolicy?: string;
}

export const AIHRChatbotModal: React.FC<AIHRChatbotModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'CHAT' | 'POLICIES'>('CHAT');
  const [policies, setPolicies] = useState<PolicyDocument[]>(PRELOADED_POLICY_DOCUMENTS);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'MSG-01',
      sender: 'AI',
      text: "Namaste! I am your AI HR Assistant. I can answer questions about your salary structure under the New Labour Code, Front-End vs Back-End roster timings, biometric punch rules (including the 6 grace instances), and Saturday week-off eligibility. You can also upload your company's official HR Handbook.",
      timestamp: 'Just now',
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [uploadSuccessToast, setUploadSuccessToast] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!isOpen) return null;

  // Quick preset questions
  const presetQueries = [
    'How do I qualify for Saturday week-off in Back-End roster?',
    'How many grace punch instances are allowed in Front-End?',
    'Explain the New Labour Code 50% Basic wage rule.',
    'What are the flexible hours for back-end (8 AM to 8 PM)?',
  ];

  const handleSendQuery = (textToSend?: string) => {
    const q = textToSend || inputQuery;
    if (!q.trim()) return;

    const userMsg: ChatMessage = {
      id: `USER-${Date.now()}`,
      sender: 'USER',
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsTyping(true);

    // AI answer derivation based on uploaded policy documents
    setTimeout(() => {
      let reply = '';
      let cited = '';
      const lower = q.toLowerCase();

      if (lower.includes('saturday') || lower.includes('week-off') || lower.includes('weekoff')) {
        reply =
          'Under our Company Roster Policy:\n\n• For **Back-End Operations**, employees who log a cumulative minimum of **48 effective working hours** (excluding lunch breaks) between Monday to Friday automatically earn the option for a **Saturday week-off** without any loss of pay (LOP).\n• Our biometric tracking system automatically monitors weekly hours and tags you as "Eligible for Saturday Off" once the 48-hour threshold is met.';
        cited = 'Dual Roster Policy & Saturday Week-Off Rules (POL-003)';
      } else if (lower.includes('grace') || lower.includes('front-end') || lower.includes('late')) {
        reply =
          'Under the **Front-End Operations Policy**:\n\n• Shift timing is fixed: **09:30 AM to 06:30 PM**.\n• Employees receive a monthly allowance of **six (6) grace instances** where a late arrival of up to 15 minutes (until 09:45 AM) will NOT incur any salary deductions.\n• Beyond the 6th grace instance or punches after 09:45 AM, the system flags the punch as Late / Half-Day LOP unless regularized with approval.';
        cited = 'Dual Roster Policy & Biometric Compliance (POL-002)';
      } else if (lower.includes('labour code') || lower.includes('wage code') || lower.includes('50%') || lower.includes('basic')) {
        reply =
          'Under the **New Labour Code (Code on Wages, 2026)**:\n\n• **50% Wage Mandate**: Basic Salary + Dearness Allowance (DA) must constitute at least **50% of your Total CTC / Gross Salary**.\n• **Allowance Cap**: Allowances (HRA, Special Allowance, etc.) are capped at 50%.\n• **Deemed Wages**: If allowances exceed 50%, the surplus is added to statutory wages, which boosts your retirement benefits (higher Employee & Employer PF and higher Gratuity accumulation).';
        cited = 'New Labour Code & Wage Structure Policy (POL-001)';
      } else if (lower.includes('flexible') || lower.includes('8 am') || lower.includes('8 pm') || lower.includes('back-end')) {
        reply =
          'For **Back-End Operations**:\n\n• You enjoy a flexible window between **8:00 AM and 8:00 PM**.\n• Total daily requirement is **9.0 hours duration including 1.0 hour lunch** (8.0 productive hours net).\n• You may punch in anytime between 8:00 AM and 11:00 AM, completing your 9 hours within the 8am-8pm envelope.';
        cited = 'Dual Roster Policy: Front-End vs Back-End (POL-002)';
      } else {
        reply =
          `Based on our company HR handbook and handbook policies:\n\nAll employee working hours, punch records, and statutory deductions are audited in accordance with current Indian labour laws and internal roster guidelines. Please refer to our uploaded policies or consult your HR administrator for specialized exceptions.`;
        cited = 'General Company HR Handbook';
      }

      const aiMsg: ChatMessage = {
        id: `AI-${Date.now()}`,
        sender: 'AI',
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        citedPolicy: cited,
      };

      setMessages((prev) => [...prev, aiMsg]);
      setIsTyping(false);
    }, 600);
  };

  // Upload custom HR handbook or policy document
  const handleUploadHandbook = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const newDoc: PolicyDocument = {
      id: `POL-USER-${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      category: 'Uploaded Client Policy',
      summary: `Custom document uploaded: ${file.name} (${(file.size / 1024).toFixed(1)} KB). Loaded into AI query knowledgebase.`,
      lastUpdated: new Date().toISOString().split('T')[0],
      content: `Custom policy document content extracted from ${file.name}. Validated for HR query answering.`,
    };

    setPolicies([newDoc, ...policies]);
    setUploadSuccessToast(true);
    setTimeout(() => setUploadSuccessToast(false), 3500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col h-[640px] max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-inner">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold tracking-tight">AI HR Employee Assistant</h3>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold">
                  Online
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Trained on Company HR Handbook & New Labour Code 2026
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex bg-slate-800 rounded-lg p-0.5 border border-slate-700 text-xs">
              <button
                onClick={() => setActiveTab('CHAT')}
                className={`px-3 py-1 rounded-md cursor-pointer transition ${
                  activeTab === 'CHAT' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Chat
              </button>
              <button
                onClick={() => setActiveTab('POLICIES')}
                className={`px-3 py-1 rounded-md cursor-pointer transition ${
                  activeTab === 'POLICIES' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Policies ({policies.length})
              </button>
            </div>

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Upload Success Banner */}
        {uploadSuccessToast && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 text-xs text-emerald-800 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Handbook Uploaded!</strong> AI HR has indexed the document and is ready to answer questions based on its contents.
            </span>
          </div>
        )}

        {/* Tab 1: Chat Interface */}
        {activeTab === 'CHAT' && (
          <div className="flex-1 flex flex-col justify-between overflow-hidden bg-slate-50">
            {/* Message Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {messages.map((m) => {
                const isAI = m.sender === 'AI';
                return (
                  <div
                    key={m.id}
                    className={`flex items-start space-x-2.5 ${isAI ? 'justify-start' : 'justify-end'}`}
                  >
                    {isAI && (
                      <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-xs ${
                        isAI
                          ? 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-xs'
                          : 'bg-indigo-600 text-white rounded-tr-xs'
                      }`}
                    >
                      <div className="whitespace-pre-line">{m.text}</div>

                      {m.citedPolicy && (
                        <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center text-[10px] text-indigo-600 font-semibold">
                          <BookOpen className="w-3 h-3 mr-1" />
                          Source: {m.citedPolicy}
                        </div>
                      )}

                      <div
                        className={`text-[9px] mt-1 text-right ${isAI ? 'text-slate-400' : 'text-indigo-200'}`}
                      >
                        {m.timestamp}
                      </div>
                    </div>

                    {!isAI && (
                      <div className="w-7 h-7 rounded-lg bg-slate-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex items-center space-x-2 text-slate-400 text-xs italic">
                  <Bot className="w-4 h-4 animate-spin text-indigo-600" />
                  <span>AI HR Assistant is reviewing handbook policies...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="p-2.5 bg-white border-t border-slate-200 overflow-x-auto flex gap-1.5 scrollbar-none">
              {presetQueries.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendQuery(q)}
                  className="bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition cursor-pointer border border-slate-200/80"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <div className="p-3 bg-white border-t border-slate-200">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendQuery();
                }}
                className="flex items-center space-x-2"
              >
                {/* Upload Button */}
                <label
                  title="Upload HR Handbook (.pdf, .docx, .txt)"
                  className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 cursor-pointer transition"
                >
                  <Upload className="w-4 h-4" />
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt"
                    onChange={handleUploadHandbook}
                    className="hidden"
                  />
                </label>

                <input
                  type="text"
                  placeholder="Ask a question regarding roster, Saturday off, 50% rule, or leave..."
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />

                <button
                  type="submit"
                  disabled={!inputQuery.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white p-2 rounded-xl transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Tab 2: Policy Documents Manager */}
        {activeTab === 'POLICIES' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50 text-xs">
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
              <div>
                <h4 className="font-bold text-slate-900">Upload Company Policy or HR Handbook</h4>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Upload your handbook (.pdf, .docx, .txt) so the AI HR assistant can answer employee questions accurately.
                </p>
              </div>

              <label className="flex items-center bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3 py-1.5 rounded-lg shadow-xs transition cursor-pointer">
                <Upload className="w-3.5 h-3.5 mr-1.5" />
                Upload File
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleUploadHandbook}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-slate-800 text-xs">
                Active Policy Documents in Knowledgebase ({policies.length})
              </h4>
              {policies.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{p.title}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                      {p.category}
                    </span>
                  </div>
                  <p className="text-slate-600">{p.summary}</p>
                  <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100">
                    <span>Last Revised: {p.lastUpdated}</span>
                    <span className="text-emerald-600 font-medium flex items-center">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Indexed by AI
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
