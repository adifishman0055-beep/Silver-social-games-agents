import type { PlannedFile } from '../../shared/types';

interface PreviewTableProps {
  files: PlannedFile[];
}

export function PreviewTable({ files }: PreviewTableProps) {
  return (
    <table className="w-full border-collapse overflow-hidden rounded-lg border border-border text-sm">
      <thead className="bg-panel text-left text-muted">
        <tr>
          <th className="px-3 py-2">Kind</th>
          <th className="px-3 py-2">Original</th>
          <th className="px-3 py-2">New name</th>
          <th className="px-3 py-2">Destination</th>
          <th className="px-3 py-2">Size</th>
        </tr>
      </thead>
      <tbody>
        {files.map((file) => (
          <tr key={file.copyPath} className="border-t border-border">
            <td className="px-3 py-2 capitalize text-muted">{file.kind}</td>
            <td className="px-3 py-2">{file.originalName}</td>
            <td className="px-3 py-2 font-mono text-accent">{file.newName}</td>
            <td className="px-3 py-2 capitalize">{file.destination}</td>
            <td className="px-3 py-2 text-muted">{formatBytes(file.bytes)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
