import { useEffect, useState, type FC } from 'react';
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
    <CommandMenu.Root items={commands}>
      <CommandMenu.Trigger>Open command menu</CommandMenu.Trigger>
      <CommandMenu.Panel>
        <CommandMenu.Input placeholder="Type a command or search..." />
        <CommandMenu.List>
          {(item: string) => (
            <CommandMenu.Item key={item} value={item}>
              {item}
            </CommandMenu.Item>
          )}
        </CommandMenu.List>
        <CommandMenu.Empty>No results found.</CommandMenu.Empty>
      </CommandMenu.Panel>
    </CommandMenu.Root>
  </div>
);

const groupedCommands = [
  { value: 'file', items: ['New File', 'Open Folder', 'Save'] },
  { value: 'edit', items: ['Undo', 'Redo', 'Find'] },
];

export const GroupedDemo: FC = () => (
  <div className="not-content" style={row}>
    <CommandMenu.Root items={groupedCommands}>
      <CommandMenu.Trigger>Open command menu</CommandMenu.Trigger>
      <CommandMenu.Panel>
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
      </CommandMenu.Panel>
    </CommandMenu.Root>
  </div>
);

export const ShortcutDemo: FC = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="not-content" style={row}>
      <span>
        Press <kbd>⌘</kbd> <kbd>K</kbd> to open the command menu.
      </span>
      <CommandMenu.Root items={commands} open={open} onOpenChange={setOpen}>
        <CommandMenu.Panel>
          <CommandMenu.Input placeholder="Type a command or search..." />
          <CommandMenu.List>
            {(item: string) => (
              <CommandMenu.Item key={item} value={item}>
                {item}
              </CommandMenu.Item>
            )}
          </CommandMenu.List>
          <CommandMenu.Empty>No results found.</CommandMenu.Empty>
        </CommandMenu.Panel>
      </CommandMenu.Root>
    </div>
  );
};
