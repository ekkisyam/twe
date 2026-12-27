import { useTranslation } from 'react-i18next';
import { AlertCircle, Eye, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface SolutionConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending: boolean;
}

export function SolutionConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: SolutionConfirmDialogProps) {
  const { t } = useTranslation(['challenges']);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="bg-brand-orange/10 p-2 rounded-full">
              <Eye className="h-5 w-5 text-[var(--brand-orange-text)]" />
            </div>
            <DialogTitle>
              {t('challenges:hints.solutionConfirmTitle')}
            </DialogTitle>
          </div>
        </DialogHeader>
        <DialogDescription className="space-y-3" asChild>
          <div className="text-muted-foreground text-sm space-y-3">
            <p>{t('challenges:hints.solutionConfirmDescription')}</p>
            <div className="flex items-center gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="text-sm font-medium text-amber-700">
                {t('challenges:hints.solutionZeroXpNote')}
              </span>
            </div>
          </div>
        </DialogDescription>
        <DialogFooter className="mt-4 sm:justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="hover:bg-accent"
          >
            {t('challenges:hints.cancel')}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={isPending}
            className="bg-brand-orange hover:bg-brand-orange/90 text-workspace-background shadow-sm"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin motion-reduce:animate-none" />
            ) : (
              <Eye className="h-4 w-4 mr-2" />
            )}
            {t('challenges:hints.solutionConfirmAction')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
