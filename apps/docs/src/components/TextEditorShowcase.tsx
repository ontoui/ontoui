import { useEffect, useRef, useState, type FC } from 'react';
import { Button } from '@ontoui/react';
import { Editor, type EditorHandle } from '@ontoui/react-text-editor';
import { Demo } from './Demo';

/**
 * The editor is as wide as the frame lets it be — a rich-text surface at the
 * width the other previews hug to would wrap every sample line.
 */
const demoProps = { stretch: true, column: true } as const;

const SAMPLE = `
  <h2>Release notes</h2>
  <p>This is a <strong>ProseMirror</strong> document behind a <em>React</em> component.
  Try editing it.</p>
  <ul>
    <li>Select a few words for the formatting toolbar</li>
    <li>Type <strong>/</strong> on an empty line for the command menu</li>
    <li>Hover the left gutter of a block for its drag handle</li>
  </ul>
  <p></p>
`;

export const GeneralDemo: FC = () => (
  <Demo {...demoProps}>
    <Editor className="editor-surface" defaultContent={SAMPLE} />
  </Demo>
);

const READ_ONLY = `
  <h2>Changelog</h2>
  <p>Rendered by the same component, with <code>editable={false}</code>. The caret,
  the toolbar and the command menu are all gone; links and layout stay.</p>
  <blockquote><p>Published documents can reuse the editor as their renderer.</p></blockquote>
`;

export const ReadOnlyDemo: FC = () => (
  <Demo {...demoProps}>
    <Editor className="editor-surface" defaultContent={READ_ONLY} editable={false} />
  </Demo>
);

const MINIMAL = `<p>A comment box: no slash menu, no drag handle, no toolbar.</p>`;

export const MinimalDemo: FC = () => (
  <Demo {...demoProps}>
    <Editor
      className="editor-surface"
      defaultContent={MINIMAL}
      slashMenu={false}
      floatingToolbar={false}
      blockHandle={false}
      placeholder="Write a comment…"
    />
  </Demo>
);

/** Mirrors the serialized HTML under the editor, so `onChange` is visible as you type. */
export const OnChangeDemo: FC = () => {
  const editorRef = useRef<EditorHandle>(null);
  const [html, setHtml] = useState('');

  // The first value comes from the mounted view: `onChange` only fires on edits,
  // so without this the panel would sit empty until the first keystroke.
  useEffect(() => {
    setHtml(editorRef.current?.getHTML() ?? '');
  }, []);

  return (
    <Demo {...demoProps} gap={16}>
      <Editor
        className="editor-surface"
        ref={editorRef}
        defaultContent="<p>Type here, and watch the HTML below.</p>"
        onChange={setHtml}
      />
      <pre className="editor-output">{html}</pre>
    </Demo>
  );
};

/** Drives the editor from outside through the `EditorHandle` ref. */
export const HandleDemo: FC = () => {
  const editorRef = useRef<EditorHandle>(null);

  // Every command returns focus to the editor: a button steals it on click, and
  // undoing with no caret to land on is a dead end.
  function run(command: (handle: EditorHandle) => void) {
    const handle = editorRef.current;
    if (!handle) return;
    command(handle);
    handle.focus();
  }

  return (
    <Demo {...demoProps} gap={16}>
      <div className="editor-toolbar">
        <Button.Root variant="secondary" onClick={() => run((handle) => handle.undo())}>
          <Button.Text>Undo</Button.Text>
        </Button.Root>
        <Button.Root variant="secondary" onClick={() => run((handle) => handle.redo())}>
          <Button.Text>Redo</Button.Text>
        </Button.Root>
        <Button.Root variant="secondary" onClick={() => run(() => {})}>
          <Button.Text>Focus</Button.Text>
        </Button.Root>
      </div>
      <Editor
        className="editor-surface"
        ref={editorRef}
        defaultContent="<p>Edit, then undo and redo from above.</p>"
      />
    </Demo>
  );
};
