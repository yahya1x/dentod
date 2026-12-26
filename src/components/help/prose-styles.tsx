// Shared typographic styles for rendered help/blog markdown.
// Applied to any element with the `prose-content` class.
export function ProseStyles() {
  return (
    <style>{`
      .prose-content h2 { font-size: 1.5rem; font-weight: 700; color: #0f172a; margin-top: 2.5rem; margin-bottom: 0.75rem; line-height: 1.3; }
      .prose-content h3 { font-size: 1.2rem; font-weight: 600; color: #1e293b; margin-top: 2rem; margin-bottom: 0.5rem; line-height: 1.4; }
      .prose-content p { font-size: 1rem; line-height: 1.8; margin-bottom: 1.25rem; color: #475569; }
      .prose-content ul, .prose-content ol { padding-left: 1.5rem; margin-bottom: 1.25rem; }
      .prose-content ul { list-style-type: disc; }
      .prose-content ol { list-style-type: decimal; }
      .prose-content li { font-size: 1rem; line-height: 1.75; color: #475569; margin-bottom: 0.25rem; }
      .prose-content a { color: #0d9488; text-decoration: underline; text-underline-offset: 2px; }
      .prose-content a:hover { color: #0f766e; }
      .prose-content blockquote { border-left: 3px solid #99f6e4; padding-left: 1rem; color: #64748b; font-style: italic; margin: 1.5rem 0; }
      .prose-content code { background: #f1f5f9; color: #0f172a; font-size: 0.875rem; padding: 0.125rem 0.375rem; border-radius: 0.25rem; }
      .prose-content pre { background: #f1f5f9; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; margin-bottom: 1.25rem; }
      .prose-content pre code { background: none; padding: 0; }
      .prose-content table { width: 100%; border-collapse: collapse; margin-bottom: 1.5rem; font-size: 0.9rem; }
      .prose-content th { text-align: left; font-weight: 600; color: #1e293b; padding: 0.5rem 0.75rem; border-bottom: 2px solid #e2e8f0; }
      .prose-content td { padding: 0.5rem 0.75rem; border-bottom: 1px solid #f1f5f9; color: #475569; }
      .prose-content tr:hover td { background: #f8fafc; }
      .prose-content strong { font-weight: 600; color: #1e293b; }
      .prose-content h1 { font-size: 1.875rem; font-weight: 700; color: #0f172a; margin-bottom: 1rem; }
      .prose-content img { border-radius: 0.5rem; margin: 1.5rem 0; max-width: 100%; height: auto; }
      .prose-content hr { border: none; border-top: 1px solid #e2e8f0; margin: 2rem 0; }
    `}</style>
  )
}
