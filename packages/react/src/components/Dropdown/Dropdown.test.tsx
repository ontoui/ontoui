import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dropdown } from './Dropdown';

function BasicDropdown({ onClick }: { onClick?: () => void }) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger>Actions</Dropdown.Trigger>
      <Dropdown.Popup>
        <Dropdown.Item onClick={onClick}>Edit</Dropdown.Item>
        <Dropdown.Item>Duplicate</Dropdown.Item>
        <Dropdown.Item disabled>Archive</Dropdown.Item>
      </Dropdown.Popup>
    </Dropdown.Root>
  );
}

describe('Dropdown', () => {
  it('renders the trigger as a button', () => {
    render(<BasicDropdown />);
    expect(screen.getByRole('button', { name: 'Actions' })).toBeInTheDocument();
  });

  it('renders nothing of the menu while it is shut', () => {
    render(<BasicDropdown />);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens the menu when the trigger is clicked', async () => {
    render(<BasicDropdown />);
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toBeInTheDocument();
  });

  it('calls onClick and closes when an item is chosen', async () => {
    const onClick = vi.fn();
    render(<BasicDropdown onClick={onClick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('stays open after choosing an item with closeOnClick={false}', async () => {
    render(
      <Dropdown.Root>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Popup>
          <Dropdown.Item closeOnClick={false}>Refresh</Dropdown.Item>
        </Dropdown.Popup>
      </Dropdown.Root>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Refresh' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('closes when Escape is pressed', async () => {
    render(<BasicDropdown />);
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    await screen.findByRole('menu');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  it('chooses the highlighted item with the keyboard', async () => {
    const onClick = vi.fn();
    render(<BasicDropdown onClick={onClick} />);
    screen.getByRole('button', { name: 'Actions' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await screen.findByRole('menu');
    await waitFor(() => {
      expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute('data-highlighted');
    });
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick on a disabled item', async () => {
    const onClick = vi.fn();
    render(
      <Dropdown.Root>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Popup>
          <Dropdown.Item disabled onClick={onClick}>
            Archive
          </Dropdown.Item>
        </Dropdown.Popup>
      </Dropdown.Root>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const item = await screen.findByRole('menuitem', { name: 'Archive' });
    expect(item).toHaveAttribute('data-disabled');
    await userEvent.click(item);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does not open when the root is disabled', async () => {
    render(
      <Dropdown.Root disabled>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Popup>
          <Dropdown.Item>Edit</Dropdown.Item>
        </Dropdown.Popup>
      </Dropdown.Root>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens from the open prop and reports changes through onOpenChange', async () => {
    const onOpenChange = vi.fn();
    render(
      <Dropdown.Root open onOpenChange={onOpenChange}>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Popup>
          <Dropdown.Item>Edit</Dropdown.Item>
        </Dropdown.Popup>
      </Dropdown.Root>,
    );
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
    // Controlled: the menu stays open until the owner closes it.
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('renders the trigger with a custom element', () => {
    render(
      <Dropdown.Root>
        <Dropdown.Trigger render={<button type="button" className="custom-trigger" />}>
          More
        </Dropdown.Trigger>
        <Dropdown.Popup>
          <Dropdown.Item>Edit</Dropdown.Item>
        </Dropdown.Popup>
      </Dropdown.Root>,
    );
    expect(screen.getByRole('button', { name: 'More' })).toHaveClass('custom-trigger');
  });

  it('applies custom classNames to its parts', async () => {
    render(
      <Dropdown.Root defaultOpen>
        <Dropdown.Trigger className="custom-trigger">Actions</Dropdown.Trigger>
        <Dropdown.Popup className="custom-popup">
          <Dropdown.Group className="custom-group" data-testid="group">
            <Dropdown.GroupLabel className="custom-label">Section</Dropdown.GroupLabel>
            <Dropdown.Item className="custom-item">Edit</Dropdown.Item>
          </Dropdown.Group>
          <Dropdown.Separator className="custom-separator" data-testid="separator" />
        </Dropdown.Popup>
      </Dropdown.Root>,
    );
    expect(screen.getByRole('button', { name: 'Actions' })).toHaveClass('custom-trigger');
    expect(await screen.findByRole('menu')).toHaveClass('Dropdown-Popup', 'custom-popup');
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveClass(
      'Dropdown-Item',
      'custom-item',
    );
    expect(screen.getByTestId('group')).toHaveClass('Dropdown-Group', 'custom-group');
    expect(screen.getByText('Section')).toHaveClass('Dropdown-GroupLabel', 'custom-label');
    expect(screen.getByTestId('separator')).toHaveClass('Dropdown-Separator', 'custom-separator');
  });

  it('labels a group with its group label', async () => {
    render(
      <Dropdown.Root defaultOpen>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Popup>
          <Dropdown.Group>
            <Dropdown.GroupLabel>Clipboard</Dropdown.GroupLabel>
            <Dropdown.Item>Copy</Dropdown.Item>
          </Dropdown.Group>
        </Dropdown.Popup>
      </Dropdown.Root>,
    );
    expect(await screen.findByRole('group', { name: 'Clipboard' })).toBeInTheDocument();
  });

  it('forwards refs to the trigger and the popup', async () => {
    const triggerRef = { current: null as HTMLButtonElement | null };
    const popupRef = { current: null as HTMLDivElement | null };
    render(
      <Dropdown.Root defaultOpen>
        <Dropdown.Trigger ref={triggerRef}>Actions</Dropdown.Trigger>
        <Dropdown.Popup ref={popupRef}>
          <Dropdown.Item>Edit</Dropdown.Item>
        </Dropdown.Popup>
      </Dropdown.Root>,
    );
    await screen.findByRole('menu');
    expect(triggerRef.current?.tagName).toBe('BUTTON');
    expect(popupRef.current).toBe(screen.getByRole('menu'));
  });

  it('renders an icon inside an item without changing its name', async () => {
    render(
      <Dropdown.Root defaultOpen>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Popup>
          <Dropdown.Item>
            <Dropdown.Icon className="custom-icon" data-testid="icon">
              <svg viewBox="0 0 16 16" />
            </Dropdown.Icon>
            Edit
          </Dropdown.Item>
        </Dropdown.Popup>
      </Dropdown.Root>,
    );
    expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByTestId('icon')).toHaveClass('Dropdown-Icon', 'custom-icon');
  });

  describe('LinkItem', () => {
    it('renders a link with its href', async () => {
      render(
        <Dropdown.Root defaultOpen>
          <Dropdown.Trigger>Go to</Dropdown.Trigger>
          <Dropdown.Popup>
            <Dropdown.LinkItem href="/settings" className="custom-link">
              Settings
            </Dropdown.LinkItem>
          </Dropdown.Popup>
        </Dropdown.Root>,
      );
      const link = await screen.findByRole('menuitem', { name: 'Settings' });
      expect(link.tagName).toBe('A');
      expect(link).toHaveAttribute('href', '/settings');
      expect(link).toHaveClass('Dropdown-Item', 'Dropdown-LinkItem', 'custom-link');
    });
  });

  describe('CheckboxItem', () => {
    it('toggles and keeps the menu open', async () => {
      const onCheckedChange = vi.fn();
      render(
        <Dropdown.Root>
          <Dropdown.Trigger>View</Dropdown.Trigger>
          <Dropdown.Popup>
            <Dropdown.CheckboxItem onCheckedChange={onCheckedChange}>
              Show grid
            </Dropdown.CheckboxItem>
          </Dropdown.Popup>
        </Dropdown.Root>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'View' }));
      const item = await screen.findByRole('menuitemcheckbox', { name: 'Show grid' });
      expect(item).toHaveAttribute('aria-checked', 'false');

      await userEvent.click(item);
      expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
      expect(item).toHaveAttribute('aria-checked', 'true');
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    it('starts ticked from defaultChecked', async () => {
      render(
        <Dropdown.Root defaultOpen>
          <Dropdown.Trigger>View</Dropdown.Trigger>
          <Dropdown.Popup>
            <Dropdown.CheckboxItem defaultChecked>Show grid</Dropdown.CheckboxItem>
          </Dropdown.Popup>
        </Dropdown.Root>,
      );
      expect(await screen.findByRole('menuitemcheckbox', { name: 'Show grid' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });

    it('closes the menu with closeOnClick', async () => {
      render(
        <Dropdown.Root>
          <Dropdown.Trigger>View</Dropdown.Trigger>
          <Dropdown.Popup>
            <Dropdown.CheckboxItem closeOnClick>Show grid</Dropdown.CheckboxItem>
          </Dropdown.Popup>
        </Dropdown.Root>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'View' }));
      await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Show grid' }));
      await waitFor(() => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });
  });

  describe('RadioGroup', () => {
    function SortMenu({ onValueChange }: { onValueChange?: (value: string) => void }) {
      return (
        <Dropdown.Root defaultOpen>
          <Dropdown.Trigger>Sort</Dropdown.Trigger>
          <Dropdown.Popup>
            <Dropdown.RadioGroup defaultValue="name" onValueChange={onValueChange}>
              <Dropdown.RadioItem value="name">Name</Dropdown.RadioItem>
              <Dropdown.RadioItem value="date">Date</Dropdown.RadioItem>
            </Dropdown.RadioGroup>
          </Dropdown.Popup>
        </Dropdown.Root>
      );
    }

    it('marks the default value as chosen', async () => {
      render(<SortMenu />);
      expect(await screen.findByRole('menuitemradio', { name: 'Name' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      expect(screen.getByRole('menuitemradio', { name: 'Date' })).toHaveAttribute(
        'aria-checked',
        'false',
      );
    });

    it('moves the choice and reports the new value', async () => {
      const onValueChange = vi.fn();
      render(<SortMenu onValueChange={onValueChange} />);
      await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Date' }));
      expect(onValueChange).toHaveBeenCalledWith('date', expect.anything());
      expect(screen.getByRole('menuitemradio', { name: 'Date' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      expect(screen.getByRole('menuitemradio', { name: 'Name' })).toHaveAttribute(
        'aria-checked',
        'false',
      );
    });
  });

  describe('Submenu', () => {
    function ShareMenu({ onClick }: { onClick?: () => void }) {
      return (
        <Dropdown.Root>
          <Dropdown.Trigger>File</Dropdown.Trigger>
          <Dropdown.Popup>
            <Dropdown.Item>New file</Dropdown.Item>
            <Dropdown.SubmenuRoot>
              <Dropdown.SubmenuTrigger>Share</Dropdown.SubmenuTrigger>
              <Dropdown.Popup>
                <Dropdown.Item onClick={onClick}>Email</Dropdown.Item>
                <Dropdown.Item>Copy link</Dropdown.Item>
              </Dropdown.Popup>
            </Dropdown.SubmenuRoot>
          </Dropdown.Popup>
        </Dropdown.Root>
      );
    }

    it('opens the submenu when its trigger is clicked', async () => {
      render(<ShareMenu />);
      await userEvent.click(screen.getByRole('button', { name: 'File' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Share' }));
      expect(await screen.findByRole('menuitem', { name: 'Email' })).toBeInTheDocument();
      expect(screen.getAllByRole('menu')).toHaveLength(2);
    });

    it('opens the submenu with ArrowRight', async () => {
      render(<ShareMenu />);
      screen.getByRole('button', { name: 'File' }).focus();
      await userEvent.keyboard('{ArrowDown}');
      await screen.findByRole('menu');
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(screen.getByRole('menuitem', { name: 'Share' })).toHaveAttribute('data-highlighted');
      });
      await userEvent.keyboard('{ArrowRight}');
      expect(await screen.findByRole('menuitem', { name: 'Email' })).toBeInTheDocument();
    });

    it('closes the whole menu when a submenu item is chosen', async () => {
      const onClick = vi.fn();
      render(<ShareMenu onClick={onClick} />);
      await userEvent.click(screen.getByRole('button', { name: 'File' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Share' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Email' }));
      expect(onClick).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });

    it('gives the submenu trigger the item look', async () => {
      render(<ShareMenu />);
      await userEvent.click(screen.getByRole('button', { name: 'File' }));
      const trigger = await screen.findByRole('menuitem', { name: 'Share' });
      expect(trigger).toHaveClass('Dropdown-Item', 'Dropdown-SubmenuTrigger');
    });

    it('marks the submenu trigger while its submenu is open', async () => {
      render(<ShareMenu />);
      await userEvent.click(screen.getByRole('button', { name: 'File' }));
      const trigger = await screen.findByRole('menuitem', { name: 'Share' });
      await userEvent.click(trigger);
      await screen.findByRole('menuitem', { name: 'Email' });
      expect(trigger).toHaveAttribute('data-popup-open');
    });
  });
});
