import React from 'react';

/**
 * Lightweight, robust markdown renderer for generated short-form content
 */
export const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
  if (!content) return null;

  // Split into paragraphs / blocks
  const blocks = content.split(/\n\n+/);

  return (
    <div className="markdown-content">
      {blocks.map((block, bIdx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        // Headings
        if (trimmed.startsWith('### ')) {
          return <h3 key={bIdx}>{renderInline(trimmed.substring(4))}</h3>;
        }
        if (trimmed.startsWith('## ')) {
          return <h2 key={bIdx}>{renderInline(trimmed.substring(3))}</h2>;
        }
        if (trimmed.startsWith('# ')) {
          return <h1 key={bIdx}>{renderInline(trimmed.substring(2))}</h1>;
        }

        // Blockquotes
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote key={bIdx}>
              {renderInline(trimmed.replace(/^>\s*/gm, ''))}
            </blockquote>
          );
        }

        // Bullet lists
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const items = trimmed.split(/\n/).filter(line => line.trim().startsWith('- ') || line.trim().startsWith('* '));
          return (
            <ul key={bIdx}>
              {items.map((item, iIdx) => (
                <li key={iIdx}>{renderInline(item.replace(/^[-*]\s*/, ''))}</li>
              ))}
            </ul>
          );
        }

        // Numbered lists
        if (/^\d+\.\s/.test(trimmed)) {
          const items = trimmed.split(/\n/).filter(line => /^\d+\.\s/.test(line.trim()));
          return (
            <ol key={bIdx}>
              {items.map((item, iIdx) => (
                <li key={iIdx}>{renderInline(item.replace(/^\d+\.\s*/, ''))}</li>
              ))}
            </ol>
          );
        }

        // Regular paragraph with single newline support
        const lines = trimmed.split(/\n/);
        return (
          <p key={bIdx}>
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {renderInline(line)}
                {lIdx < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
};

function renderInline(text: string): React.ReactNode {
  // Parse inline elements: **bold**, *italic*, `code`, and links
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let keyCounter = 0;

  // Regex for bold, italic, code
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/;

  while (remaining) {
    const match = remaining.match(tokenRegex);
    if (!match || match.index === undefined) {
      parts.push(remaining);
      break;
    }

    if (match.index > 0) {
      parts.push(remaining.substring(0, match.index));
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={keyCounter++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={keyCounter++}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={keyCounter++}>{token.slice(1, -1)}</code>);
    }

    remaining = remaining.substring(match.index + token.length);
  }

  return parts;
}
