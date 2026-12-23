import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  formatResourceKindLabel,
  formatSessionStatusLabel,
  WORKSHOP_SESSION_STATUSES,
  type WorkshopResourceKind,
  type WorkshopSessionStatus,
} from '@/lib/workshop-classroom';
import {
  deleteAdminResource,
  deleteAdminSession,
  upsertAdminResource,
  upsertAdminSession,
} from '@/server/admin/workshops.fn';
import {
  WorkshopResourceDialog,
  type EditableWorkshopResource,
} from './workshop-resource-dialog';

export interface AdminSessionRecord {
  id: string;
  cohortId: string;
  slug: string;
  sessionNumber: number;
  title: string;
  summary: string | null;
  coreComponents: string | null;
  durationLabel: string | null;
  scheduleLabel: string | null;
  status: WorkshopSessionStatus;
  meetingUrl: string | null;
  checkpointBranch: string | null;
  contentMarkdown: string;
  assignmentTitle: string | null;
  assignmentMarkdown: string | null;
  assignmentEnabled: boolean;
  requiresCiUrl: boolean;
  requiresSelfCheck: boolean;
  practiceSlugs: string[];
}

export interface AdminResourceRecord {
  id: string;
  cohortId: string;
  sessionId: string | null;
  kind: WorkshopResourceKind;
  title: string;
  description: string | null;
  url: string;
  durationLabel: string | null;
  sortOrder: number;
  isVisible: boolean;
}

interface WorkshopSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cohortSlug: string;
  cohortId: string;
  initial: AdminSessionRecord | null;
  resources: AdminResourceRecord[];
  nextSessionNumber: number;
}

export function WorkshopSessionDialog({
  open,
  onOpenChange,
  cohortSlug,
  cohortId,
  initial,
  resources,
  nextSessionNumber,
}: WorkshopSessionDialogProps) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('info');
  const [slug, setSlug] = useState('');
  const [sessionNumber, setSessionNumber] = useState('0');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [coreComponents, setCoreComponents] = useState('');
  const [durationLabel, setDurationLabel] = useState('90 mnt');
  const [scheduleLabel, setScheduleLabel] = useState('');
  const [status, setStatus] = useState<WorkshopSessionStatus>('LOCKED');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [checkpointBranch, setCheckpointBranch] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [previewMarkdown, setPreviewMarkdown] = useState(false);
  const [assignmentEnabled, setAssignmentEnabled] = useState(true);
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentMarkdown, setAssignmentMarkdown] = useState('');
  const [requiresCiUrl, setRequiresCiUrl] = useState(false);
  const [requiresSelfCheck, setRequiresSelfCheck] = useState(false);
  const [practiceSlugsInput, setPracticeSlugsInput] = useState('');

  const [resourceDialogOpen, setResourceDialogOpen] = useState(false);
  const [editingResource, setEditingResource] =
    useState<EditableWorkshopResource | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab('info');
    setPreviewMarkdown(false);
    setSlug(initial?.slug ?? `sesi-${nextSessionNumber}`);
    setSessionNumber(String(initial?.sessionNumber ?? nextSessionNumber));
    setTitle(initial?.title ?? '');
    setSummary(initial?.summary ?? '');
    setCoreComponents(initial?.coreComponents ?? '');
    setDurationLabel(initial?.durationLabel ?? '90 mnt');
    setScheduleLabel(initial?.scheduleLabel ?? '');
    setStatus(initial?.status ?? 'LOCKED');
    setMeetingUrl(initial?.meetingUrl ?? '');
    setCheckpointBranch(initial?.checkpointBranch ?? '');
    setContentMarkdown(initial?.contentMarkdown ?? '');
    setAssignmentEnabled(initial?.assignmentEnabled ?? true);
    setAssignmentTitle(initial?.assignmentTitle ?? '');
    setAssignmentMarkdown(initial?.assignmentMarkdown ?? '');
    setRequiresCiUrl(initial?.requiresCiUrl ?? false);
    setRequiresSelfCheck(initial?.requiresSelfCheck ?? false);
    setPracticeSlugsInput((initial?.practiceSlugs ?? []).join(', '));
  }, [open, initial, nextSessionNumber]);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: ['admin-workshop-cohort', cohortSlug],
    });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const slugs = practiceSlugsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await upsertAdminSession({
        data: {
          ...(initial?.id ? { id: initial.id } : {}),
          cohortId,
          slug: slug.trim(),
          sessionNumber: Number.parseInt(sessionNumber, 10) || 0,
          title: title.trim(),
          summary: summary.trim() || null,
          coreComponents: coreComponents.trim() || null,
          durationLabel: durationLabel.trim() || null,
          scheduleLabel: scheduleLabel.trim() || null,
          status,
          meetingUrl: meetingUrl.trim() || null,
          checkpointBranch: checkpointBranch.trim() || null,
          contentMarkdown,
          assignmentTitle: assignmentTitle.trim() || null,
          assignmentMarkdown: assignmentMarkdown.trim() || null,
          assignmentEnabled,
          requiresCiUrl,
          requiresSelfCheck,
          practiceSlugs: slugs,
        },
      });
      if (!res.success) throw new Error(res.error);
      return res;
    },
    onSuccess: async () => {
      await invalidate();
      toast.success(initial?.id ? 'Sesi diperbarui.' : 'Sesi ditambahkan.');
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan sesi.');
    },
  });

  const deleteSessionMutation = useMutation({
    mutationFn: async () => {
      if (!initial?.id) return;
      const res = await deleteAdminSession({ data: { id: initial.id } });
      if (!res.success) throw new Error(res.error);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success('Sesi dihapus.');
      onOpenChange(false);
    },
    onError: () => {
      toast.error('Gagal menghapus sesi.');
    },
  });

  const toggleResourceVisibility = useMutation({
    mutationFn: async (resource: AdminResourceRecord) => {
      const res = await upsertAdminResource({
        data: {
          id: resource.id,
          cohortId: resource.cohortId,
          sessionId: resource.sessionId,
          kind: resource.kind,
          title: resource.title,
          description: resource.description,
          url: resource.url,
          durationLabel: resource.durationLabel,
          sortOrder: resource.sortOrder,
          isVisible: !resource.isVisible,
        },
      });
      if (!res.success) throw new Error(res.error);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success('Visibilitas resource diperbarui.');
    },
    onError: () => {
      toast.error('Gagal memperbarui visibilitas.');
    },
  });

  const removeResourceMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteAdminResource({ data: { id } });
      if (!res.success) throw new Error(res.error);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success('Resource dihapus.');
    },
    onError: () => {
      toast.error('Gagal menghapus resource.');
    },
  });

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[820px]">
          <DialogHeader>
            <DialogTitle>
              {initial ? `Edit Sesi ${initial.sessionNumber}: ${initial.title}` : 'Tambah Sesi Baru'}
            </DialogTitle>
            <DialogDescription>
              Atur jadwal, status rilis, video persiapan, rekaman live, handout
              Markdown, dan tugas PR.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="info">Info</TabsTrigger>
              <TabsTrigger value="videos" disabled={!initial}>
                Video &amp; Link ({resources.length})
              </TabsTrigger>
              <TabsTrigger value="content">Handout</TabsTrigger>
              <TabsTrigger value="assignment">Tugas / PR</TabsTrigger>
            </TabsList>

            <TabsContent value="info" className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="session-number">Nomor Sesi</Label>
                  <Input
                    id="session-number"
                    type="number"
                    min={0}
                    value={sessionNumber}
                    onChange={(e) => setSessionNumber(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="session-slug">Slug URL *</Label>
                  <Input
                    id="session-slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="sesi-1"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="session-status">Status Rilis</Label>
                  <select
                    id="session-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as WorkshopSessionStatus)
                    }
                    className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                  >
                    {WORKSHOP_SESSION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {formatSessionStatusLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="session-title">Judul Sesi *</Label>
                <Input
                  id="session-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="session-summary">Ringkasan</Label>
                <Textarea
                  id="session-summary"
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="session-schedule">Label Jadwal</Label>
                  <Input
                    id="session-schedule"
                    value={scheduleLabel}
                    onChange={(e) => setScheduleLabel(e.target.value)}
                    placeholder="Sabtu, 17 Jan · 19.30 WIB"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="session-duration">Durasi</Label>
                  <Input
                    id="session-duration"
                    value={durationLabel}
                    onChange={(e) => setDurationLabel(e.target.value)}
                    placeholder="90 mnt"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="session-branch">Branch Checkpoint</Label>
                  <Input
                    id="session-branch"
                    value={checkpointBranch}
                    onChange={(e) => setCheckpointBranch(e.target.value)}
                    placeholder="checkpoint/sesi-1"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="session-core">Core Components / Fokus</Label>
                  <Input
                    id="session-core"
                    value={coreComponents}
                    onChange={(e) => setCoreComponents(e.target.value)}
                    placeholder="#1 Test Runner · #2 Driver"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="session-meeting">
                    Override Link Live Meeting (opsional)
                  </Label>
                  <Input
                    id="session-meeting"
                    type="url"
                    value={meetingUrl}
                    onChange={(e) => setMeetingUrl(e.target.value)}
                    placeholder="Kosongkan untuk pakai default cohort"
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="videos" className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  Video bertipe <strong>Video Sebelum Kelas</strong> tetap bisa
                  ditonton peserta meskipun sesi masih berstatus Terkunci.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setEditingResource(null);
                    setResourceDialogOpen(true);
                  }}
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Tambah Video / Resource
                </Button>
              </div>

              {resources.length === 0 ? (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  Belum ada rekaman, video persiapan, slide, atau link di sesi ini.
                </div>
              ) : (
                <div className="space-y-2">
                  {resources.map((res) => (
                    <div
                      key={res.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">
                            {formatResourceKindLabel(res.kind)}
                          </Badge>
                          {!res.isVisible && (
                            <Badge variant="secondary">Disembunyikan</Badge>
                          )}
                          {res.durationLabel && (
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {res.durationLabel}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-sm font-medium">{res.title}</p>
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 truncate text-xs text-primary hover:underline"
                        >
                          <span className="truncate">{res.url}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title={res.isVisible ? 'Sembunyikan' : 'Tampilkan'}
                          onClick={() => toggleResourceVisibility.mutate(res)}
                        >
                          {res.isVisible ? (
                            <Eye className="h-4 w-4" />
                          ) : (
                            <EyeOff className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Edit"
                          onClick={() => {
                            setEditingResource(res);
                            setResourceDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          title="Hapus"
                          onClick={() => {
                            if (window.confirm(`Hapus resource "${res.title}"?`)) {
                              removeResourceMutation.mutate(res.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="content" className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="session-md">Materi &amp; Handout (Markdown)</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewMarkdown((prev) => !prev)}
                >
                  {previewMarkdown ? 'Kembali ke Editor' : 'Preview Markdown'}
                </Button>
              </div>
              {previewMarkdown ? (
                <div className="max-h-[420px] overflow-y-auto rounded-lg border bg-[var(--paper-surface)] p-4">
                  <MarkdownRenderer
                    content={contentMarkdown || '*Belum ada materi.*'}
                    className="prose-sm max-w-none"
                  />
                </div>
              ) : (
                <Textarea
                  id="session-md"
                  rows={14}
                  value={contentMarkdown}
                  onChange={(e) => setContentMarkdown(e.target.value)}
                  className="font-mono text-xs"
                  placeholder="## Tujuan Sesi..."
                />
              )}
            </TabsContent>

            <TabsContent value="assignment" className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <Label htmlFor="assign-enabled" className="text-xs">
                    Aktifkan Tugas PR
                  </Label>
                  <Switch
                    id="assign-enabled"
                    checked={assignmentEnabled}
                    onCheckedChange={setAssignmentEnabled}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <Label htmlFor="assign-ci" className="text-xs">
                    Wajib Link CI
                  </Label>
                  <Switch
                    id="assign-ci"
                    checked={requiresCiUrl}
                    onCheckedChange={setRequiresCiUrl}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <Label htmlFor="assign-selfcheck" className="text-xs">
                    Self-Check 5 Core
                  </Label>
                  <Switch
                    id="assign-selfcheck"
                    checked={requiresSelfCheck}
                    onCheckedChange={setRequiresSelfCheck}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="assign-title">Judul Tugas / Checkpoint</Label>
                <Input
                  id="assign-title"
                  value={assignmentTitle}
                  onChange={(e) => setAssignmentTitle(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="assign-md">Instruksi Tugas (Markdown)</Label>
                <Textarea
                  id="assign-md"
                  rows={5}
                  value={assignmentMarkdown}
                  onChange={(e) => setAssignmentMarkdown(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="practice-slugs">
                  Slug Latihan Opsional (pisahkan koma)
                </Label>
                <Input
                  id="practice-slugs"
                  value={practiceSlugsInput}
                  onChange={(e) => setPracticeSlugsInput(e.target.value)}
                  placeholder="pw-first-test, pw-get-by-role"
                />
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="flex-wrap justify-between gap-2 pt-2">
            <div>
              {initial && (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={deleteSessionMutation.isPending}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Hapus Sesi ${initial.sessionNumber} beserta seluruh video, absensi, dan submission-nya?`,
                      )
                    ) {
                      deleteSessionMutation.mutate();
                    }
                  }}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Hapus Sesi
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => onOpenChange(false)}
              >
                Tutup
              </Button>
              <Button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Sesi'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {initial && (
        <WorkshopResourceDialog
          open={resourceDialogOpen}
          onOpenChange={setResourceDialogOpen}
          cohortSlug={cohortSlug}
          cohortId={cohortId}
          sessionId={initial.id}
          contextLabel={`Sesi ${initial.sessionNumber}: ${initial.title}`}
          initial={editingResource}
        />
      )}
    </>
  );
}
