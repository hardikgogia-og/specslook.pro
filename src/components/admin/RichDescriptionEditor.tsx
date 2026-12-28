import React, { useEffect, useRef } from 'react';
import { Bold, Italic, Underline, List, ListOrdered, RemoveFormatting } from 'lucide-react';
import {
  formatDescriptionToSafeHtml,
  plainTextToFormattedHtml,
  sanitizeRichDescriptionHtml,
} from '../../utils/descriptionFormat.ts';

interface RichDescriptionEditorProps {
  value: string;
  onChange: (htmlValue: string) => void;
  resetSignal?: string | number | boolean;
  placeholder?: string;
}

export const RichDescriptionEditor: React.FC<RichDescriptionEditorProps> = ({
  value,
  onChange,
  resetSignal,
  placeholder = 'Paste or write formatted product description (bold headings, bullet points, paragraphs are preserved)...',
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastEmittedRef = useRef<string>('');

  // Load initial/reset value into contentEditable only when resetSignal changes or external value diverges
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const formatted = formatDescriptionToSafeHtml(value || '');
    if (formatted !== lastEmittedRef.current || el.innerHTML !== formatted) {
      el.innerHTML = formatted;
      lastEmittedRef.current = formatted;
    }
  }, [resetSignal]);

  const emitCleanedValue = () => {
    const el = editorRef.current;
    if (!el) return;
    const rawHtml = el.innerHTML;
    const cleaned = sanitizeRichDescriptionHtml(rawHtml);
    lastEmittedRef.current = cleaned;
    onChange(cleaned);
  };

  const applyCommand = (command: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand(command, false);
    } catch {
      // Ignore unsupported execCommand in restricted environments
    }
    emitCleanedValue();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = editorRef.current;
    if (!el) return;

    const htmlClipboard = e.clipboardData.getData('text/html');
    const plainClipboard = e.clipboardData.getData('text/plain');

    let cleanHtml = '';
    if (htmlClipboard && htmlClipboard.trim()) {
      cleanHtml = sanitizeRichDescriptionHtml(htmlClipboard);
    }
    if (!cleanHtml && plainClipboard) {
      cleanHtml = plainTextToFormattedHtml(plainClipboard);
    }
    if (!cleanHtml) return;

    el.focus();
    let inserted = false;
    try {
      inserted = document.execCommand('insertHTML', false, cleanHtml);
    } catch {
      inserted = false;
    }

    if (!inserted) {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        const container = document.createElement('div');
        container.innerHTML = cleanHtml;
        const fragment = document.createDocumentFragment();
        let lastNode: Node | null = null;
        while (container.firstChild) {
          lastNode = fragment.appendChild(container.firstChild);
        }
        range.insertNode(fragment);
        if (lastNode) {
          const nextRange = document.createRange();
          nextRange.setStartAfter(lastNode);
          nextRange.collapse(true);
          selection.removeAllRanges();
          selection.addRange(nextRange);
        }
      } else {
        el.innerHTML += cleanHtml;
      }
    }

    emitCleanedValue();
  };

  return (
    <div className="border border-neutral-300 rounded-xs bg-white overflow-hidden focus-within:border-neutral-900">
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-neutral-50 border-b border-neutral-200">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyCommand('bold');
            }}
            className="p-1.5 text-neutral-700 hover:bg-neutral-200 hover:text-neutral-950 rounded-xs transition-colors cursor-pointer"
            title="Bold"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyCommand('italic');
            }}
            className="p-1.5 text-neutral-700 hover:bg-neutral-200 hover:text-neutral-950 rounded-xs transition-colors cursor-pointer"
            title="Italic"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyCommand('underline');
            }}
            className="p-1.5 text-neutral-700 hover:bg-neutral-200 hover:text-neutral-950 rounded-xs transition-colors cursor-pointer"
            title="Underline"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-4 bg-neutral-300 mx-0.5" />
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyCommand('insertUnorderedList');
            }}
            className="p-1.5 text-neutral-700 hover:bg-neutral-200 hover:text-neutral-950 rounded-xs transition-colors cursor-pointer"
            title="Bullet List"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyCommand('insertOrderedList');
            }}
            className="p-1.5 text-neutral-700 hover:bg-neutral-200 hover:text-neutral-950 rounded-xs transition-colors cursor-pointer"
            title="Numbered List"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-4 bg-neutral-300 mx-0.5" />
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              applyCommand('removeFormat');
            }}
            className="p-1.5 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-950 rounded-xs transition-colors cursor-pointer"
            title="Clear Inline Formatting"
          >
            <RemoveFormatting className="w-3.5 h-3.5" />
          </button>
        </div>
        <span className="text-[10px] text-neutral-500 font-medium">
          Preserves pasted formatting, bold &amp; lists
        </span>
      </div>

      {/* Rich Content Editable Canvas */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitCleanedValue}
        onBlur={emitCleanedValue}
        onPaste={handlePaste}
        data-placeholder={placeholder}
        className="min-h-[130px] max-h-[260px] overflow-y-auto p-2.5 text-xs text-neutral-900 leading-relaxed focus:outline-hidden space-y-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5 [&_strong]:font-bold [&_b]:font-bold [&_h4]:font-bold empty:before:content-[attr(data-placeholder)] empty:before:text-neutral-400"
      />
    </div>
  );
};
