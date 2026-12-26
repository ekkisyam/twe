import { useId, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
  DEFAULT_WORKSHOP_COHORT,
  WORKSHOP_CODING_EXPERIENCE_VALUES,
  WORKSHOP_QA_EXPERIENCE_VALUES,
  WorkshopApplicationSchema,
  type WorkshopApplicationStatus,
  type WorkshopCodingExperience,
  type WorkshopQaExperience,
} from '@/lib/workshop-application';
import {
  submitWorkshopApplication,
  type SubmitWorkshopApplicationResponse,
} from '@/server/workshop.fn';

export type WorkshopApplicationSubmitFn = (input: {
  data: z.input<typeof WorkshopApplicationSchema>;
}) => Promise<SubmitWorkshopApplicationResponse>;

export interface WorkshopApplicationOption {
  value: string;
  label: string;
}

export interface WorkshopApplicationCopy {
  formTitle: string;
  formSubtitle: string;
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  contactLabel: string;
  contactPlaceholder: string;
  qaExperienceLabel: string;
  qaExperiencePlaceholder: string;
  qaExperienceOptions: readonly {
    value: WorkshopQaExperience;
    label: string;
  }[];
  codingExperienceLabel: string;
  codingExperiencePlaceholder: string;
  codingExperienceOptions: readonly {
    value: WorkshopCodingExperience;
    label: string;
  }[];
  motivationLabel: string;
  motivationPlaceholder: string;
  commitsScheduleLabel: string;
  submit: string;
  submitting: string;
  helper: string;
  errors: {
    name: string;
    email: string;
    contactHandle: string;
    qaExperience: string;
    codingExperience: string;
    motivation: string;
    commitsSchedule: string;
  };
  successTitle: string;
  successMessage: string;
  alreadyAppliedTitle: string;
  alreadyAppliedMessage: string;
  rateLimitError: string;
  errorMessage: string;
  reset: string;
}

export interface WorkshopApplicationFormProps {
  copy: WorkshopApplicationCopy;
  submitFn?: WorkshopApplicationSubmitFn | undefined;
  cohortSlug?: string | undefined;
  testId?: string | undefined;
  className?: string | undefined;
}

interface FieldErrors {
  name?: string | undefined;
  email?: string | undefined;
  contactHandle?: string | undefined;
  qaExperience?: string | undefined;
  codingExperience?: string | undefined;
  motivation?: string | undefined;
  commitsSchedule?: string | undefined;
}

type SubmissionState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | {
      status: 'success';
      alreadyApplied: boolean;
      applicationStatus?: WorkshopApplicationStatus | undefined;
    }
  | { status: 'error'; kind: 'rate-limit' | 'server' };

function isRateLimitError(message: string): boolean {
  return /rate limit|too many requests|429/i.test(message);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return '';
}

function isQaExperienceValue(value: string): value is WorkshopQaExperience {
  return (WORKSHOP_QA_EXPERIENCE_VALUES as readonly string[]).includes(value);
}

function isCodingExperienceValue(
  value: string,
): value is WorkshopCodingExperience {
  return (WORKSHOP_CODING_EXPERIENCE_VALUES as readonly string[]).includes(
    value,
  );
}

export function WorkshopApplicationForm({
  copy,
  submitFn = submitWorkshopApplication,
  cohortSlug = DEFAULT_WORKSHOP_COHORT,
  testId = 'workshop-application-form',
  className,
}: WorkshopApplicationFormProps) {
  const headingId = useId();
  const nameId = useId();
  const emailId = useId();
  const contactId = useId();
  const qaExpId = useId();
  const codingExpId = useId();
  const motivationId = useId();
  const scheduleId = useId();

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const qaExpRef = useRef<HTMLSelectElement>(null);
  const codingExpRef = useRef<HTMLSelectElement>(null);
  const motivationRef = useRef<HTMLTextAreaElement>(null);
  const scheduleRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [contactHandle, setContactHandle] = useState('');
  const [qaExperience, setQaExperience] = useState('');
  const [codingExperience, setCodingExperience] = useState('');
  const [motivation, setMotivation] = useState('');
  const [commitsSchedule, setCommitsSchedule] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [state, setState] = useState<SubmissionState>({ status: 'idle' });

  const isSubmitting = state.status === 'submitting';
  const isSuccess = state.status === 'success';
  const formBannerError =
    state.status === 'error'
      ? state.kind === 'rate-limit'
        ? copy.rateLimitError
        : copy.errorMessage
      : null;

  function focusFirstInvalid(errors: FieldErrors) {
    if (errors.name) {
      nameRef.current?.focus();
    } else if (errors.email) {
      emailRef.current?.focus();
    } else if (errors.contactHandle) {
      contactRef.current?.focus();
    } else if (errors.qaExperience) {
      qaExpRef.current?.focus();
    } else if (errors.codingExperience) {
      codingExpRef.current?.focus();
    } else if (errors.motivation) {
      motivationRef.current?.focus();
    } else if (errors.commitsSchedule) {
      scheduleRef.current?.focus();
    }
  }

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((prev) => {
      switch (field) {
        case 'name':
          return { ...prev, name: undefined };
        case 'email':
          return { ...prev, email: undefined };
        case 'contactHandle':
          return { ...prev, contactHandle: undefined };
        case 'qaExperience':
          return { ...prev, qaExperience: undefined };
        case 'codingExperience':
          return { ...prev, codingExperience: undefined };
        case 'motivation':
          return { ...prev, motivation: undefined };
        case 'commitsSchedule':
          return { ...prev, commitsSchedule: undefined };
      }
    });
  }

  function resetForm() {
    setName('');
    setEmail('');
    setContactHandle('');
    setQaExperience('');
    setCodingExperience('');
    setMotivation('');
    setCommitsSchedule(false);
    setFieldErrors({});
    setState({ status: 'idle' });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors: FieldErrors = {};
    if (!isQaExperienceValue(qaExperience)) {
      nextErrors.qaExperience = copy.errors.qaExperience;
    }
    if (!isCodingExperienceValue(codingExperience)) {
      nextErrors.codingExperience = copy.errors.codingExperience;
    }

    const candidatePayload = {
      cohortSlug,
      name,
      email,
      contactHandle,
      qaExperience: isQaExperienceValue(qaExperience)
        ? qaExperience
        : 'manual_1_3y',
      codingExperience: isCodingExperienceValue(codingExperience)
        ? codingExperience
        : 'none',
      motivation,
      depositPreference: 'WAIVER_REQUESTED' as const,
      depositWaiverReason: '',
      commitsSchedule: commitsSchedule as true,
      commitsAiSub: false,
    };

    const parsed = WorkshopApplicationSchema.safeParse(candidatePayload);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'name' && !nextErrors.name) {
          nextErrors.name = copy.errors.name;
        } else if (key === 'email' && !nextErrors.email) {
          nextErrors.email = copy.errors.email;
        } else if (key === 'contactHandle' && !nextErrors.contactHandle) {
          nextErrors.contactHandle = copy.errors.contactHandle;
        } else if (key === 'motivation' && !nextErrors.motivation) {
          nextErrors.motivation = copy.errors.motivation;
        } else if (key === 'commitsSchedule' && !nextErrors.commitsSchedule) {
          nextErrors.commitsSchedule = copy.errors.commitsSchedule;
        }
      }
      setFieldErrors(nextErrors);
      focusFirstInvalid(nextErrors);
      return;
    }

    if (nextErrors.qaExperience || nextErrors.codingExperience) {
      setFieldErrors(nextErrors);
      focusFirstInvalid(nextErrors);
      return;
    }

    setFieldErrors({});
    setState({ status: 'submitting' });

    try {
      const response = await submitFn({ data: parsed.data });
      if (response.success) {
        if (response.alreadyApplied) {
          setState({
            status: 'success',
            alreadyApplied: true,
            applicationStatus: response.status,
          });
          return;
        }
        setState({ status: 'success', alreadyApplied: false });
        return;
      }

      setState({
        status: 'error',
        kind: isRateLimitError(response.error) ? 'rate-limit' : 'server',
      });
    } catch (error) {
      const rawMessage = getErrorMessage(error);
      setState({
        status: 'error',
        kind: isRateLimitError(rawMessage) ? 'rate-limit' : 'server',
      });
    }
  }

  return (
    <div
      data-testid={testId}
      className={cn(
        'min-w-0 rounded-2xl border border-[var(--soft-border)] bg-[var(--warm-canvas)] p-5 shadow-xs sm:p-7',
        className,
      )}
    >
      <div className="mb-5">
        <h3
          id={headingId}
          className="text-xl font-semibold tracking-[-0.025em] text-[var(--graphite)]"
        >
          {copy.formTitle}
        </h3>
        <p className="mt-1.5 text-sm leading-6 text-[var(--muted-graphite)]">
          {copy.formSubtitle}
        </p>
      </div>

      {isSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[#23856d]/30 bg-[#eef8f4] p-5 text-[var(--graphite)]"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#23856d]"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-base font-semibold tracking-[-0.015em]">
                {state.alreadyApplied
                  ? copy.alreadyAppliedTitle
                  : copy.successTitle}
              </p>
              <p className="text-sm leading-6 text-[var(--muted-graphite)]">
                {state.alreadyApplied
                  ? copy.alreadyAppliedMessage.replace(
                      '{{status}}',
                      state.applicationStatus ?? 'APPLIED',
                    )
                  : copy.successMessage}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--brand-orange-text)] underline-offset-4 hover:underline"
                >
                  {copy.reset}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form
          aria-labelledby={headingId}
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
          noValidate
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={nameId}>{copy.nameLabel}</Label>
              <Input
                ref={nameRef}
                id={nameId}
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) clearFieldError('name');
                }}
                placeholder={copy.namePlaceholder}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? `${nameId}-error` : undefined
                }
                className="border-[var(--soft-border)] bg-[var(--paper-surface)] text-[var(--graphite)]"
              />
              {fieldErrors.name && (
                <p id={`${nameId}-error`} className="text-xs text-[#c74b42]">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={emailId}>{copy.emailLabel}</Label>
              <Input
                ref={emailRef}
                id={emailId}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) clearFieldError('email');
                }}
                placeholder={copy.emailPlaceholder}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? `${emailId}-error` : undefined
                }
                className="border-[var(--soft-border)] bg-[var(--paper-surface)] text-[var(--graphite)]"
              />
              {fieldErrors.email && (
                <p id={`${emailId}-error`} className="text-xs text-[#c74b42]">
                  {fieldErrors.email}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor={contactId}>{copy.contactLabel}</Label>
            <Input
              ref={contactRef}
              id={contactId}
              name="contactHandle"
              type="text"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={contactHandle}
              onChange={(e) => {
                setContactHandle(e.target.value);
                if (fieldErrors.contactHandle) clearFieldError('contactHandle');
              }}
              placeholder={copy.contactPlaceholder}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.contactHandle)}
              aria-describedby={
                fieldErrors.contactHandle ? `${contactId}-error` : undefined
              }
              className="border-[var(--soft-border)] bg-[var(--paper-surface)] text-[var(--graphite)]"
            />
            {fieldErrors.contactHandle && (
              <p id={`${contactId}-error`} className="text-xs text-[#c74b42]">
                {fieldErrors.contactHandle}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={qaExpId}>{copy.qaExperienceLabel}</Label>
              <select
                ref={qaExpRef}
                id={qaExpId}
                name="qaExperience"
                required
                value={qaExperience}
                onChange={(e) => {
                  setQaExperience(e.target.value);
                  if (fieldErrors.qaExperience) clearFieldError('qaExperience');
                }}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.qaExperience)}
                aria-describedby={
                  fieldErrors.qaExperience ? `${qaExpId}-error` : undefined
                }
                className="h-11 w-full min-w-0 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] px-3 text-base text-[var(--graphite)] shadow-none outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm"
              >
                <option value="">{copy.qaExperiencePlaceholder}</option>
                {copy.qaExperienceOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldErrors.qaExperience && (
                <p id={`${qaExpId}-error`} className="text-xs text-[#c74b42]">
                  {fieldErrors.qaExperience}
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-1.5">
              <Label htmlFor={codingExpId}>{copy.codingExperienceLabel}</Label>
              <select
                ref={codingExpRef}
                id={codingExpId}
                name="codingExperience"
                required
                value={codingExperience}
                onChange={(e) => {
                  setCodingExperience(e.target.value);
                  if (fieldErrors.codingExperience) {
                    clearFieldError('codingExperience');
                  }
                }}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.codingExperience)}
                aria-describedby={
                  fieldErrors.codingExperience
                    ? `${codingExpId}-error`
                    : undefined
                }
                className="h-11 w-full min-w-0 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] px-3 text-base text-[var(--graphite)] shadow-none outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm"
              >
                <option value="">{copy.codingExperiencePlaceholder}</option>
                {copy.codingExperienceOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldErrors.codingExperience && (
                <p
                  id={`${codingExpId}-error`}
                  className="text-xs text-[#c74b42]"
                >
                  {fieldErrors.codingExperience}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-1.5">
            <Label htmlFor={motivationId}>{copy.motivationLabel}</Label>
            <Textarea
              ref={motivationRef}
              id={motivationId}
              name="motivation"
              rows={3}
              required
              value={motivation}
              onChange={(e) => {
                setMotivation(e.target.value);
                if (fieldErrors.motivation) clearFieldError('motivation');
              }}
              placeholder={copy.motivationPlaceholder}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.motivation)}
              aria-describedby={
                fieldErrors.motivation ? `${motivationId}-error` : undefined
              }
              className="border-[var(--soft-border)] bg-[var(--paper-surface)] text-[var(--graphite)]"
            />
            {fieldErrors.motivation && (
              <p
                id={`${motivationId}-error`}
                className="text-xs text-[#c74b42]"
              >
                {fieldErrors.motivation}
              </p>
            )}
          </div>

          <div className="pt-1">
            <label
              htmlFor={scheduleId}
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-[var(--soft-border)] bg-[var(--paper-surface)] p-3 text-sm leading-6 text-[var(--graphite)]"
            >
              <input
                ref={scheduleRef}
                id={scheduleId}
                name="commitsSchedule"
                type="checkbox"
                checked={commitsSchedule}
                onChange={(e) => {
                  setCommitsSchedule(e.target.checked);
                  if (fieldErrors.commitsSchedule) {
                    clearFieldError('commitsSchedule');
                  }
                }}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.commitsSchedule)}
                aria-describedby={
                  fieldErrors.commitsSchedule
                    ? `${scheduleId}-error`
                    : undefined
                }
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand-orange-deep)]"
              />
              <span>{copy.commitsScheduleLabel}</span>
            </label>
            {fieldErrors.commitsSchedule && (
              <p
                id={`${scheduleId}-error`}
                className="mt-1 text-xs text-[#c74b42]"
              >
                {fieldErrors.commitsSchedule}
              </p>
            )}
          </div>

          {formBannerError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[#c74b42]/30 bg-[#fdf3f2] px-3.5 py-2.5 text-sm text-[#9c322a]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{formBannerError}</span>
            </div>
          )}

          <div className="pt-2">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="motion-press h-12 w-full rounded-lg bg-[var(--brand-orange-deep)] px-5 text-[15px] font-medium text-white shadow-none hover:bg-[#9c3618] sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  {copy.submitting}
                </>
              ) : (
                <>
                  {copy.submit}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
            <p className="mt-2.5 text-xs leading-5 text-[var(--muted-graphite)]">
              {copy.helper}
            </p>
          </div>
        </form>
      )}
    </div>
  );
}
