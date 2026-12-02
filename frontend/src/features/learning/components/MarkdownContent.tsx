import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

const components: Components = {
  // The page title is the only h1, so lesson headings start at h2.
  h1: ({ children }) => <h2>{children}</h2>,
  a: ({ href, children }) => {
    const external = href?.startsWith('http://') || href?.startsWith('https://');
    return (
      <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {children}
      </a>
    );
  },
  table: ({ children }) => (
    <div className="table-scroll" tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
};

/** Renders lesson Markdown. Raw HTML is dropped and unsafe URLs are removed by react-markdown. */
export function MarkdownContent({ markdown }: { markdown: string }) {
  return (
    <div className="markdown-body">
      <Markdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
        {markdown}
      </Markdown>
    </div>
  );
}
