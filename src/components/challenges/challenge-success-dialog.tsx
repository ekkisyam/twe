import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, Link } from '@tanstack/react-router';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Trophy,
  Star,
  ArrowRight,
  RotateCw,
  Swords,
  Share2,
  Check,
  Copy,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { trackEvent } from '@/lib/analytics';
import { localeParams, LocaleRoutes } from '@/lib/navigation';
import { BASE_URL } from '@/lib/seo';

export interface Achievement {
  id: string;
  name: string;
  icon: string;
}

export interface ChallengeSuccessDialogProps {
  open: boolean;
  onClose: () => void;
  xpEarned: number;
  achievements?: Achievement[];
  levelUp?: {
    newLevel: number;
    title: string;
  };
  onNextChallenge?: () => void;
  onRetry?: () => void;
  isBoss?: boolean;
  challengeTitle?: string;
  challengeSlug?: string;
}

export function ChallengeSuccessDialog({
  open,
  onClose,
  xpEarned,
  achievements = [],
  levelUp,
  onNextChallenge,
  onRetry,
  isBoss = false,
  challengeTitle,
  challengeSlug,
}: ChallengeSuccessDialogProps) {
  const { t } = useTranslation(['challenges', 'common']);
  const params = useParams({ strict: false });
  const locale = params.locale || 'en';
  const [copied, setCopied] = useState(false);

  const shareUrl = challengeSlug
    ? `${BASE_URL}/${locale}/practice/${challengeSlug}`
    : '';
  const shareText = challengeTitle
    ? t(
        isBoss ? 'challenges:success.shareBossText' : 'challenges:success.shareText',
        { title: challengeTitle },
      )
    : '';
  const linkedInUrl = shareUrl
    ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`
    : '';
  const xShareUrl = shareUrl
    ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`
    : '';

  const handleCopyLink = async () => {
    if (!shareUrl || !challengeSlug) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      trackEvent('share_clicked', {
        kind: 'challenge',
        platform: 'copy',
        slug: challengeSlug,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="workspace-shell sm:max-w-md border border-workspace-border bg-workspace-panel text-workspace-text">
        <DialogHeader>
          <div
            className={`mx-auto mb-4 w-fit rounded-md border p-3 ${isBoss ? 'border-brand-error/30 bg-brand-error/10' : 'border-brand-success/30 bg-brand-success/10'}`}
          >
            {isBoss ? (
              <Swords className="h-8 w-8 text-brand-error" />
            ) : (
              <Trophy className="h-8 w-8 text-brand-success" />
            )}
          </div>
          <DialogTitle className="text-center text-xl font-semibold">
            ✓ {t('challenges:success.title')}
          </DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-center text-muted-foreground">
          {t('challenges:success.description')}
        </DialogDescription>

        <div className="space-y-5 py-4">
          {/* XP Reward */}
          <div className="flex flex-col items-center rounded-md border border-workspace-border bg-workspace-elevated p-4">
            <span className="font-mono text-xl font-medium text-[var(--brand-orange-text)]">
              +{xpEarned} {t('common:labels.xp')}
            </span>
            <span className="mt-1 text-sm text-workspace-muted">
              {t('challenges:success.earnedXP')}
            </span>
          </div>

          {/* Level Up Alert */}
          {levelUp && (
            <div className="rounded-md border border-brand-warning/30 bg-brand-warning/10 p-4">
              <div className="flex items-center gap-3 justify-center">
                <Star className="h-5 w-5 text-brand-warning" />
                <div className="text-left">
                  <h4 className="font-bold text-lg">
                    {t('challenges:success.levelUp')}
                  </h4>
                  <p className="text-sm">
                    {t('challenges:success.levelUpDescription', {
                      level: levelUp.newLevel,
                      title: t(`common:levelTitles.${levelUp.title}`),
                    })}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Achievements Unlocked */}
          {achievements.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider text-xs">
                {t('challenges:success.achievementsUnlocked')}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {achievements.map((achievement, i) => (
                  <Badge
                    key={i}
                    variant="outline"
                    className="flex items-center gap-1 border-workspace-border bg-workspace-elevated px-3 py-1 text-workspace-text"
                  >
                    <span className="text-base">{achievement.icon}</span>
                    <span className="font-semibold">{achievement.name}</span>
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Share Loop */}
          {challengeSlug && (
            <div
              data-testid="challenge-share-actions"
              className="space-y-2.5 border-t border-workspace-border pt-4"
            >
              <p className="flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-workspace-muted">
                <Share2 className="h-3 w-3" aria-hidden="true" />
                {t('challenges:success.shareTitle')}
              </p>
              <div className="grid grid-cols-3 gap-2">
                <Button asChild variant="outline" size="sm" className="text-xs">
                  <a
                    href={linkedInUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent('share_clicked', {
                        kind: 'challenge',
                        platform: 'linkedin',
                        slug: challengeSlug,
                      })
                    }
                  >
                    {t('challenges:success.shareLinkedIn')}
                  </a>
                </Button>
                <Button asChild variant="outline" size="sm" className="text-xs">
                  <a
                    href={xShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent('share_clicked', {
                        kind: 'challenge',
                        platform: 'x',
                        slug: challengeSlug,
                      })
                    }
                  >
                    {t('challenges:success.shareX')}
                  </a>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => void handleCopyLink()}
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-brand-success" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                  {copied
                    ? t('challenges:success.copied')
                    : t('challenges:success.copyLink')}
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-col gap-3 sm:flex-col sm:gap-3">
          {onNextChallenge && (
            <Button onClick={onNextChallenge} className="w-full">
              {t('challenges:success.nextChallenge')}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}

          <div className="flex flex-row gap-3 w-full">
            <Button variant="outline" onClick={onRetry} className="flex-1">
              <RotateCw className="w-4 h-4 mr-2" />
              {t('challenges:success.retry')}
            </Button>
            <Button variant="secondary" asChild className="flex-1">
              <Link to={LocaleRoutes.practice} params={localeParams(locale)}>
                {t('challenges:success.browseList')}
              </Link>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
