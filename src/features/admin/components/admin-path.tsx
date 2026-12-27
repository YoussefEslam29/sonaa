'use client';

import { createContext, useContext, type ReactNode } from 'react';

// The server hands the address to dashboard pages only, so it is in no file that a visitor can download.
export const AdminPath = createContext<string | null>(null);

export function AdminPathProvider({ base, children }: { base: string; children: ReactNode }) {
  return <AdminPath.Provider value={base}>{children}</AdminPath.Provider>;
}

export function useAdminHref(): (rest?: string) => string {
  const base = useContext(AdminPath);
  if (!base) throw new Error('No dashboard address here.');
  return (rest = '') => `${base}${rest}`;
}
