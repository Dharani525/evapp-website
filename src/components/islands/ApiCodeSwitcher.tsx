import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

type Mode = 'single' | 'batch' | 'bulk';
type Lang = 'curl' | 'python' | 'node';

const SNIPPETS: Record<Mode, Record<Lang, string>> = {
  single: {
    curl: `curl -X POST https://evapp.syfer25.com/api/v1/verify/single \\
  -H "X-API-Key: YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"email": "alex@acme-corp.com"}'`,
    python: `import requests

resp = requests.post(
    "https://evapp.syfer25.com/api/v1/verify/single",
    headers={"X-API-Key": "YOUR_API_KEY"},
    json={"email": "alex@acme-corp.com"},
    timeout=15,
)
print(resp.json())`,
    node: `const res = await fetch("https://evapp.syfer25.com/api/v1/verify/single", {
  method: "POST",
  headers: {
    "X-API-Key": "YOUR_API_KEY",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ email: "alex@acme-corp.com" }),
});
const data = await res.json();
console.log(data);`,
  },
  batch: {
    curl: `curl -X POST https://evapp.syfer25.com/api/v1/verify/batch \\
  -H "X-API-Key: YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"emails": ["alex@acme-corp.com", "billing@partner.io"]}'`,
    python: `import requests

resp = requests.post(
    "https://evapp.syfer25.com/api/v1/verify/batch",
    headers={"X-API-Key": "YOUR_API_KEY"},
    json={"emails": ["alex@acme-corp.com", "billing@partner.io"]},
    timeout=20,
)
print(resp.json())`,
    node: `const res = await fetch("https://evapp.syfer25.com/api/v1/verify/batch", {
  method: "POST",
  headers: {
    "X-API-Key": "YOUR_API_KEY",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    emails: ["alex@acme-corp.com", "billing@partner.io"],
  }),
});
console.log(await res.json());`,
  },
  bulk: {
    curl: `curl -X POST https://evapp.syfer25.com/api/v1/verify/bulk \\
  -H "X-API-Key: YOUR_API_KEY" \\
  -F "file=@contacts.csv"`,
    python: `import requests

with open("contacts.csv", "rb") as f:
    resp = requests.post(
        "https://evapp.syfer25.com/api/v1/verify/bulk",
        headers={"X-API-Key": "YOUR_API_KEY"},
        files={"file": f},
        timeout=60,
    )
print(resp.json())`,
    node: `import fs from "node:fs";

const form = new FormData();
form.append("file", new Blob([fs.readFileSync("contacts.csv")]), "contacts.csv");

const res = await fetch("https://evapp.syfer25.com/api/v1/verify/bulk", {
  method: "POST",
  headers: { "X-API-Key": "YOUR_API_KEY" },
  body: form,
});
console.log(await res.json());`,
  },
};

export default function ApiCodeSwitcher() {
  const [mode, setMode] = useState<Mode>('single');
  const [lang, setLang] = useState<Lang>('curl');
  const [copied, setCopied] = useState(false);

  const code = SNIPPETS[mode][lang];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <div className="corp-code-panel overflow-hidden rounded-xl">
      <div className="flex flex-col gap-3 border-b border-slate-700/80 bg-[#081322] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="inline-flex rounded-lg bg-slate-900/90 p-1">
          {([
            ['single', 'Single Lookup'],
            ['batch', 'Batch JSON'],
            ['bulk', 'Bulk CSV'],
          ] as [Mode, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                mode === key
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <div className="flex items-center gap-1">
            {([
              ['curl', 'cURL'],
              ['python', 'Python'],
              ['node', 'Node.js'],
            ] as [Lang, string][]).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLang(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  lang === key
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-slate-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}
