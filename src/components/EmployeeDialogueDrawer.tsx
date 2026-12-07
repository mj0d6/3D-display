import { useEffect, useRef, useState } from 'react';
import { Monitor, Send, X } from 'lucide-react';
import { getDepartmentById, type EmployeeSpec } from '../data/organization';
import {
  generateSimulatedReply,
  getInitialMessages,
  getSuggestedPrompts,
  type DialogueMessage,
} from '../simulation/dialogue';

interface EmployeeDialogueDrawerProps {
  employee: EmployeeSpec | null;
  onClose: () => void;
}

export function EmployeeDialogueDrawer({ employee, onClose }: EmployeeDialogueDrawerProps) {
  const [messages, setMessages] = useState<DialogueMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (employee) {
      setMessages(getInitialMessages(employee));
      setInputText('');
    }
  }, [employee]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!employee) return null;

  const dept = getDepartmentById(employee.departmentId);
  const prompts = getSuggestedPrompts(employee);

  const sendQuestion = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    const visitorMsg: DialogueMessage = {
      id: `v-${Date.now()}-${Math.random()}`,
      sender: 'visitor',
      text: trimmed,
      timestamp: 'الآن',
    };
    const replyMsg: DialogueMessage = {
      id: `e-${Date.now()}-${Math.random()}`,
      sender: 'employee',
      text: generateSimulatedReply(employee, trimmed),
      timestamp: 'الآن',
    };

    setMessages((prev) => [...prev, visitorMsg, replyMsg]);
    setInputText('');
  };

  return (
    <section
      className="fixed top-16 bottom-24 left-4 z-30 w-[min(420px,calc(100vw-2rem))] bg-stone-950/95 border border-stone-800 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      aria-label={`محادثة مع ${employee.firstName}`}
      data-testid="employee-dialogue-drawer"
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-stone-800 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-bold text-stone-100">{employee.firstName}</h2>
            <span className="text-xs font-medium text-amber-400">{employee.title}</span>
          </div>
          <p className="text-xs text-stone-400 mt-0.5">
            {dept.name} · {dept.locationLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="العودة للجولة"
          className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-stone-900 text-stone-300 border border-stone-700 hover:bg-stone-800 hover:text-stone-100 transition-colors cursor-pointer flex items-center gap-1 shrink-0"
        >
          <X className="w-3.5 h-3.5" />
          <span>إغلاق</span>
        </button>
      </div>

      {/* Live Workstation Screen Summary */}
      <div className="px-4 py-2.5 bg-stone-900/80 border-b border-stone-800">
        <div className="flex items-center gap-1.5 text-xs font-medium text-stone-200">
          <Monitor className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">{employee.screenFocus}</span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-[11px] text-stone-400 tabular-nums">
          <span>{employee.screenMetrics[0]}</span>
          <span aria-hidden="true">·</span>
          <span>{employee.screenMetrics[1]}</span>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto custom-scroll p-3.5 space-y-2.5">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.sender === 'visitor' ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                m.sender === 'visitor'
                  ? 'bg-amber-600 text-stone-950 font-medium'
                  : 'bg-stone-900 text-stone-200 border border-stone-800'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        <div ref={scrollEndRef} />
      </div>

      {/* Suggested Conversation Starters */}
      <div className="px-3 py-2 border-t border-stone-800 bg-stone-900/50 flex flex-wrap gap-1.5">
        {prompts.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => sendQuestion(p.query)}
            className="px-2.5 py-1.5 rounded-md bg-stone-900 border border-stone-700 hover:border-amber-500/70 text-[11px] text-stone-200 transition-colors cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Message Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(inputText);
        }}
        className="p-2.5 border-t border-stone-800 bg-stone-950 flex items-center gap-2"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={`اسأل ${employee.firstName} عن مهامه أو إدارته...`}
          aria-label="اكتب رسالتك للموظف"
          className="flex-1 px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          aria-label="إرسال الرسالة"
          className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1 shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>إرسال</span>
        </button>
      </form>
    </section>
  );
}
