import { useState, type FC } from 'react';
import { Dropdown } from '@ontoui/react';
import { Demo } from './Demo';

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const PencilIcon: FC = () => (
  <svg {...iconProps}>
    <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
  </svg>
);

const CopyIcon: FC = () => (
  <svg {...iconProps}>
    <rect x="8" y="8" width="14" height="14" rx="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

const TrashIcon: FC = () => (
  <svg {...iconProps}>
    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

export const GeneralDemo: FC = () => (
  <Demo>
    <Dropdown.Root>
      <Dropdown.Trigger>Actions</Dropdown.Trigger>
      <Dropdown.Popup>
        <Dropdown.Item>Edit</Dropdown.Item>
        <Dropdown.Item>Duplicate</Dropdown.Item>
        <Dropdown.Item disabled>Archive</Dropdown.Item>
        <Dropdown.Separator />
        <Dropdown.Item>Delete</Dropdown.Item>
      </Dropdown.Popup>
    </Dropdown.Root>
  </Demo>
);

export const IconDemo: FC = () => (
  <Demo>
    <Dropdown.Root>
      <Dropdown.Trigger>Actions</Dropdown.Trigger>
      <Dropdown.Popup>
        <Dropdown.Item>
          <Dropdown.Icon>
            <PencilIcon />
          </Dropdown.Icon>
          Edit
        </Dropdown.Item>
        <Dropdown.Item>
          <Dropdown.Icon>
            <CopyIcon />
          </Dropdown.Icon>
          Duplicate
        </Dropdown.Item>
        <Dropdown.Separator />
        <Dropdown.Item>
          <Dropdown.Icon>
            <TrashIcon />
          </Dropdown.Icon>
          Delete
        </Dropdown.Item>
      </Dropdown.Popup>
    </Dropdown.Root>
  </Demo>
);

export const GroupedDemo: FC = () => (
  <Demo>
    <Dropdown.Root>
      <Dropdown.Trigger>Edit</Dropdown.Trigger>
      <Dropdown.Popup>
        <Dropdown.Group>
          <Dropdown.GroupLabel>History</Dropdown.GroupLabel>
          <Dropdown.Item>Undo</Dropdown.Item>
          <Dropdown.Item>Redo</Dropdown.Item>
        </Dropdown.Group>
        <Dropdown.Separator />
        <Dropdown.Group>
          <Dropdown.GroupLabel>Clipboard</Dropdown.GroupLabel>
          <Dropdown.Item>Cut</Dropdown.Item>
          <Dropdown.Item>Copy</Dropdown.Item>
          <Dropdown.Item>Paste</Dropdown.Item>
        </Dropdown.Group>
      </Dropdown.Popup>
    </Dropdown.Root>
  </Demo>
);

export const CheckboxDemo: FC = () => (
  <Demo>
    <Dropdown.Root>
      <Dropdown.Trigger>View</Dropdown.Trigger>
      <Dropdown.Popup>
        <Dropdown.CheckboxItem defaultChecked>Show toolbar</Dropdown.CheckboxItem>
        <Dropdown.CheckboxItem defaultChecked>Show sidebar</Dropdown.CheckboxItem>
        <Dropdown.CheckboxItem>Show minimap</Dropdown.CheckboxItem>
      </Dropdown.Popup>
    </Dropdown.Root>
  </Demo>
);

export const RadioDemo: FC = () => {
  const [sort, setSort] = useState('name');

  return (
    <Demo>
      <Dropdown.Root>
        <Dropdown.Trigger>Sort by</Dropdown.Trigger>
        <Dropdown.Popup>
          <Dropdown.RadioGroup value={sort} onValueChange={setSort}>
            <Dropdown.RadioItem value="name">Name</Dropdown.RadioItem>
            <Dropdown.RadioItem value="modified">Date modified</Dropdown.RadioItem>
            <Dropdown.RadioItem value="size">Size</Dropdown.RadioItem>
          </Dropdown.RadioGroup>
        </Dropdown.Popup>
      </Dropdown.Root>
    </Demo>
  );
};

export const SubmenuDemo: FC = () => (
  <Demo>
    <Dropdown.Root>
      <Dropdown.Trigger>File</Dropdown.Trigger>
      <Dropdown.Popup>
        <Dropdown.Item>New file</Dropdown.Item>
        <Dropdown.Item>Open…</Dropdown.Item>
        <Dropdown.SubmenuRoot>
          <Dropdown.SubmenuTrigger>Share</Dropdown.SubmenuTrigger>
          <Dropdown.Popup>
            <Dropdown.Item>Email</Dropdown.Item>
            <Dropdown.Item>Messages</Dropdown.Item>
            <Dropdown.Item>Copy link</Dropdown.Item>
          </Dropdown.Popup>
        </Dropdown.SubmenuRoot>
        <Dropdown.Separator />
        <Dropdown.Item>Close</Dropdown.Item>
      </Dropdown.Popup>
    </Dropdown.Root>
  </Demo>
);

export const LinkDemo: FC = () => (
  <Demo>
    <Dropdown.Root>
      <Dropdown.Trigger>Components</Dropdown.Trigger>
      <Dropdown.Popup>
        <Dropdown.LinkItem href="/components/button/">Button</Dropdown.LinkItem>
        <Dropdown.LinkItem href="/components/popover/">Popover</Dropdown.LinkItem>
        <Dropdown.LinkItem href="/components/select/">Select</Dropdown.LinkItem>
      </Dropdown.Popup>
    </Dropdown.Root>
  </Demo>
);

export const PlacementDemo: FC = () => (
  <Demo>
    {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
      <Dropdown.Root key={side}>
        <Dropdown.Trigger>{side}</Dropdown.Trigger>
        <Dropdown.Popup side={side}>
          <Dropdown.Item>Edit</Dropdown.Item>
          <Dropdown.Item>Duplicate</Dropdown.Item>
        </Dropdown.Popup>
      </Dropdown.Root>
    ))}
  </Demo>
);
