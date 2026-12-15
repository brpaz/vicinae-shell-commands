import { createJsonStore } from '@brpaz/vicinae-utils';
import { LocalStorage } from '@vicinae/api';
import type { ShellCommand } from './types';

const commandsStore = createJsonStore<ShellCommand[]>(
  LocalStorage,
  'shell-commands',
  []
);
const variableHistoryStore = createJsonStore<Record<string, string>>(
  LocalStorage,
  'variable-history',
  {}
);
/** Shell commands the user has allowed to run to fill in variable options. */
const approvedOptionCommandsStore = createJsonStore<string[]>(
  LocalStorage,
  'approved-option-commands',
  []
);

export const getAllCommands = () => commandsStore.get();

export async function saveCommand(command: ShellCommand): Promise<void> {
  await commandsStore.update((commands) => {
    const existingIndex = commands.findIndex((c) => c.id === command.id);
    if (existingIndex >= 0) {
      commands[existingIndex] = command;
    } else {
      commands.push(command);
    }
    return commands;
  });
}

export async function deleteCommand(id: string): Promise<void> {
  await commandsStore.update((commands) => commands.filter((c) => c.id !== id));
}

export async function recordUse(id: string): Promise<void> {
  await commandsStore.update((commands) => {
    const command = commands.find((c) => c.id === id);
    if (command) {
      // Commands used before use counts were tracked count as a single use.
      const previousUses = command.useCount ?? (command.lastUsed ? 1 : 0);
      command.useCount = previousUses + 1;
      command.lastUsed = Date.now();
    }
    return commands;
  });
}

export const getVariableHistory = () => variableHistoryStore.get();

export async function saveVariableHistory(
  values: Record<string, string>
): Promise<void> {
  if (Object.keys(values).length === 0) {
    return;
  }
  await variableHistoryStore.update((history) => ({ ...history, ...values }));
}

export async function togglePin(id: string): Promise<void> {
  await commandsStore.update((commands) => {
    const command = commands.find((c) => c.id === id);
    if (command) {
      command.isPinned = !command.isPinned;
    }
    return commands;
  });
}

export async function getApprovedOptionCommands(): Promise<Set<string>> {
  return new Set(await approvedOptionCommandsStore.get());
}

export async function approveOptionCommands(commands: string[]): Promise<void> {
  await approvedOptionCommandsStore.update((approved) => [
    ...new Set([...approved, ...commands]),
  ]);
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export async function exportCommands(): Promise<string> {
  const commands = await getAllCommands();
  return JSON.stringify(commands, null, 2);
}

export async function importCommands(
  jsonData: string,
  mode: 'merge' | 'replace'
): Promise<{ imported: number; skipped: number }> {
  const existingCommands = await getAllCommands();
  const importedCommands = JSON.parse(jsonData) as ShellCommand[];

  if (mode === 'replace') {
    await commandsStore.set(importedCommands);
    return { imported: importedCommands.length, skipped: 0 };
  }

  // Merge mode: add new commands, skip duplicates (by id)
  const existingIds = new Set(existingCommands.map((c) => c.id));
  let skipped = 0;
  let imported = 0;

  for (const cmd of importedCommands) {
    if (existingIds.has(cmd.id)) {
      skipped++;
    } else {
      existingCommands.push(cmd);
      imported++;
    }
  }

  await commandsStore.set(existingCommands);
  return { imported, skipped };
}
