import type { FileResult } from '../../shared/types';

interface ProgressLogProps {
  files: FileResult[];
}

export function ProgressLog({ files }: ProgressLogProps) {
  return (
    <ul className="space-y-1 rounded-lg border border-border bg-panel p-3 font-mono text-xs">
      {files.map((file) => (
        <li
          key={file.newName}
          className={file.status === 'simulated-success' ? 'text-success' : 'text-danger'}
        >
          [{file.status === 'simulated-success' ? 'OK' : 'FAIL'}] {file.originalName} -&gt;{' '}
          {file.newName} ({file.destination})
        </li>
      ))}
    </ul>
  );
}
