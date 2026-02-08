import { useEffect, useCallback } from 'react';

interface KeyboardShortcut {
    key: string;
    ctrl?: boolean;
    shift?: boolean;
    alt?: boolean;
    handler: () => void;
    description?: string;
}

/**
 * Hook for global keyboard shortcuts
 * Usage: useKeyboardShortcuts([
 *   { key: 'k', ctrl: true, handler: () => focusSearch() },
 *   { key: 'n', ctrl: true, handler: () => newChat() },
 * ])
 */
export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]) {
    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        // Don't trigger shortcuts when typing in inputs
        const target = event.target as HTMLElement;
        const isInput = target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable;

        for (const shortcut of shortcuts) {
            const ctrlMatch = shortcut.ctrl ? (event.ctrlKey || event.metaKey) : !event.ctrlKey && !event.metaKey;
            const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;
            const altMatch = shortcut.alt ? event.altKey : !event.altKey;
            const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase();

            if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
                // Allow Escape in inputs
                if (isInput && shortcut.key.toLowerCase() !== 'escape') {
                    continue;
                }
                event.preventDefault();
                shortcut.handler();
                return;
            }
        }
    }, [shortcuts]);

    useEffect(() => {
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [handleKeyDown]);
}

/**
 * Default app shortcuts
 */
export const APP_SHORTCUTS = {
    FOCUS_SEARCH: { key: 'k', ctrl: true, description: 'Focus chat input' },
    NEW_CHAT: { key: 'n', ctrl: true, description: 'New chat' },
    UPLOAD: { key: 'u', ctrl: true, description: 'Upload file' },
    ESCAPE: { key: 'Escape', description: 'Close modal' },
    EXPORT: { key: 'e', ctrl: true, shift: true, description: 'Export chat' },
};
