import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import '../../i18n';
import { CommandPalette, type CommandResult } from './CommandPalette';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

function mount(
  props: Partial<ComponentProps<typeof CommandPalette>> & {
    results?: CommandResult[];
  } = {},
) {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  const onSelectVehicles = vi.fn();
  const onSelectMap = vi.fn();
  const results: CommandResult[] = props.results ?? [
    {
      label: 'Live Map',
      section: 'Navigate',
      icon: 'map',
      onSelect: onSelectMap,
    },
    {
      label: 'Vehicles',
      section: 'Navigate',
      icon: 'truck',
      onSelect: onSelectVehicles,
    },
  ];
  const onQueryChange = vi.fn();
  const onClose = vi.fn();

  act(() => {
    root.render(
      <CommandPalette
        open
        query=""
        onQueryChange={onQueryChange}
        results={results}
        onClose={onClose}
        {...props}
      />,
    );
  });

  return {
    el,
    root,
    onSelectVehicles,
    onSelectMap,
    onQueryChange,
    onClose,
    unmount: () => {
      act(() => root.unmount());
      el.remove();
    },
  };
}

function activeOption(el: HTMLElement): HTMLElement | null {
  return el.querySelector('[role="option"][aria-selected="true"]');
}

describe('CommandPalette keyboard', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('highlights the first row and moves with ArrowDown/ArrowUp', () => {
    const { el, unmount } = mount();
    const input = el.querySelector('input')!;
    expect(activeOption(el)?.textContent).toContain('Live Map');

    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    expect(activeOption(el)?.textContent).toContain('Vehicles');

    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    });
    expect(activeOption(el)?.textContent).toContain('Live Map');
    unmount();
  });

  it('opens Vehicles with keyboard-only ArrowDown + Enter', () => {
    const { el, onSelectVehicles, onSelectMap, unmount } = mount();
    const input = el.querySelector('input')!;

    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    });
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    expect(onSelectVehicles).toHaveBeenCalledTimes(1);
    expect(onSelectMap).not.toHaveBeenCalled();
    unmount();
  });

  it('renders nothing when closed', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const root: Root = createRoot(el);
    act(() => {
      root.render(
        <CommandPalette
          open={false}
          query=""
          onQueryChange={() => {}}
          results={[]}
          onClose={() => {}}
        />,
      );
    });
    expect(el.innerHTML).toBe('');
    act(() => root.unmount());
    el.remove();
  });
});
