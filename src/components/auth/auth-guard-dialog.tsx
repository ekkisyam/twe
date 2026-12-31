import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useNavigate, useLocation, useParams } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { LogIn, Mail } from 'lucide-react';
import { GoogleOAuthButton } from '@/components/auth/google-oauth-button';
import { buildAuthCallbackUrl } from '@/lib/auth-redirect';
import { localeParams, LocaleRoutes } from '@/lib/navigation';

interface AuthGuardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  callbackURL?: string;
}

export function AuthGuardDialog({
  open,
  onOpenChange,
  title,
  description,
  callbackURL,
}: AuthGuardDialogProps) {
  const { t } = useTranslation(['auth', 'common']);
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams({ strict: false });
  const locale = params.locale || 'en';

  const displayTitle = title || t('auth:guard.title');
  const displayDescription = description || t('auth:guard.description');
  const resolvedCallbackUrl = buildAuthCallbackUrl(
    callbackURL ?? `${location.pathname}${location.searchStr || ''}`,
    locale,
  );

  const handleLogin = () => {
    navigate({
      to: LocaleRoutes.login,
      params: localeParams(locale),
      search: {
        redirect: resolvedCallbackUrl,
      },
    }).catch(console.error);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LogIn className="h-5 w-5 text-primary" />
            {displayTitle}
          </DialogTitle>
        </DialogHeader>
        <DialogDescription>{displayDescription}</DialogDescription>

        <div className="space-y-3 py-2">
          <GoogleOAuthButton
            callbackURL={resolvedCallbackUrl}
            label={t('auth:login.googleButton')}
          />

          <div className="relative w-full">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                {t('auth:login.orContinueWith')}
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full gap-2"
            onClick={handleLogin}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            {t('common:actions.signIn')} / {t('common:actions.signUp')}
          </Button>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common:actions.cancel')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
