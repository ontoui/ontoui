import 'prosemirror-view/style/prosemirror.css';
import 'prosemirror-image-plugin/dist/styles/common.css';
import 'prosemirror-image-plugin/dist/styles/withResize.css';
// Layer side-resize on top of withResize: only two side handles instead of all
// eight corners/edges (proportional sizing).
import 'prosemirror-image-plugin/dist/styles/sideResize.css';
// Table layout + cell-selection styles (column resize handle, selectedCell
// overlay). Cell borders/padding are app CSS, added in style.css below.
import 'prosemirror-tables/style/tables.css';
import './style.css';

import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { Editor, type EditorHandle } from '../src/index.js';

const SAMPLE = `
  <h1>Hello, world</h1>
  <p>This is a <strong>ProseMirror</strong>-based editor exported as a
  <em>React</em> component. Try editing me.</p>
  <ul>
    <li>Bullet lists work</li>
    <li>So does <em>emphasis</em></li>
  </ul>
  <p>Select text and open the <strong>A&#9662;</strong> menu to paint it
  <span style="color: rgb(212, 76, 71)">red</span> or highlight it
  <span style="background-color: rgb(251, 243, 219)">yellow</span>.</p>
  <p>Type <strong>/</strong> on an empty line for the command menu — try
  <strong>/table</strong>. Hover a table for its row/column controls.</p>
  <p>Hover the left gutter of any block for its <strong>drag handle</strong>:
  click it to select the block, or drag it to reorder blocks.</p>
  <table>
    <tbody>
      <tr><th data-colwidth="220"><p>Quarter</p></th><th data-colwidth="220"><p>Revenue</p></th><th data-colwidth="220"><p>Growth</p></th></tr>
      <tr><td data-colwidth="220"><p>Q1</p></td><td data-colwidth="220"><p>$1.2M</p></td><td data-colwidth="220"><p>—</p></td></tr>
      <tr><td data-colwidth="220"><p>Q2</p></td><td data-colwidth="220"><p>$1.8M</p></td><td data-colwidth="220"><p>+50%</p></td></tr>
    </tbody>
  </table>
  <p></p>
`;

function App() {
  const editorRef = useRef<EditorHandle>(null);
  const [html, setHtml] = useState('');

  // Show the initial serialized HTML before the first edit.
  useEffect(() => {
    setHtml(editorRef.current?.getHTML() ?? '');
  }, []);

  return (
    <>
      <header>
        <h1>@ontoui/react-text-editor playground</h1>
        <p>
          Edit below. The <code>&lt;Editor /&gt;</code> component hot-reloads from <code>src/</code>
          . Type <code>/</code> for the command menu, or select text for the formatting toolbar.
        </p>
      </header>

      <main>
        <div className="toolbar">
          <button
            onClick={() => {
              editorRef.current?.undo();
              editorRef.current?.focus();
            }}
          >
            Undo
          </button>
          <button
            onClick={() => {
              editorRef.current?.redo();
              editorRef.current?.focus();
            }}
          >
            Redo
          </button>
          <button onClick={() => editorRef.current?.focus()}>Focus</button>
          <button onClick={() => console.log(editorRef.current?.getHTML())}>Log HTML</button>
        </div>

        <Editor ref={editorRef} className="editor" defaultContent={SAMPLE} onChange={setHtml} />

        <details open>
          <summary>Serialized HTML</summary>
          <pre>{html}</pre>
        </details>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
