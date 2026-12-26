import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  GitBranch,
  Terminal,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { updateMyWorkshopRepo } from '@/server/workshop-classroom.fn';

interface SandboxSetupCardProps {
  cohortSlug: string;
  sandboxId: string | null;
  githubRepoUrl: string | null;
  sutUrl: string | null;
  sutDocsUrl: string | null;
  referenceRepoUrl: string | null;
  canEditRepo: boolean;
}

export function SandboxSetupCard({
  cohortSlug,
  sandboxId,
  githubRepoUrl,
  sutUrl,
  sutDocsUrl,
  referenceRepoUrl,
  canEditRepo,
}: SandboxSetupCardProps) {
  const queryClient = useQueryClient();
  const [copiedKey, setCopiedKey] = useState<'id' | 'env' | 'config' | null>(
    null,
  );
  const [configStage, setConfigStage] = useState<'early' | 'multi'>('early');
  const [showSnippets, setShowSnippets] = useState(false);
  const [repoInput, setRepoInput] = useState(githubRepoUrl ?? '');

  const effectiveSandbox = sandboxId || 'batch1-<nama>';
  const effectiveSut = sutUrl || 'https://labs.testingwithekki.com';

  const envSnippet = `BASE_URL=${effectiveSut}
SANDBOX_ID=${effectiveSandbox}
MEMBER1_EMAIL=member1@twe.test
MEMBER1_PASSWORD=Password123!
MEMBER2_EMAIL=member2@twe.test
MEMBER2_PASSWORD=Password123!
APPROVER_EMAIL=approver@twe.test
APPROVER_PASSWORD=Password123!`;

  const configSnippetEarly = `import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  reporter: [['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL || '${effectiveSut}',
    extraHTTPHeaders: {
      'X-Sandbox-Id': process.env.SANDBOX_ID || '${effectiveSandbox}',
    },
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});`;

  const configSnippetMulti = `import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || '${effectiveSut}';
const SANDBOX_ID = process.env.SANDBOX_ID || '${effectiveSandbox}';

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'api',
      testMatch: /tests\\/api\\/.*\\.spec\\.ts/,
      use: {
        extraHTTPHeaders: { 'X-Sandbox-Id': SANDBOX_ID },
      },
    },
    {
      name: 'chromium',
      testMatch: /tests\\/web\\/.*\\.spec\\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        extraHTTPHeaders: { 'X-Sandbox-Id': SANDBOX_ID },
      },
    },
  ],
});`;

  const activeConfigSnippet =
    configStage === 'early' ? configSnippetEarly : configSnippetMulti;

  const repoMutation = useMutation({
    mutationFn: async (nextRepoUrl: string) => {
      const res = await updateMyWorkshopRepo({
        data: {
          cohortSlug,
          githubRepoUrl: nextRepoUrl.trim() || null,
        },
      });
      if (!res.success) {
        throw new Error(res.error);
      }
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['workshop-classroom', cohortSlug],
      });
      toast.success('Link repository GitHub disimpan.');
    },
    onError: (err) => {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan link repository.',
      );
    },
  });

  async function copyText(text: string, key: 'id' | 'env' | 'config') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success('Disalin ke clipboard.');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.error('Tidak bisa menyalin otomatis.');
    }
  }

  return (
    <section
      aria-labelledby="sandbox-setup-title"
      className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--brand-orange-text)]">
            Setup Pribadi &amp; Isolasi Data
          </p>
          <h2
            id="sandbox-setup-title"
            className="text-xl font-semibold tracking-[-0.025em] text-[var(--graphite)]"
          >
            Sandbox ID &amp; Repo Latihanmu
          </h2>
          <p className="max-w-2xl text-sm leading-6 text-[var(--muted-graphite)]">
            Gunakan header <code className="font-mono text-xs">X-Sandbox-Id</code>{' '}
            ini di <code className="font-mono text-xs">playwright.config.ts</code>{' '}
            dan custom fixture agar data latihanmu tidak bertabrakan dengan peserta lain.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {sutUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={sutUrl} target="_blank" rel="noopener noreferrer">
                Buka SUT Labs
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
          )}
          {sutDocsUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={sutDocsUrl} target="_blank" rel="noopener noreferrer">
                Swagger /docs
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
          )}
          {referenceRepoUrl && (
            <Button variant="outline" size="sm" asChild>
              <a
                href={referenceRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <GitBranch className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Reference Repo
              </a>
            </Button>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-graphite)]">
            X-Sandbox-Id Kamu
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="rounded bg-[#171918] px-3 py-1.5 font-mono text-sm text-[#7ce3c1]">
              {sandboxId || 'Belum ditetapkan mentor'}
            </code>
            {sandboxId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void copyText(sandboxId, 'id')}
              >
                {copiedKey === 'id' ? (
                  <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                )}
                Salin
              </Button>
            )}
          </div>
          <p className="mt-2 text-xs text-[var(--muted-graphite)]">
            Akun demo SUT: <code className="font-mono">member1@twe.test</code>,{' '}
            <code className="font-mono">member2@twe.test</code>,{' '}
            <code className="font-mono">approver@twe.test</code> (password:{' '}
            <code className="font-mono">Password123!</code>).
          </p>
          <p className="mt-1 text-xs text-[var(--muted-graphite)]">
            Otomatis ter-inject ke Web UI Chromium &amp; API saat dijalankan lewat
            Playwright; klik manual di Chrome biasa memakai sandbox demo{' '}
            <code className="font-mono">default</code>.
          </p>
        </div>

        <div className="rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-4">
          <Label
            htmlFor="student-repo-url"
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted-graphite)]"
          >
            Link Repo GitHub Pribadi
          </Label>
          {canEditRepo ? (
            <form
              className="mt-2 flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                repoMutation.mutate(repoInput);
              }}
            >
              <Input
                id="student-repo-url"
                type="url"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="https://github.com/username/space-booking-playwright-e2e"
                className="bg-[var(--paper-surface)]"
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                disabled={repoMutation.isPending}
                className="shrink-0"
              >
                {repoMutation.isPending ? 'Menyimpan...' : 'Simpan Repo'}
              </Button>
            </form>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted-graphite)]">
              {githubRepoUrl ? (
                <a
                  href={githubRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--brand-orange-text)] underline-offset-4 hover:underline"
                >
                  {githubRepoUrl}
                </a>
              ) : (
                'Belum ada repo (mode preview admin).'
              )}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4">
        <button
          type="button"
          onClick={() => setShowSnippets((prev) => !prev)}
          className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[var(--brand-orange-text)] hover:underline"
        >
          <Terminal className="h-4 w-4" aria-hidden="true" />
          {showSnippets
            ? 'Sembunyikan snippet .env & playwright.config.ts'
            : 'Lihat snippet .env & playwright.config.ts'}
          {showSnippets ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {showSnippets && (
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <div className="overflow-hidden rounded-lg border border-[#393c38] bg-[#171918] text-[#f2f1ec]">
              <div className="flex items-center justify-between border-b border-[#393c38] px-3 py-2">
                <span className="font-mono text-[11px] text-[#c9c7bf]">.env</span>
                <button
                  type="button"
                  onClick={() => void copyText(envSnippet, 'env')}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[10px] text-[#7ce3c1] hover:bg-white/10"
                >
                  {copiedKey === 'env' ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  Salin
                </button>
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-5">
                {envSnippet}
              </pre>
              <p className="border-t border-[#393c38] px-3 py-2 text-[11px] leading-5 text-[#c9c7bf]">
                Dipakai mulai Sesi 4. Buat file{' '}
                <code className="font-mono text-[#7ce3c1]">.env</code> langsung
                di VS Code (bukan Notepad/Explorer) dan tambahkan{' '}
                <code className="font-mono text-[#7ce3c1]">.env</code> ke{' '}
                <code className="font-mono text-[#7ce3c1]">.gitignore</code>{' '}
                sebelum <code className="font-mono">git add .</code>.
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#393c38] bg-[#171918] text-[#f2f1ec]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#393c38] px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#c9c7bf]">
                    playwright.config.ts
                  </span>
                  <div
                    role="tablist"
                    aria-label="Pilih versi konfigurasi Playwright"
                    className="inline-flex rounded border border-[#393c38] bg-[#111312] p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={configStage === 'early'}
                      onClick={() => setConfigStage('early')}
                      className={`rounded px-2 py-0.5 font-mono text-[10px] transition-colors ${
                        configStage === 'early'
                          ? 'bg-[#2a2d29] text-[#7ce3c1]'
                          : 'text-[#c9c7bf] hover:text-white'
                      }`}
                    >
                      Sesi 1–3
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={configStage === 'multi'}
                      onClick={() => setConfigStage('multi')}
                      className={`rounded px-2 py-0.5 font-mono text-[10px] transition-colors ${
                        configStage === 'multi'
                          ? 'bg-[#2a2d29] text-[#7ce3c1]'
                          : 'text-[#c9c7bf] hover:text-white'
                      }`}
                    >
                      Sesi 4+
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(activeConfigSnippet, 'config')}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 font-mono text-[10px] text-[#7ce3c1] hover:bg-white/10"
                >
                  {copiedKey === 'config' ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  Salin
                </button>
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-5">
                {activeConfigSnippet}
              </pre>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
