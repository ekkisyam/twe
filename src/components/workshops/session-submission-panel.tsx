import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  MessageSquareText,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  formatSubmissionStatusLabel,
  SELF_CHECK_COMPONENTS,
  type WorkshopEnrollmentStatus,
  type WorkshopSubmissionStatus,
} from '@/lib/workshop-classroom';
import { submitWorkshopCheckpoint } from '@/server/workshop-classroom.fn';

interface ExistingSubmission {
  id: string;
  submissionUrl: string;
  ciRunUrl: string | null;
  notes: string | null;
  checklistLocalGreen: boolean;
  checklistNoBadWaits: boolean;
  checklistNoSecrets: boolean;
  selfCheckJson: Record<string, string> | null;
  status: WorkshopSubmissionStatus;
  mentorFeedback: string | null;
  reviewedAt: number | null;
  updatedAt: number;
}

interface SessionSubmissionPanelProps {
  cohortSlug: string;
  sessionSlug: string;
  sessionNumber?: number;
  assignmentTitle: string | null;
  assignmentMarkdown: string | null;
  requiresCiUrl: boolean;
  requiresSelfCheck: boolean;
  enrollmentStatus: WorkshopEnrollmentStatus | null;
  isAdminPreview: boolean;
  defaultRepoUrl: string | null;
  existingSubmission: ExistingSubmission | null;
}

function getStatusBadgeClass(status: WorkshopSubmissionStatus): string {
  switch (status) {
    case 'REVIEWED':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
    case 'NEEDS_REVISION':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300';
    case 'SUBMITTED':
      return 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300';
  }
}

export function SessionSubmissionPanel({
  cohortSlug,
  sessionSlug,
  sessionNumber = 1,
  assignmentTitle,
  assignmentMarkdown,
  requiresCiUrl,
  requiresSelfCheck,
  enrollmentStatus,
  isAdminPreview,
  defaultRepoUrl,
  existingSubmission,
}: SessionSubmissionPanelProps) {
  const queryClient = useQueryClient();
  const [submissionUrl, setSubmissionUrl] = useState(
    existingSubmission?.submissionUrl ?? defaultRepoUrl ?? '',
  );
  const [ciRunUrl, setCiRunUrl] = useState(existingSubmission?.ciRunUrl ?? '');
  const [notes, setNotes] = useState(existingSubmission?.notes ?? '');
  const [checkGreen, setCheckGreen] = useState(
    existingSubmission?.checklistLocalGreen ?? false,
  );
  const [checkNoWaits, setCheckNoWaits] = useState(
    existingSubmission?.checklistNoBadWaits ?? false,
  );
  const [checkNoSecrets, setCheckNoSecrets] = useState(
    existingSubmission?.checklistNoSecrets ?? false,
  );
  const [selfCheck, setSelfCheck] = useState<Record<string, string>>(
    existingSubmission?.selfCheckJson ?? {},
  );

  const showPrChecklist = sessionNumber > 0;
  const canSubmit =
    enrollmentStatus === 'ACTIVE' || enrollmentStatus === 'GRADUATED';

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await submitWorkshopCheckpoint({
        data: {
          cohortSlug,
          sessionSlug,
          submissionUrl: submissionUrl.trim(),
          ciRunUrl: ciRunUrl.trim() || null,
          notes: notes.trim() || null,
          checklistLocalGreen: checkGreen,
          checklistNoBadWaits: checkNoWaits,
          checklistNoSecrets: checkNoSecrets,
          selfCheckJson: requiresSelfCheck ? selfCheck : null,
        },
      });
      if (!res.success) {
        throw new Error(res.error);
      }
      return res;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['workshop-session', cohortSlug, sessionSlug],
        }),
        queryClient.invalidateQueries({
          queryKey: ['workshop-classroom', cohortSlug],
        }),
      ]);
      toast.success('Checkpoint / PR berhasil dikirim!');
    },
    onError: (err) => {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan pengumpulan checkpoint.',
      );
    },
  });

  return (
    <section
      aria-labelledby="session-assignment-title"
      className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--soft-border)] pb-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--brand-orange-text)]">
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Tugas &amp; Checkpoint PR
          </p>
          <h2
            id="session-assignment-title"
            className="mt-1.5 text-xl font-semibold tracking-[-0.025em] text-[var(--graphite)]"
          >
            {assignmentTitle || 'Kirim Link PR / Repository'}
          </h2>
        </div>

        {existingSubmission && (
          <Badge
            variant="outline"
            className={getStatusBadgeClass(existingSubmission.status)}
          >
            {existingSubmission.status === 'REVIEWED' && (
              <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
            )}
            {formatSubmissionStatusLabel(existingSubmission.status)}
          </Badge>
        )}
      </div>

      {assignmentMarkdown && (
        <div className="mt-4 rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-4">
          <MarkdownRenderer
            content={assignmentMarkdown}
            className="prose-sm max-w-none"
          />
        </div>
      )}

      {existingSubmission?.mentorFeedback && (
        <div className="mt-4 rounded-lg border border-[var(--brand-orange)]/30 bg-[var(--orange-tint)]/60 p-4">
          <p className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--brand-orange-text)]">
            <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
            Feedback Mentor
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--graphite)]">
            {existingSubmission.mentorFeedback}
          </p>
        </div>
      )}

      {!canSubmit ? (
        <div className="mt-5 rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-4 text-sm text-[var(--muted-graphite)]">
          {isAdminPreview && !enrollmentStatus ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>
                Kamu sedang melihat sebagai <strong>Admin Preview</strong>.
                Review PR peserta dilakukan melalui panel Admin.
              </span>
              <Button variant="outline" size="sm" asChild>
                <Link
                  to="/admin/workshops/$cohortSlug"
                  params={{ cohortSlug }}
                >
                  Buka Panel Admin
                </Link>
              </Button>
            </div>
          ) : (
            <p>
              Status kamu saat ini <strong>Observer</strong>. Kamu tetap bebas
              mempelajari materi dan menonton rekaman sesi, namun pengiriman PR
              sementara dinonaktifkan.
            </p>
          )}
        </div>
      ) : (
        <form
          className="mt-5 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="checkpoint-url">
              {sessionNumber === 0
                ? 'Link Repository GitHub *'
                : sessionNumber <= 2
                  ? 'Link Commit / Repo GitHub *'
                  : 'Link Pull Request / Repo GitHub *'}
            </Label>
            <Input
              id="checkpoint-url"
              type="url"
              required
              value={submissionUrl}
              onChange={(e) => setSubmissionUrl(e.target.value)}
              placeholder={
                sessionNumber === 0
                  ? 'https://github.com/username/space-booking-playwright-e2e'
                  : sessionNumber <= 2
                    ? 'https://github.com/username/space-booking-playwright-e2e/commit/...'
                    : 'https://github.com/username/space-booking-playwright-e2e/pull/1'
              }
            />
            {existingSubmission?.submissionUrl && (
              <a
                href={existingSubmission.submissionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-[var(--brand-orange-text)] hover:underline"
              >
                Lihat submission terakhir
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>

          {requiresCiUrl && (
            <div className="space-y-1.5">
              <Label htmlFor="ci-run-url">
                Link Run GitHub Actions CI (Hijau) *
              </Label>
              <Input
                id="ci-run-url"
                type="url"
                required
                value={ciRunUrl}
                onChange={(e) => setCiRunUrl(e.target.value)}
                placeholder="https://github.com/username/repo/actions/runs/123456"
              />
            </div>
          )}

          {showPrChecklist && (
            <div className="space-y-2 rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-4">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--graphite)]">
                PR Checklist 3 Baris
              </p>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--graphite)]">
                <input
                  type="checkbox"
                  checked={checkGreen}
                  onChange={(e) => setCheckGreen(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--brand-orange-deep)]"
                />
                <span>
                  Semua test yang ditambahkan/diubah sudah hijau di lokal.
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--graphite)]">
                <input
                  type="checkbox"
                  checked={checkNoWaits}
                  onChange={(e) => setCheckNoWaits(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--brand-orange-deep)]"
                />
                <span>
                  Tidak ada <code>waitForTimeout</code> atau selector XPath/CSS
                  rapuh tanpa alasan jelas.
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[var(--graphite)]">
                <input
                  type="checkbox"
                  checked={checkNoSecrets}
                  onChange={(e) => setCheckNoSecrets(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--brand-orange-deep)]"
                />
                <span>
                  Tidak ada secret/kredensial (<code>.env</code>, token JWT,
                  password asli) ikut ter-commit.
                </span>
              </label>
            </div>
          )}

          {requiresSelfCheck && (
            <div className="space-y-4 rounded-lg border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-4">
              <div>
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--graphite)]">
                  Self-Check 5 Core Components (Demo Day)
                </p>
                <p className="mt-1 text-xs text-[var(--muted-graphite)]">
                  Tulis pemahaman singkatmu sendiri untuk persiapan comprehension
                  check di Sesi 6.
                </p>
              </div>
              {SELF_CHECK_COMPONENTS.map((item) => (
                <div key={item.key} className="space-y-1">
                  <Label htmlFor={`self-check-${item.key}`}>
                    {item.label} *
                  </Label>
                  <p className="text-xs text-[var(--muted-graphite)]">
                    {item.prompt}
                  </p>
                  <Textarea
                    id={`self-check-${item.key}`}
                    required
                    rows={2}
                    value={selfCheck[item.key] ?? ''}
                    onChange={(e) =>
                      setSelfCheck((prev) => ({
                        ...prev,
                        [item.key]: e.target.value,
                      }))
                    }
                    className="bg-[var(--paper-surface)]"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="submission-notes">
              Catatan Tambahan untuk Mentor (opsional)
            </Label>
            <Textarea
              id="submission-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                sessionNumber === 5
                  ? 'Tulis 3 path file andalan untuk Demo Day, ringkasan temuan audit AI free tier, atau kendala yang ditemui...'
                  : 'Contoh: output ringkasan test lokal, kendala yang ditemui, atau pertanyaan saat review...'
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--muted-graphite)]">
              {existingSubmission
                ? `Terakhir dikirim: ${new Date(existingSubmission.updatedAt).toLocaleString('id-ID')}`
                : 'Kamu bisa memperbarui link PR kapan saja sebelum direview.'}
            </p>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="bg-[var(--brand-orange-deep)] text-white hover:bg-[#9c3618]"
            >
              <Send className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {mutation.isPending
                ? 'Mengirim...'
                : existingSubmission
                  ? 'Perbarui Pengumpulan'
                  : 'Kirim Checkpoint / PR'}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
