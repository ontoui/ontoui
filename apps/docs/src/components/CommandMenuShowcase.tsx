import type { FC } from 'react';
import { CommandMenu } from '@ontoui/react';

const row: React.CSSProperties = {
  display: 'flex',
  gap: '12px',
  flexWrap: 'wrap',
  alignItems: 'center',
  marginBlockStart: '16px',
};

const commands = ['New File', 'New Window', 'Open Folder', 'Save', 'Close Editor'];

export const GeneralDemo: FC = () => (
  <div className="not-content" style={row}>
    <div style={{ width: '360px' }}>
      <CommandMenu.Root items={commands}>
        <CommandMenu.Input placeholder="Type a command or search..." />
        <CommandMenu.List>
          {(item: string) => (
            <CommandMenu.Item key={item} value={item}>
              {item}
            </CommandMenu.Item>
          )}
        </CommandMenu.List>
        <CommandMenu.Empty>No results found.</CommandMenu.Empty>
      </CommandMenu.Root>
    </div>
  </div>
);

const groupedCommands = [
  { value: 'file', items: ['New File', 'Open Folder', 'Save'] },
  { value: 'edit', items: ['Undo', 'Redo', 'Find'] },
];

export const GroupedDemo: FC = () => (
  <div className="not-content" style={row}>
    <div style={{ width: '360px' }}>
      <CommandMenu.Root items={groupedCommands}>
        <CommandMenu.Input placeholder="Type a command or search..." />
        <CommandMenu.List>
          {(group: { value: string; items: string[] }) => (
            <CommandMenu.Group key={group.value}>
              <CommandMenu.GroupLabel>{group.value}</CommandMenu.GroupLabel>
              {group.items.map((item) => (
                <CommandMenu.Item key={item} value={item}>
                  {item}
                </CommandMenu.Item>
              ))}
            </CommandMenu.Group>
          )}
        </CommandMenu.List>
        <CommandMenu.Empty>No results found.</CommandMenu.Empty>
      </CommandMenu.Root>
    </div>
  </div>
);
