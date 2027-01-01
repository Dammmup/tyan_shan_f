import type { ReactNode } from 'react';
import { SimpleGrid } from '@mantine/core';

/** Shared tile look for hub / submenu pages. */
export function AdminNavTile({
  label,
  color = '#1f6f5b',
  onClick,
}: {
  label: string;
  color?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="hub-tile" onClick={onClick} style={{ background: color }}>
      {label}
    </button>
  );
}

export function AdminNavTileGrid({ children }: { children: ReactNode }) {
  return (
    <SimpleGrid cols={2} spacing={10}>
      {children}
    </SimpleGrid>
  );
}
