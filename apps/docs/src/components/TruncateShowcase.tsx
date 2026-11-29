import type { CSSProperties, FC } from 'react';
import { Truncate } from '@ontoui/react';
import { Demo } from './Demo';

/** Draggable so the tooltip can be watched appearing exactly when the text stops fitting. */
const resizable: CSSProperties = {
  width: '320px',
  minWidth: '160px',
  maxWidth: '100%',
  resize: 'horizontal',
  overflow: 'hidden',
  boxSizing: 'border-box',
  padding: '10px 12px',
  backgroundColor: '#ffffff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
};

const hint: CSSProperties = {
  fontSize: '13px',
  color: '#6d7180',
};

const PATH = '/Users/ada/Documents/annual-reports/2026/q3-revenue-report-final.pdf';
const ADDRESS = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F';

const REVIEW =
  'The migration went through in a single afternoon, which surprised everyone who had ' +
  'budgeted a week for it. Most of the components mapped over one to one, and the two ' +
  'that did not were the ones we had already been meaning to rewrite. The only real ' +
  'friction was the design tokens, which needed a pass to line up with the new scale.';

export const GeneralDemo: FC = () => (
  <Demo column>
    <div style={resizable}>
      <Truncate.Root>
        <Truncate.Text>{PATH}</Truncate.Text>
        <Truncate.Tooltip />
      </Truncate.Root>
    </div>
    <span style={hint}>Drag the bottom-right corner — the tooltip only appears once it clips.</span>
  </Demo>
);

export const MiddleDemo: FC = () => (
  <Demo column>
    <div style={{ ...resizable, display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <Truncate.Root mode="middle" endChars={16}>
        <Truncate.Text>{PATH}</Truncate.Text>
        <Truncate.Tooltip />
      </Truncate.Root>
      <Truncate.Root mode="middle" endChars={6}>
        <Truncate.Text>{ADDRESS}</Truncate.Text>
        <Truncate.Tooltip />
      </Truncate.Root>
    </div>
    <span style={hint}>Drag the corner — the file name and the last six digits never go.</span>
  </Demo>
);

export const ClampDemo: FC = () => (
  <Demo column>
    <div style={{ maxWidth: '420px' }}>
      <Truncate.Root mode="clamp" lines={2}>
        <Truncate.Text>{REVIEW}</Truncate.Text>
        <Truncate.Toggle />
      </Truncate.Root>
    </div>
  </Demo>
);

export const TooltipDemo: FC = () => (
  <Demo column>
    <div style={{ ...resizable, resize: 'none', display: 'flex', flexDirection: 'column' }}>
      <Truncate.Root>
        <Truncate.Text>{PATH}</Truncate.Text>
        <Truncate.Tooltip />
      </Truncate.Root>
      <Truncate.Root>
        <Truncate.Text>notes.txt</Truncate.Text>
        <Truncate.Tooltip />
      </Truncate.Root>
    </div>
    <span style={hint}>
      Both rows are the same component. Only the clipped one answers to hover, and only it is
      reachable with <kbd>Tab</kbd>.
    </span>
  </Demo>
);
