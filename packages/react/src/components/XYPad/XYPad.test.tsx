import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { XYPad } from './XYPad';

/**
 * jsdom has no layout, so the control measures 0×0 and every pointer position would map to
 * the same value. Pin a 200×200 square at the origin instead.
 */
function measureControl(element: HTMLElement, rect: Partial<DOMRect> = {}) {
  const box = { left: 0, top: 0, width: 200, height: 200, ...rect };
  element.getBoundingClientRect = () =>
    ({
      ...box,
      right: box.left + box.width,
      bottom: box.top + box.height,
      x: box.left,
      y: box.top,
      toJSON: () => box,
    }) as DOMRect;
}

/**
 * `MouseEvent` carries `clientX`/`clientY`; jsdom's `PointerEvent`, where it exists at all,
 * does not — and React dispatches on the event name, not the constructor.
 */
function firePointer(
  element: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  {
    clientX = 0,
    clientY = 0,
    button = 0,
  }: { clientX?: number; clientY?: number; button?: number } = {},
) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY, button });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  fireEvent(element, event);
}

function renderPad(props: React.ComponentProps<typeof XYPad.Root> = {}) {
  const view = render(
    <XYPad.Root {...props}>
      <XYPad.Label>Focal point</XYPad.Label>
      <XYPad.Value />
      <XYPad.Control data-testid="control">
        <XYPad.Grid />
        <XYPad.Thumb data-testid="thumb" />
      </XYPad.Control>
    </XYPad.Root>,
  );
  const control = screen.getByTestId('control');
  measureControl(control);
  return { ...view, control };
}

const xInput = () => screen.getByRole('slider', { name: 'Focal point Horizontal' });
const yInput = () => screen.getByRole('slider', { name: 'Focal point Vertical' });

describe('XYPad', () => {
  it('renders its parts', () => {
    renderPad();
    expect(screen.getByText('Focal point')).toBeInTheDocument();
    expect(screen.getByTestId('control')).toBeInTheDocument();
    expect(screen.getByTestId('thumb')).toBeInTheDocument();
  });

  it('applies custom classNames alongside its own', () => {
    render(
      <XYPad.Root className="custom-root" data-testid="root">
        <XYPad.Label className="custom-label">Pad</XYPad.Label>
        <XYPad.Control className="custom-control" data-testid="control">
          <XYPad.Thumb className="custom-thumb" data-testid="thumb" />
        </XYPad.Control>
      </XYPad.Root>,
    );
    expect(screen.getByTestId('root')).toHaveClass('XYPad', 'custom-root');
    expect(screen.getByText('Pad')).toHaveClass('XYPad-Label', 'custom-label');
    expect(screen.getByTestId('control')).toHaveClass('XYPad-Control', 'custom-control');
    expect(screen.getByTestId('thumb')).toHaveClass('XYPad-Thumb', 'custom-thumb');
  });

  it('throws when a part is used outside the root', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<XYPad.Thumb />)).toThrow(
      'XYPad.Thumb must be rendered inside XYPad.Root.',
    );
    error.mockRestore();
  });

  describe('value', () => {
    it('starts at the axis minimums by default', () => {
      renderPad();
      expect(xInput()).toHaveValue('0');
      expect(yInput()).toHaveValue('0');
      // `y` grows upwards by default, so its minimum sits at the bottom edge.
      expect(screen.getByTestId('thumb')).toHaveStyle({ left: '0%', top: '100%' });
    });

    it('snaps the default value to the step', () => {
      renderPad({ defaultValue: { x: 3.7, y: 12.2 }, stepX: 1, stepY: 5 });
      expect(xInput()).toHaveValue('4');
      expect(yInput()).toHaveValue('10');
    });

    it('positions the thumb from a controlled value', () => {
      renderPad({ value: { x: 25, y: 25 } });
      expect(screen.getByTestId('thumb')).toHaveStyle({ left: '25%', top: '75%' });
    });

    it('keeps the thumb inside the pad when the controlled value is out of range', () => {
      renderPad({ value: { x: 400, y: -400 } });
      expect(screen.getByTestId('thumb')).toHaveStyle({ left: '100%', top: '100%' });
    });

    it('puts the largest y at the top edge, or at the bottom when yDirection is down', () => {
      const { unmount } = renderPad({ value: { x: 0, y: 100 } });
      expect(screen.getByTestId('thumb')).toHaveStyle({ top: '0%' });
      unmount();

      renderPad({ value: { x: 0, y: 100 }, yDirection: 'down' });
      expect(screen.getByTestId('thumb')).toHaveStyle({ top: '100%' });
    });

    it('renders the point as text, or through a render prop', () => {
      const { unmount } = renderPad({ value: { x: 12, y: 34 } });
      expect(screen.getByText('12, 34')).toBeInTheDocument();
      unmount();

      render(
        <XYPad.Root value={{ x: 12, y: 34 }}>
          <XYPad.Value>{(value) => `x=${value.x} y=${value.y}`}</XYPad.Value>
        </XYPad.Root>,
      );
      expect(screen.getByText('x=12 y=34')).toBeInTheDocument();
    });
  });

  describe('pointer', () => {
    it('moves the thumb to the pointer, snapped to the step', () => {
      const onValueChange = vi.fn();
      const { control } = renderPad({ stepX: 10, stepY: 10, onValueChange });

      firePointer(control, 'pointerdown', { clientX: 47, clientY: 47 });

      // 47/200 across → x 23.5 → snapped to 20; 47/200 down → y 76.5 → snapped to 80.
      expect(onValueChange).toHaveBeenCalledWith({ x: 20, y: 80 });
      expect(screen.getByTestId('thumb')).toHaveStyle({ left: '20%', top: '20%' });
    });

    it('reads the vertical axis downwards when yDirection is down', () => {
      const onValueChange = vi.fn();
      const { control } = renderPad({ yDirection: 'down', onValueChange });

      firePointer(control, 'pointerdown', { clientX: 100, clientY: 50 });

      expect(onValueChange).toHaveBeenCalledWith({ x: 50, y: 25 });
    });

    it('tracks the pointer while dragging and commits once on release', () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      const { control } = renderPad({ onValueChange, onValueCommitted });

      firePointer(control, 'pointerdown', { clientX: 0, clientY: 200 });
      firePointer(control, 'pointermove', { clientX: 100, clientY: 100 });
      firePointer(control, 'pointermove', { clientX: 200, clientY: 0 });
      firePointer(control, 'pointerup', { clientX: 200, clientY: 0 });

      expect(onValueChange).toHaveBeenCalledTimes(2);
      expect(onValueChange).toHaveBeenLastCalledWith({ x: 100, y: 100 });
      expect(onValueCommitted).toHaveBeenCalledTimes(1);
      expect(onValueCommitted).toHaveBeenCalledWith({ x: 100, y: 100 });
    });

    it('ignores moves once the pointer is released', () => {
      const onValueChange = vi.fn();
      const { control } = renderPad({ onValueChange });

      firePointer(control, 'pointerdown', { clientX: 100, clientY: 100 });
      firePointer(control, 'pointerup', { clientX: 100, clientY: 100 });
      onValueChange.mockClear();
      firePointer(control, 'pointermove', { clientX: 0, clientY: 0 });

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('clamps to the pad when the pointer leaves it', () => {
      const onValueChange = vi.fn();
      const { control } = renderPad({ onValueChange });

      firePointer(control, 'pointerdown', { clientX: 100, clientY: 100 });
      firePointer(control, 'pointermove', { clientX: 900, clientY: -900 });

      expect(onValueChange).toHaveBeenLastCalledWith({ x: 100, y: 100 });
    });

    it('moves focus onto the pad so the keyboard can carry on from the drag', () => {
      const { control } = renderPad();
      firePointer(control, 'pointerdown', { clientX: 100, clientY: 100 });
      expect(xInput()).toHaveFocus();
    });

    it('ignores secondary buttons', () => {
      const onValueChange = vi.fn();
      const { control } = renderPad({ onValueChange });

      firePointer(control, 'pointerdown', { clientX: 100, clientY: 100, button: 2 });

      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('does not report a change when the point lands where it already was', () => {
      const onValueChange = vi.fn();
      const { control } = renderPad({ defaultValue: { x: 50, y: 50 }, onValueChange });

      firePointer(control, 'pointerdown', { clientX: 100, clientY: 100 });

      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('keyboard', () => {
    it('moves along both axes from either input', () => {
      renderPad({ defaultValue: { x: 50, y: 50 }, onValueChange: vi.fn() });

      fireEvent.keyDown(xInput(), { key: 'ArrowRight' });
      expect(xInput()).toHaveValue('51');

      // Up/down work from the horizontal input too — the pad is one control.
      fireEvent.keyDown(xInput(), { key: 'ArrowUp' });
      expect(yInput()).toHaveValue('51');

      fireEvent.keyDown(yInput(), { key: 'ArrowLeft' });
      expect(xInput()).toHaveValue('50');

      fireEvent.keyDown(yInput(), { key: 'ArrowDown' });
      expect(yInput()).toHaveValue('50');
    });

    it('follows the visual direction of the arrow when y points down', () => {
      renderPad({ defaultValue: { x: 50, y: 50 }, yDirection: 'down' });

      fireEvent.keyDown(xInput(), { key: 'ArrowUp' });

      expect(yInput()).toHaveValue('49');
    });

    it('steps by the axis step', () => {
      renderPad({ defaultValue: { x: 50, y: 50 }, stepX: 5, stepY: 25 });

      fireEvent.keyDown(xInput(), { key: 'ArrowRight' });
      fireEvent.keyDown(xInput(), { key: 'ArrowUp' });

      expect(xInput()).toHaveValue('55');
      expect(yInput()).toHaveValue('75');
    });

    it('uses the large step with Shift, defaulting to ten steps', () => {
      renderPad({ defaultValue: { x: 50, y: 50 }, largeStepY: 30 });

      fireEvent.keyDown(xInput(), { key: 'ArrowRight', shiftKey: true });
      fireEvent.keyDown(xInput(), { key: 'ArrowUp', shiftKey: true });

      expect(xInput()).toHaveValue('60');
      expect(yInput()).toHaveValue('80');
    });

    it('steps the focused axis with Page Up and Page Down', () => {
      renderPad({ defaultValue: { x: 50, y: 50 } });

      fireEvent.keyDown(xInput(), { key: 'PageUp' });
      fireEvent.keyDown(yInput(), { key: 'PageDown' });

      expect(xInput()).toHaveValue('60');
      expect(yInput()).toHaveValue('40');
    });

    it('jumps the focused axis to its bounds with Home and End', () => {
      renderPad({ defaultValue: { x: 50, y: 50 }, minX: -50, maxX: 50 });

      fireEvent.keyDown(xInput(), { key: 'Home' });
      expect(xInput()).toHaveValue('-50');
      expect(yInput()).toHaveValue('50');

      fireEvent.keyDown(yInput(), { key: 'End' });
      expect(yInput()).toHaveValue('100');
    });

    it('stops at the bounds', () => {
      renderPad({ defaultValue: { x: 0, y: 100 } });

      fireEvent.keyDown(xInput(), { key: 'ArrowLeft' });
      fireEvent.keyDown(xInput(), { key: 'ArrowUp' });

      expect(xInput()).toHaveValue('0');
      expect(yInput()).toHaveValue('100');
    });

    it('moves a hundredth of the range on a continuous axis', () => {
      renderPad({ defaultValue: { x: 0, y: 0 }, minX: 0, maxX: 1, stepX: 0 });

      fireEvent.keyDown(xInput(), { key: 'ArrowRight' });
      expect(xInput()).toHaveValue('0.01');

      fireEvent.keyDown(xInput(), { key: 'ArrowRight', shiftKey: true });
      expect(xInput()).toHaveValue('0.11');
    });

    it('commits once the key is released rather than on every repeat', () => {
      const onValueCommitted = vi.fn();
      renderPad({ defaultValue: { x: 50, y: 50 }, onValueCommitted });

      fireEvent.keyDown(xInput(), { key: 'ArrowRight' });
      fireEvent.keyDown(xInput(), { key: 'ArrowRight' });
      expect(onValueCommitted).not.toHaveBeenCalled();

      fireEvent.keyUp(xInput(), { key: 'ArrowRight' });
      expect(onValueCommitted).toHaveBeenCalledTimes(1);
      expect(onValueCommitted).toHaveBeenCalledWith({ x: 52, y: 50 });
    });

    it('leaves keys it does not handle alone', () => {
      const onValueChange = vi.fn();
      const onValueCommitted = vi.fn();
      renderPad({ defaultValue: { x: 50, y: 50 }, onValueChange, onValueCommitted });

      fireEvent.keyDown(xInput(), { key: 'Tab' });
      fireEvent.keyUp(xInput(), { key: 'Tab' });

      expect(onValueChange).not.toHaveBeenCalled();
      expect(onValueCommitted).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('exposes one range input per axis, named by the pad and the axis', () => {
      renderPad();
      expect(screen.getAllByRole('slider')).toHaveLength(2);
      expect(xInput()).toBeInTheDocument();
      expect(yInput()).toBeInTheDocument();
    });

    it('falls back to the axis name when there is no label', () => {
      render(
        <XYPad.Root>
          <XYPad.Control>
            <XYPad.Thumb xLabel="Frequency" yLabel="Resonance" />
          </XYPad.Control>
        </XYPad.Root>,
      );
      expect(screen.getByRole('slider', { name: 'Frequency' })).toBeInTheDocument();
      expect(screen.getByRole('slider', { name: 'Resonance' })).toBeInTheDocument();
    });

    it('marks the vertical input as such and carries each axis range', () => {
      renderPad({ minX: -10, maxX: 10, stepX: 2, minY: 0, maxY: 5, stepY: 0.5 });

      expect(xInput()).toHaveAttribute('min', '-10');
      expect(xInput()).toHaveAttribute('max', '10');
      expect(xInput()).toHaveAttribute('step', '2');
      expect(yInput()).toHaveAttribute('step', '0.5');
      expect(yInput()).toHaveAttribute('aria-orientation', 'vertical');
      expect(xInput()).not.toHaveAttribute('aria-orientation', 'vertical');
    });

    it('marks a continuous axis as accepting any value', () => {
      renderPad({ stepX: 0 });
      expect(xInput()).toHaveAttribute('step', 'any');
    });

    it('applies a value set directly on an input, and commits it', () => {
      const onValueCommitted = vi.fn();
      renderPad({ defaultValue: { x: 10, y: 10 }, onValueCommitted });

      fireEvent.change(yInput(), { target: { value: '80' } });

      expect(yInput()).toHaveValue('80');
      expect(onValueCommitted).toHaveBeenCalledWith({ x: 10, y: 80 });
    });

    it('hides the grid from assistive tech', () => {
      render(
        <XYPad.Root>
          <XYPad.Control>
            <XYPad.Grid data-testid="grid" columns={10} rows={5} />
          </XYPad.Control>
        </XYPad.Root>,
      );
      const grid = screen.getByTestId('grid');
      expect(grid).toHaveAttribute('aria-hidden', 'true');
      expect(grid.style.getPropertyValue('--xypad-grid-columns')).toBe('10');
      expect(grid.style.getPropertyValue('--xypad-grid-rows')).toBe('5');
    });

    it('submits a value per axis under the given names', () => {
      render(
        <XYPad.Root nameX="shadowX" nameY="shadowY" defaultValue={{ x: 4, y: 8 }}>
          <XYPad.Control>
            <XYPad.Thumb />
          </XYPad.Control>
        </XYPad.Root>,
      );
      expect(screen.getByRole('slider', { name: 'Horizontal' })).toHaveAttribute('name', 'shadowX');
      expect(screen.getByRole('slider', { name: 'Vertical' })).toHaveAttribute('name', 'shadowY');
    });
  });

  describe('disabled', () => {
    it('disables both inputs and marks the parts', () => {
      renderPad({ disabled: true });

      expect(xInput()).toBeDisabled();
      expect(yInput()).toBeDisabled();
      expect(screen.getByTestId('control')).toHaveAttribute('data-disabled');
      expect(screen.getByTestId('thumb')).toHaveAttribute('data-disabled');
      expect(screen.getByText('Focal point')).toHaveAttribute('data-disabled');
    });

    it('ignores the pointer and the keyboard', () => {
      const onValueChange = vi.fn();
      const { control } = renderPad({
        defaultValue: { x: 50, y: 50 },
        disabled: true,
        onValueChange,
      });

      firePointer(control, 'pointerdown', { clientX: 0, clientY: 0 });
      fireEvent.keyDown(xInput(), { key: 'ArrowRight' });

      expect(onValueChange).not.toHaveBeenCalled();
      expect(xInput()).toHaveValue('50');
    });
  });
});
