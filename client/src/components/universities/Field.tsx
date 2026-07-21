export function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm text-slate-800">{value || value === 0 ? value : "—"}</p>
    </div>
  );
}

function normalizeUrl(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

/** Same as Field, but renders the value as a clickable link that opens in a new tab. */
export function LinkField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-400">{label}</p>
      {value ? (
        <a
          href={normalizeUrl(value)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-0.5 block truncate text-sm text-[var(--color-primary)] hover:underline"
        >
          {value}
        </a>
      ) : (
        <p className="mt-0.5 text-sm text-slate-800">—</p>
      )}
    </div>
  );
}
