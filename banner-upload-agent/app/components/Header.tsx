import Image from 'next/image';
import { ModeBadge } from './ModeBadge';

interface HeaderProps {
  runId?: string | null;
}

export function Header({ runId }: HeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-border bg-panel px-6 py-3">
      <div className="flex items-center gap-3">
        <Image src="/logo.svg" alt="Silver Social Games" width={160} height={32} priority />
        <span className="text-sm text-muted">Banner Upload Agent</span>
      </div>
      <div className="flex items-center gap-3">
        {runId && <span className="font-mono text-xs text-muted">run: {runId.slice(0, 8)}</span>}
        <ModeBadge />
      </div>
    </header>
  );
}
