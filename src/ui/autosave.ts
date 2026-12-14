// Automatic copy of the current project in the browser storage (decision E7).
// Written for zik-wistle-planner, created 2026-12-14. License: GPL-3.0-or-later.
//
// The storage is injected, so that this runs without a browser. Every failure (storage absent,
// full or forbidden, unreadable content, input in progress that cannot be serialized) is
// swallowed: the autosave is a convenience and never breaks the interface.

import { parseProject, serializeProject, type Project } from '../engine/design/project.ts';

export const AUTOSAVE_KEY = 'zik-wistle-planner.autosave';

/** localStorage of the page, or null where it is absent or forbidden. */
export function browserStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** The kept project, or null when there is none or it cannot be read. */
export function readAutosave(storage: Storage | null): Project | null {
  try {
    const text = storage?.getItem(AUTOSAVE_KEY);
    return text == null ? null : parseProject(text);
  } catch {
    return null;
  }
}

/** Keeps the project. On failure the previously kept one stays. */
export function writeAutosave(storage: Storage | null, project: Project): void {
  try {
    storage?.setItem(AUTOSAVE_KEY, serializeProject(project));
  } catch {
    // Nothing to do, see the header.
  }
}

export interface Autosave {
  /** Project found at startup, read once before anything is written. */
  readonly saved: Project | null;
  /** To be called with the current state each time it may have changed. */
  update: (current: () => Project) => void;
}

/**
 * Nothing is written while the state is still the startup one, so that reloading the page does
 * not overwrite the kept project. After the first difference every state is written, the
 * startup one included.
 */
export function createAutosave(storage: Storage | null, startup: Project): Autosave {
  const saved = readAutosave(storage);
  const initial = serializeProject(startup);
  let changed = false;
  return {
    saved,
    update(current) {
      try {
        const project = current();
        changed ||= serializeProject(project) !== initial;
        if (changed) writeAutosave(storage, project);
      } catch {
        // Input in progress that cannot be serialized: not written.
      }
    },
  };
}
