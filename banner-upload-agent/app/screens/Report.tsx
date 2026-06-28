'use client';

import { useWizardStore } from '../state/wizardStore';

export function Report() {
  const { report, reset } = useWizardStore();
  if (!report) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-12">
      <div>
        <h1 className="text-xl font-semibold">Final report (dry run)</h1>
        <p className="mt-1 text-sm text-muted">
          Everything below is simulated — no monday item and no SharePoint file referenced here
          actually exist.
        </p>
      </div>

      <div
        className={`rounded-lg border p-4 text-sm ${
          report.success ? 'border-success/40 bg-success/10' : 'border-danger/40 bg-danger/10'
        }`}
      >
        {report.success ? 'Dry run completed successfully.' : 'Dry run completed with errors.'}
      </div>

      <div className="space-y-2 rounded-lg border border-border bg-panel p-4 text-sm">
        <div>
          <span className="text-muted">monday item (simulated): </span>
          <span className="font-mono text-accent">{report.mondayItemUrl}</span>
        </div>
        <div>
          <span className="text-muted">SharePoint folder (simulated): </span>
          <span className="font-mono text-accent">{report.sharepointFolderUrl}</span>
        </div>
        <div>
          <span className="text-muted">Base name: </span>
          <span className="font-mono">{report.baseName}</span>
        </div>
      </div>

      <table className="w-full border-collapse overflow-hidden rounded-lg border border-border text-sm">
        <thead className="bg-panel text-left text-muted">
          <tr>
            <th className="px-3 py-2">File</th>
            <th className="px-3 py-2">Destination</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Simulated link</th>
          </tr>
        </thead>
        <tbody>
          {report.files.map((file) => (
            <tr key={file.newName} className="border-t border-border">
              <td className="px-3 py-2 font-mono">{file.newName}</td>
              <td className="px-3 py-2 capitalize">{file.destination}</td>
              <td className={file.status === 'simulated-success' ? 'px-3 py-2 text-success' : 'px-3 py-2 text-danger'}>
                {file.status}
              </td>
              <td className="px-3 py-2 font-mono text-xs text-muted">{file.remoteUrl || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {report.errors.length > 0 && (
        <div className="space-y-1 rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
          {report.errors.map((err) => (
            <div key={err}>{err}</div>
          ))}
        </div>
      )}

      <button
        onClick={reset}
        className="rounded-lg border border-border bg-panel px-4 py-2 text-sm font-medium hover:border-accent"
      >
        Start a new run
      </button>
    </div>
  );
}
