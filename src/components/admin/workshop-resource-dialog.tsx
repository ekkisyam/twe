import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Info } from 'lucide-react';
import { toast } from 'sonner';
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
import { Textarea } from '@/components/ui/textarea';
import {
  formatResourceKindLabel,
  formatVideoProviderLabel,
  isVideoResourceKind,
  parseVideoEmbed,
  WORKSHOP_RESOURCE_KINDS,
  type WorkshopResourceKind,
} from '@/lib/workshop-classroom';
import { upsertAdminResource } from '@/server/admin/workshops.fn';

export interface EditableWorkshopResource {
  id?: string;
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

interface WorkshopResourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cohortSlug: string;
  cohortId: string;
  sessionId: string | null;
  contextLabel: string;
  initial?: EditableWorkshopResource | null;
}

export function WorkshopResourceDialog({
  open,
  onOpenChange,
  cohortSlug,
  cohortId,
  sessionId,
  contextLabel,
  initial,
}: WorkshopResourceDialogProps) {
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<WorkshopResourceKind>(
    initial?.kind ?? (sessionId ? 'RECORDING' : 'PRE_CLASS_VIDEO'),
  );
  const [title, setTitle] = useState(initial?.title ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [durationLabel, setDurationLabel] = useState(
    initial?.durationLabel ?? '',
  );
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 10));
  const [isVisible, setIsVisible] = useState(initial?.isVisible ?? true);

  useEffect(() => {
    if (!open) return;
    setKind(initial?.kind ?? (sessionId ? 'RECORDING' : 'PRE_CLASS_VIDEO'));
    setTitle(initial?.title ?? '');
    setUrl(initial?.url ?? '');
    setDescription(initial?.description ?? '');
    setDurationLabel(initial?.durationLabel ?? '');
    setSortOrder(String(initial?.sortOrder ?? 10));
    setIsVisible(initial?.isVisible ?? true);
  }, [open, initial, sessionId]);

  const parsedVideo = isVideoResourceKind(kind) ? parseVideoEmbed(url) : null;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await upsertAdminResource({
        data: {
          ...(initial?.id ? { id: initial.id } : {}),
          cohortId,
          sessionId,
          kind,
          title: title.trim(),
          url: url.trim(),
          description: description.trim() || null,
          durationLabel: durationLabel.trim() || null,
          sortOrder: Number.parseInt(sortOrder, 10) || 0,
          isVisible,
        },
      });
      if (!res.success) throw new Error(res.error);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['admin-workshop-cohort', cohortSlug],
      });
      toast.success(initial?.id ? 'Resource diperbarui.' : 'Resource ditambahkan.');
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menyimpan resource.',
      );
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {initial?.id ? 'Edit Video / Resource' : 'Tambah Video / Resource'}
          </DialogTitle>
          <DialogDescription>Target: {contextLabel}</DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4 py-2"
          onSubmit={(event) => {
            event.preventDefault();
            saveMutation.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="resource-kind">Jenis</Label>
              <select
                id="resource-kind"
                value={kind}
                onChange={(e) => {
                  const val = e.target.value as WorkshopResourceKind;
                  setKind(val);
                }}
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
              >
                {WORKSHOP_RESOURCE_KINDS.map((option) => (
                  <option key={option} value={option}>
                    {formatResourceKindLabel(option)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resource-duration">Durasi (opsional)</Label>
              <Input
                id="resource-duration"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder="Contoh: 12 mnt / 1j 28m"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="resource-title">Judul *</Label>
            <Input
              id="resource-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Rekaman Live Sesi 1 / Persiapan Setup Git"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="resource-url">URL HTTPS *</Label>
            <Input
              id="resource-url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://youtu.be/... atau https://drive.google.com/file/d/..."
            />
            {isVideoResourceKind(kind) && url.trim().length > 0 && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {parsedVideo ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>
                      Embeddable otomatis:{' '}
                      <strong>
                        {formatVideoProviderLabel(parsedVideo.provider)}
                      </strong>
                    </span>
                  </>
                ) : (
                  <>
                    <Info className="h-3.5 w-3.5 text-amber-600" />
                    <span>
                      Akan ditampilkan sebagai tombol tautan eksternal (YouTube,
                      Google Drive, Loom, dan Vimeo mendukung embed otomatis).
                    </span>
                  </>
                )}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="resource-desc">Deskripsi (opsional)</Label>
            <Textarea
              id="resource-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Catatan singkat isi video atau dokumen..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="resource-order">Urutan Tampil</Label>
              <Input
                id="resource-order"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2">
              <Label htmlFor="resource-visible" className="cursor-pointer text-sm">
                Tampilkan ke Peserta
              </Label>
              <Switch
                id="resource-visible"
                checked={isVisible}
                onCheckedChange={setIsVisible}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
