/**
 * Monaco, bundled with the app (no CDN) and loaded only when a coding question opens: this module is imported
 * with React.lazy, so its chunk and worker stay out of the main bundle. It only edits text; it never runs code.
 */
import 'monaco-editor/esm/vs/basic-languages/python/python.contribution';
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution';
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import { useEffect, useRef } from 'react';
import type { editorLanguage } from './code';

// Monaco reads this global to start its worker, which Vite bundles from the same origin.
(globalThis as typeof globalThis & { MonacoEnvironment?: monaco.Environment }).MonacoEnvironment = {
  getWorker: () => new EditorWorker(),
};

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: ReturnType<typeof editorLanguage>;
  dark: boolean;
  ariaLabel: string;
}

export default function CodeEditor({ value, onChange, language, dark, ariaLabel }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const latestOnChange = useRef(onChange);
  latestOnChange.current = onChange;

  useEffect(() => {
    if (!host.current) {
      return;
    }
    const instance = monaco.editor.create(host.current, {
      value,
      language,
      theme: dark ? 'vs-dark' : 'vs',
      ariaLabel,
      automaticLayout: true,
      minimap: { enabled: false },
      fontSize: 14,
      padding: { top: 14, bottom: 14 },
      tabSize: 4,
      insertSpaces: true,
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      accessibilitySupport: 'auto',
    });
    const subscription = instance.onDidChangeModelContent(() => latestOnChange.current(instance.getValue()));
    editor.current = instance;
    return () => {
      subscription.dispose();
      instance.getModel()?.dispose();
      instance.dispose();
      editor.current = null;
    };
    // The editor is created once; later prop changes are applied by the effects below.
  }, []);

  useEffect(() => {
    monaco.editor.setTheme(dark ? 'vs-dark' : 'vs');
  }, [dark]);

  useEffect(() => {
    const model = editor.current?.getModel();
    if (model) {
      monaco.editor.setModelLanguage(model, language);
    }
  }, [language]);

  // External resets (for example "Clear draft") replace the text; typing never round-trips through here.
  useEffect(() => {
    const instance = editor.current;
    if (instance && instance.getValue() !== value) {
      instance.setValue(value);
    }
  }, [value]);

  return <div ref={host} className="h-72 w-full sm:h-80" data-testid="code-editor" />;
}
