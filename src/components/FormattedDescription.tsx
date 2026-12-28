import React from 'react';
import { formatDescriptionToSafeHtml } from '../utils/descriptionFormat.ts';

interface FormattedDescriptionProps {
  description: string;
  className?: string;
}

function domNodeToReact(node: ChildNode, key: string): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  const children = Array.from(el.childNodes).map((child, idx) => domNodeToReact(child, `${key}-${idx}`));

  switch (tag) {
    case 'br':
      return <br key={key} />;
    case 'strong':
    case 'b':
      return (
        <strong key={key} className="font-bold text-neutral-900">
          {children}
        </strong>
      );
    case 'em':
    case 'i':
      return (
        <em key={key} className="italic">
          {children}
        </em>
      );
    case 'u':
      return (
        <u key={key} className="underline">
          {children}
        </u>
      );
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6':
      return (
        <h4 key={key} className="font-bold text-neutral-900 text-xs uppercase tracking-wide pt-1">
          {children}
        </h4>
      );
    case 'ul':
      return (
        <ul key={key} className="list-disc pl-5 space-y-1 text-neutral-600">
          {children}
        </ul>
      );
    case 'ol':
      return (
        <ol key={key} className="list-decimal pl-5 space-y-1 text-neutral-600">
          {children}
        </ol>
      );
    case 'li':
      return (
        <li key={key} className="leading-relaxed">
          {children}
        </li>
      );
    case 'p':
    case 'div':
      return (
        <p key={key} className="leading-relaxed">
          {children}
        </p>
      );
    default:
      return <React.Fragment key={key}>{children}</React.Fragment>;
  }
}

export const FormattedDescription: React.FC<FormattedDescriptionProps> = ({
  description,
  className = 'text-xs text-neutral-600 leading-relaxed space-y-2',
}) => {
  const safeHtml = formatDescriptionToSafeHtml(description || '');
  if (!safeHtml) return null;

  if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(`<div>${safeHtml}</div>`, 'text/html');
      const root = doc.body.firstElementChild;
      if (root) {
        return (
          <div className={className}>
            {Array.from(root.childNodes).map((child, idx) => domNodeToReact(child, `desc-${idx}`))}
          </div>
        );
      }
    } catch {
      // Fallback below
    }
  }

  // SSR / non-DOM fallback preserving line breaks safely
  const lines = String(description || '').split(/\r?\n/);
  return (
    <div className={className}>
      {lines.map((line, idx) =>
        line.trim() ? (
          <p key={`line-${idx}`}>{line}</p>
        ) : (
          <div key={`gap-${idx}`} className="h-1" />
        )
      )}
    </div>
  );
};
