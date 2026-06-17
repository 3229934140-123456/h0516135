import { useState, useRef, useEffect } from 'react';
import { useAppStore } from '@/store';
import { highlightContent, parseActionsFromContent } from '@/utils/actionParser';
import { AtSign, Hash, AlertCircle } from 'lucide-react';
import type { ParsedAction } from '@/utils/actionParser';

interface RichEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}

export default function RichEditor({ value, onChange, placeholder = '输入内容...', rows = 6 }: RichEditorProps) {
  const { users } = useAppStore();
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [mentionSearch, setMentionSearch] = useState('');
  const [mentionPosition, setMentionPosition] = useState({ top: 0, left: 0 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const parsedActions = parseActionsFromContent(value, users);
  const highlightedHtml = highlightContent(value, users);

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(mentionSearch.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowMentionDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const textarea = e.currentTarget;
    const cursorPos = textarea.selectionStart;
    const textBeforeCursor = value.substring(0, cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');

    if (lastAtIndex !== -1 && lastAtIndex === cursorPos - 1) {
      setShowMentionDropdown(true);
      setMentionSearch('');
      const rect = textarea.getBoundingClientRect();
      const lineHeight = parseInt(getComputedStyle(textarea).lineHeight);
      const lines = textBeforeCursor.substring(0, lastAtIndex).split('\n').length;
      setMentionPosition({
        top: lines * lineHeight + 30,
        left: 10,
      });
    } else if (showMentionDropdown && lastAtIndex !== -1) {
      const searchText = textBeforeCursor.substring(lastAtIndex + 1);
      setMentionSearch(searchText);
    } else {
      setShowMentionDropdown(false);
    }

    if (showMentionDropdown && e.key === 'Enter' && filteredUsers.length > 0) {
      e.preventDefault();
      insertMention(filteredUsers[0].name);
    }
  };

  const insertMention = (userName: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const cursorPos = textarea.selectionStart;
    const textBeforeCursor = value.substring(0, cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIndex !== -1) {
      const newValue = value.substring(0, lastAtIndex) + `@${userName} ` + value.substring(cursorPos);
      onChange(newValue);
      setShowMentionDropdown(false);
      
      setTimeout(() => {
        textarea.focus();
        const newPos = lastAtIndex + userName.length + 2;
        textarea.setSelectionRange(newPos, newPos);
      }, 0);
    }
  };

  const insertActionTag = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    
    const cursorPos = textarea.selectionStart;
    const newValue = value.substring(0, cursorPos) + ' #Action ' + value.substring(cursorPos);
    onChange(newValue);
    
    setTimeout(() => {
      textarea.focus();
      const newPos = cursorPos + 9;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2 mb-2">
        <button
          type="button"
          onClick={() => textareaRef.current?.focus()}
          className="text-xs text-gray-500 hover:text-primary-400 flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-100 transition-colors"
        >
          <AtSign size={14} />
          @提及
        </button>
        <button
          type="button"
          onClick={insertActionTag}
          className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1 px-2 py-1 rounded hover:bg-amber-50 transition-colors"
        >
          <Hash size={14} />
          #Action
        </button>
        <span className="text-xs text-gray-400">
          格式：@姓名 #Action 任务内容，截止:YYYY-MM-DD
        </span>
      </div>

      <div className="relative">
        <div
          className="absolute inset-0 p-3 rounded-md border border-transparent whitespace-pre-wrap break-words pointer-events-none overflow-hidden text-sm leading-relaxed"
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          style={{ color: 'transparent' }}
        />
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={rows}
          className="input relative bg-transparent resize-none text-sm leading-relaxed"
          style={{ caretColor: '#374151' }}
        />
      </div>

      {showMentionDropdown && filteredUsers.length > 0 && (
        <div
          ref={dropdownRef}
          style={{ top: mentionPosition.top, left: mentionPosition.left }}
          className="absolute z-50 bg-white rounded-lg shadow-lg border border-gray-100 py-1 min-w-[200px] animate-fade-in"
        >
          {filteredUsers.map(user => (
            <button
              key={user.id}
              type="button"
              onClick={() => insertMention(user.name)}
              className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center gap-2 text-sm"
            >
              <span className="text-lg">{user.avatar}</span>
              <span>{user.name}</span>
              <span className="text-gray-400 text-xs ml-auto">{user.email}</span>
            </button>
          ))}
        </div>
      )}

      {parsedActions.length > 0 && (
        <div className="mt-3 p-3 bg-amber-50 rounded-md border border-amber-100">
          <div className="flex items-center gap-2 text-amber-700 text-sm font-medium mb-2">
            <AlertCircle size={16} />
            已识别 {parsedActions.length} 个行动项
          </div>
          <div className="space-y-1">
            {parsedActions.map((action: ParsedAction, index: number) => (
              <div key={index} className="text-sm text-amber-800 flex items-start gap-2">
                <span className="text-amber-500">•</span>
                <div>
                  <span className="font-medium">{action.assigneeName}</span>
                  <span className="text-amber-600"> - {action.content}</span>
                  <span className="text-amber-500 text-xs ml-2">截止: {action.dueDate}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
