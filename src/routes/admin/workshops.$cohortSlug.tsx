import { createFileRoute, Link, useParams } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlock,
  UserPlus,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  WorkshopResourceDialog,
  type EditableWorkshopResource,
} from '@/components/admin/workshop-resource-dialog';
import {
  WorkshopSessionDialog,
  type AdminResourceRecord,
  type AdminSessionRecord,
} from '@/components/admin/workshop-session-dialog';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  formatAttendanceStatusLabel,
  formatCohortStatusLabel,
  formatEnrollmentStatusLabel,
  formatResourceKindLabel,
  formatSessionStatusLabel,
  formatSubmissionStatusLabel,
  SELF_CHECK_COMPONENTS,
  suggestSandboxId,
  WORKSHOP_COHORT_STATUSES,
  WORKSHOP_ENROLLMENT_STATUSES,
  WORKSHOP_SUBMISSION_STATUSES,
  type WorkshopAttendanceStatus,
  type WorkshopCohortStatus,
  type WorkshopEnrollmentStatus,
  type WorkshopSubmissionStatus,
} from '@/lib/workshop-classroom';
import {
  deleteAdminEnrollment,
  deleteAdminResource,
  getAdminCohortDetail,
  markAdminAttendance,
  reviewAdminSubmission,
  searchUsersForWorkshop,
  syncPlaywrightBatch1Handouts,
  updateAdminCohort,
  updateAdminEnrollment,
  upsertAdminEnrollment,
  upsertAdminResource,
  upsertAdminSession,
} from '@/server/admin/workshops.fn';

export const Route = createFileRoute('/admin/workshops/$cohortSlug')({
  component: AdminCohortManagerPage,
});

function nextAttendanceStatus(
  current: WorkshopAttendanceStatus | null,
): WorkshopAttendanceStatus | null {
  if (current === null) return 'PRESENT';
  if (current === 'PRESENT') return 'EXCUSED';
  if (current === 'EXCUSED') return 'ABSENT';
  return null;
}

function attendanceShortCode(status: WorkshopAttendanceStatus | null): string {
  switch (status) {
    case 'PRESENT':
      return 'H';
    case 'EXCUSED':
      return 'I';
    case 'ABSENT':
      return 'A';
    case null:
      return '—';
  }
}

function attendanceButtonClass(
  status: WorkshopAttendanceStatus | null,
): string {
  switch (status) {
    case 'PRESENT':
      return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
    case 'EXCUSED':
      return 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300';
    case 'ABSENT':
      return 'border-red-500/40 bg-red-500/15 text-red-700 dark:text-red-300';
    case null:
      return 'border-border bg-background text-muted-foreground';
  }
}

function AdminCohortManagerPage() {
  const { cohortSlug } = useParams({ from: '/admin/workshops/$cohortSlug' });
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-workshop-cohort', cohortSlug],
    queryFn: async () => {
      const res = await getAdminCohortDetail({ data: { cohortSlug } });
      if (!res.success) throw new Error(res.error);
      return res.data;
    },
  });

  type DetailData = NonNullable<typeof data>;
  type EnrollmentItem = DetailData['enrollments'][number];
  type SubmissionItem = DetailData['submissions'][number];

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['admin-workshop-cohort', cohortSlug],
      }),
      queryClient.invalidateQueries({ queryKey: ['admin-workshop-cohorts'] }),
    ]);

  // Add Participant modal
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberAppId, setMemberAppId] = useState<string | null>(null);
  const [memberSandbox, setMemberSandbox] = useState('');
  const [memberStatus, setMemberStatus] =
    useState<WorkshopEnrollmentStatus>('ACTIVE');
  const [memberNotes, setMemberNotes] = useState('');

  // Edit Participant modal
  const [editingMember, setEditingMember] = useState<EnrollmentItem | null>(
    null,
  );
  const [editMemberName, setEditMemberName] = useState('');
  const [editMemberStatus, setEditMemberStatus] =
    useState<WorkshopEnrollmentStatus>('ACTIVE');
  const [editMemberSandbox, setEditMemberSandbox] = useState('');
  const [editMemberRepo, setEditMemberRepo] = useState('');
  const [editMemberNotes, setEditMemberNotes] = useState('');

  // Session & Cohort Resource dialogs
  const [sessionDialogOpen, setSessionDialogOpen] = useState(false);
  const [editingSession, setEditingSession] =
    useState<AdminSessionRecord | null>(null);
  const [cohortResDialogOpen, setCohortResDialogOpen] = useState(false);
  const [editingCohortRes, setEditingCohortRes] =
    useState<EditableWorkshopResource | null>(null);

  // Submission filters & review modal
  const [subSessionFilter, setSubSessionFilter] = useState('ALL');
  const [subStatusFilter, setSubStatusFilter] = useState<
    'ALL' | WorkshopSubmissionStatus
  >('ALL');
  const [reviewingSub, setReviewingSub] = useState<SubmissionItem | null>(null);
  const [reviewStatus, setReviewStatus] =
    useState<WorkshopSubmissionStatus>('REVIEWED');
  const [reviewFeedback, setReviewFeedback] = useState('');

  // Settings form state
  const [setTitle, setSetTitle] = useState('');
  const [setSubtitle, setSetSubtitle] = useState('');
  const [setDesc, setSetDesc] = useState('');
  const [setCourseKey, setSetCourseKey] = useState('');
  const [setStatus, setSetStatus] = useState<WorkshopCohortStatus>('ACTIVE');
  const [setSchedule, setSetSchedule] = useState('');
  const [setStartLabel, setSetStartLabel] = useState('');
  const [setCapacity, setSetCapacity] = useState('10');
  const [setMeetingUrl, setSetMeetingUrl] = useState('');
  const [setCommunityUrl, setSetCommunityUrl] = useState('');
  const [setRepoUrl, setSetRepoUrl] = useState('');
  const [setSutUrl, setSetSutUrl] = useState('');
  const [setSutDocsUrl, setSetSutDocsUrl] = useState('');
  const [setAnnouncement, setSetAnnouncement] = useState('');
  const [previewAnnouncement, setPreviewAnnouncement] = useState(false);

  useEffect(() => {
    if (!data) return;
    setSetTitle(data.cohort.title);
    setSetSubtitle(data.cohort.subtitle ?? '');
    setSetDesc(data.cohort.description ?? '');
    setSetCourseKey(data.cohort.courseKey);
    setSetStatus(data.cohort.status);
    setSetSchedule(data.cohort.scheduleSummary ?? '');
    setSetStartLabel(data.cohort.startDateLabel ?? '');
    setSetCapacity(String(data.cohort.capacity));
    setSetMeetingUrl(data.cohort.liveMeetingUrl ?? '');
    setSetCommunityUrl(data.cohort.communityUrl ?? '');
    setSetRepoUrl(data.cohort.referenceRepoUrl ?? '');
    setSetSutUrl(data.cohort.sutUrl ?? '');
    setSetSutDocsUrl(data.cohort.sutDocsUrl ?? '');
    setSetAnnouncement(data.cohort.announcementMarkdown ?? '');
  }, [data]);

  const { data: searchedUsers } = useQuery({
    queryKey: ['admin-workshop-user-search', userSearchQuery],
    queryFn: async () => {
      const res = await searchUsersForWorkshop({
        data: { query: userSearchQuery },
      });
      if (!res.success) return [];
      return res.data;
    },
    enabled: addMemberOpen,
  });

  const addMemberMutation = useMutation({
    mutationFn: async () => {
      if (!data) throw new Error('Cohort belum dimuat.');
      const res = await upsertAdminEnrollment({
        data: {
          cohortId: data.cohort.id,
          email: memberEmail.trim(),
          displayName: memberName.trim() || null,
          applicationId: memberAppId,
          status: memberStatus,
          sandboxId: memberSandbox.trim() || null,
          mentorNotes: memberNotes.trim() || null,
        },
      });
      if (!res.success) throw new Error(res.error);
      return res;
    },
    onSuccess: async () => {
      await invalidate();
      toast.success('Peserta ditambahkan ke cohort.');
      setAddMemberOpen(false);
      setMemberEmail('');
      setMemberName('');
      setMemberAppId(null);
      setMemberSandbox('');
      setMemberNotes('');
      setUserSearchQuery('');
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menambah peserta.',
      );
    },
  });

  const updateMemberMutation = useMutation({
    mutationFn: async () => {
      if (!editingMember) return;
      const res = await updateAdminEnrollment({
        data: {
          id: editingMember.id,
          status: editMemberStatus,
          displayName: editMemberName.trim() || null,
          sandboxId: editMemberSandbox.trim() || null,
          githubRepoUrl: editMemberRepo.trim() || null,
          mentorNotes: editMemberNotes.trim() || null,
        },
      });
      if (!res.success) throw new Error(res.error);
      return res;
    },
    onSuccess: async () => {
      await invalidate();
      toast.success('Data peserta diperbarui.');
      setEditingMember(null);
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Gagal memperbarui peserta.',
      );
    },
  });

  const deleteMemberMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteAdminEnrollment({ data: { id } });
      if (!res.success) throw new Error(res.error);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success('Peserta dihapus dari cohort.');
    },
    onError: () => toast.error('Gagal menghapus peserta.'),
  });

  const quickToggleSessionMutation = useMutation({
    mutationFn: async (session: AdminSessionRecord) => {
      const nextStatus =
        session.status === 'PUBLISHED' ? 'LOCKED' : 'PUBLISHED';
      const res = await upsertAdminSession({
        data: {
          id: session.id,
          cohortId: session.cohortId,
          slug: session.slug,
          sessionNumber: session.sessionNumber,
          title: session.title,
          summary: session.summary,
          coreComponents: session.coreComponents,
          durationLabel: session.durationLabel,
          scheduleLabel: session.scheduleLabel,
          status: nextStatus,
          meetingUrl: session.meetingUrl,
          checkpointBranch: session.checkpointBranch,
          contentMarkdown: session.contentMarkdown,
          assignmentTitle: session.assignmentTitle,
          assignmentMarkdown: session.assignmentMarkdown,
          assignmentEnabled: session.assignmentEnabled,
          requiresCiUrl: session.requiresCiUrl,
          requiresSelfCheck: session.requiresSelfCheck,
          practiceSlugs: session.practiceSlugs,
        },
      });
      if (!res.success) throw new Error(res.error);
      return nextStatus;
    },
    onSuccess: async (nextStatus) => {
      await invalidate();
      toast.success(
        nextStatus === 'PUBLISHED'
          ? 'Sesi berhasil dibuka untuk peserta!'
          : 'Sesi dikunci kembali.',
      );
    },
    onError: () => toast.error('Gagal mengubah status sesi.'),
  });

  const toggleCohortResVisibility = useMutation({
    mutationFn: async (resource: AdminResourceRecord) => {
      const res = await upsertAdminResource({
        data: {
          id: resource.id,
          cohortId: resource.cohortId,
          sessionId: null,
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
      toast.success('Visibilitas diperbarui.');
    },
    onError: () => toast.error('Gagal mengubah visibilitas.'),
  });

  const deleteCohortResMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteAdminResource({ data: { id } });
      if (!res.success) throw new Error(res.error);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success('Resource dihapus.');
    },
    onError: () => toast.error('Gagal menghapus resource.'),
  });

  const attendanceMutation = useMutation({
    mutationFn: async (payload: {
      cohortId: string;
      sessionId: string;
      enrollmentId: string;
      status: WorkshopAttendanceStatus | null;
    }) => {
      const res = await markAdminAttendance({ data: payload });
      if (!res.success) throw new Error(res.error);
    },
    onSuccess: async () => {
      await invalidate();
    },
    onError: () => toast.error('Gagal memperbarui absensi.'),
  });

  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!reviewingSub) return;
      const res = await reviewAdminSubmission({
        data: {
          id: reviewingSub.id,
          status: reviewStatus,
          mentorFeedback: reviewFeedback.trim() || null,
        },
      });
      if (!res.success) throw new Error(res.error);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success('Review PR disimpan.');
      setReviewingSub(null);
    },
    onError: () => toast.error('Gagal menyimpan review PR.'),
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      if (!data) return;
      const res = await updateAdminCohort({
        data: {
          id: data.cohort.id,
          slug: data.cohort.slug,
          courseKey: setCourseKey.trim() || data.cohort.courseKey,
          title: setTitle.trim(),
          subtitle: setSubtitle.trim() || null,
          description: setDesc.trim() || null,
          status: setStatus,
          scheduleSummary: setSchedule.trim() || null,
          startDateLabel: setStartLabel.trim() || null,
          capacity: Number.parseInt(setCapacity, 10) || 10,
          liveMeetingUrl: setMeetingUrl.trim() || null,
          communityUrl: setCommunityUrl.trim() || null,
          referenceRepoUrl: setRepoUrl.trim() || null,
          sutUrl: setSutUrl.trim() || null,
          sutDocsUrl: setSutDocsUrl.trim() || null,
          announcementMarkdown: setAnnouncement.trim() || null,
        },
      });
      if (!res.success) throw new Error(res.error);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success('Pengaturan cohort disimpan.');
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.',
      );
    },
  });

  const syncHandoutsMutation = useMutation({
    mutationFn: async () => {
      const res = await syncPlaywrightBatch1Handouts();
      if (!res.success) throw new Error(res.error);
      return res.data;
    },
    onSuccess: async (result) => {
      await invalidate();
      toast.success(
        `Handout SSoT disinkronkan (${result.updatedSessions} diperbarui, ${result.createdSessions} baru).`,
      );
    },
    onError: (err) => {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Gagal menyinkronkan handout SSoT.',
      );
    },
  });

  const attendanceLookup = useMemo(() => {
    const map = new Map<string, WorkshopAttendanceStatus>();
    if (!data) return map;
    for (const row of data.attendance) {
      map.set(`${row.enrollmentId}:${row.sessionId}`, row.status);
    }
    return map;
  }, [data]);

  const submissionLookup = useMemo(() => {
    const map = new Map<string, SubmissionItem>();
    if (!data) return map;
    for (const row of data.submissions) {
      map.set(`${row.enrollmentId}:${row.sessionId}`, row);
    }
    return map;
  }, [data]);

  const enrollmentLookup = useMemo(() => {
    const map = new Map<string, EnrollmentItem>();
    if (!data) return map;
    for (const row of data.enrollments) {
      map.set(row.id, row);
    }
    return map;
  }, [data]);

  const sessionLookup = useMemo(() => {
    const map = new Map<string, AdminSessionRecord>();
    if (!data) return map;
    for (const row of data.sessions) {
      map.set(row.id, row);
    }
    return map;
  }, [data]);

  if (isLoading) {
    return <div className="p-8 text-center">Loading cohort manager...</div>;
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center">
        <p className="text-destructive">Cohort tidak ditemukan.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/admin/workshops">Kembali ke Workshops</Link>
        </Button>
      </div>
    );
  }

  const { cohort, enrollments, sessions, resources, submissions, applications } =
    data;
  const liveSessions = sessions.filter((s) => s.sessionNumber > 0);
  const cohortLevelResources = resources.filter((r) => r.sessionId === null);
  const enrolledEmails = new Set(enrollments.map((e) => e.email.toLowerCase()));
  const unEnrolledApps = applications.filter(
    (app) => !enrolledEmails.has(app.email.toLowerCase()),
  );

  const enrollmentCounts = {
    active: enrollments.filter((e) => e.status === 'ACTIVE').length,
    observer: enrollments.filter((e) => e.status === 'OBSERVER').length,
    graduated: enrollments.filter((e) => e.status === 'GRADUATED').length,
    revoked: enrollments.filter((e) => e.status === 'REVOKED').length,
  };

  const filteredSubmissions = submissions.filter((sub) => {
    if (subSessionFilter !== 'ALL' && sub.sessionId !== subSessionFilter) {
      return false;
    }
    if (subStatusFilter !== 'ALL' && sub.status !== subStatusFilter) {
      return false;
    }
    return true;
  });

  const nextSessionNumber =
    sessions.length > 0
      ? Math.max(...sessions.map((s) => s.sessionNumber)) + 1
      : 0;

  return (
    <div className="container mx-auto space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/admin/workshops">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {cohort.title}
              </h1>
              <Badge variant="outline">
                {formatCohortStatusLabel(cohort.status)}
              </Badge>
            </div>
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              {cohort.courseKey} · /{cohort.slug}
            </p>
          </div>
        </div>

        <Button variant="outline" size="sm" asChild>
          <Link
            to="/$locale/kelas-saya/$cohortSlug"
            params={{ locale: 'id', cohortSlug: cohort.slug }}
          >
            <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
            Preview Ruang Kelas
          </Link>
        </Button>
      </div>

      <Tabs defaultValue="participants" className="w-full">
        <TabsList className="flex flex-wrap h-auto justify-start">
          <TabsTrigger value="participants">
            Peserta &amp; Akses ({enrollments.length})
          </TabsTrigger>
          <TabsTrigger value="curriculum">
            Sesi, Materi &amp; Video ({sessions.length})
          </TabsTrigger>
          <TabsTrigger value="progress">
            Progress, PR &amp; Absensi ({submissions.length})
          </TabsTrigger>
          <TabsTrigger value="settings">Pengaturan</TabsTrigger>
        </TabsList>

        {/* TAB 1: PARTICIPANTS */}
        <TabsContent value="participants" className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Peserta Aktif</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {enrollmentCounts.active} / {cohort.capacity}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Observer</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {enrollmentCounts.observer}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Lulus</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {enrollmentCounts.graduated}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Dicabut</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {enrollmentCounts.revoked}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Tambahkan user terdaftar atau email manual. Jika email belum
              punya akun TWE, akses otomatis terhubung saat user login dengan
              email tersebut.
            </p>
            <Button onClick={() => setAddMemberOpen(true)} className="gap-2">
              <UserPlus className="h-4 w-4" />
              Tambah Peserta
            </Button>
          </div>

          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Peserta</TableHead>
                    <TableHead>Akun TWE</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Sandbox ID</TableHead>
                    <TableHead>Hadir / PR</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrollments.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="h-24 text-center text-muted-foreground"
                      >
                        Belum ada peserta yang diberi akses ke cohort ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    enrollments.map((member) => {
                      const liveStatuses = liveSessions.map(
                        (s) =>
                          attendanceLookup.get(`${member.id}:${s.id}`) ?? null,
                      );
                      const attendedLive = liveStatuses.filter(
                        (s) => s === 'PRESENT',
                      ).length;
                      const prCount = submissions.filter(
                        (sub) => sub.enrollmentId === member.id,
                      ).length;

                      return (
                        <TableRow key={member.id}>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {member.displayName || member.email}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {member.email}
                              </span>
                              {member.githubRepoUrl && (
                                <a
                                  href={member.githubRepoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                >
                                  Repo GitHub
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {member.userId ? (
                              <Badge
                                variant="outline"
                                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                              >
                                <CheckCircle2 className="mr-1 h-3 w-3" />
                                Terhubung
                              </Badge>
                            ) : (
                              <Badge variant="secondary">Menunggu Login</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {formatEnrollmentStatusLabel(member.status)}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {member.sandboxId || '—'}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="tabular-nums">
                                {attendedLive}/{liveSessions.length} sesi live ·{' '}
                                {prCount} PR
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setEditingMember(member);
                                  setEditMemberName(member.displayName ?? '');
                                  setEditMemberStatus(member.status);
                                  setEditMemberSandbox(member.sandboxId ?? '');
                                  setEditMemberRepo(member.githubRepoUrl ?? '');
                                  setEditMemberNotes(member.mentorNotes ?? '');
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                title="Hapus peserta"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Hapus akses "${member.email}" beserta submission dan absensinya?`,
                                    )
                                  ) {
                                    deleteMemberMutation.mutate(member.id);
                                  }
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: CURRICULUM, VIDEOS & RESOURCES */}
        <TabsContent value="curriculum" className="mt-6 space-y-6">
          {/* Cohort-level Pre-Class Videos & General Links */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg">
                  Video Persiapan &amp; Link Umum Cohort
                </CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Tampil di bagian atas ruang kelas peserta (cocok untuk video
                  setup sebelum Sesi 0/1, link SUT, atau Swagger docs).
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setEditingCohortRes(null);
                  setCohortResDialogOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Tambah Video / Link Cohort
              </Button>
            </CardHeader>
            <CardContent>
              {cohortLevelResources.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Belum ada resource umum cohort.
                </p>
              ) : (
                <div className="space-y-2">
                  {cohortLevelResources.map((res) => (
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
                            <span className="font-mono text-xs text-muted-foreground">
                              {res.durationLabel}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-medium">{res.title}</p>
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
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleCohortResVisibility.mutate(res)}
                        >
                          {res.isVisible ? (
                            <Eye className="h-4 w-4" />
                          ) : (
                            <EyeOff className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingCohortRes(res);
                            setCohortResDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (window.confirm(`Hapus "${res.title}"?`)) {
                              deleteCohortResMutation.mutate(res.id);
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
            </CardContent>
          </Card>

          {/* Session List */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">
                Daftar Sesi ({sessions.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {cohort.slug === 'ngulik-playwright-batch-1' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={syncHandoutsMutation.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          'Sinkronkan handout, tugas PR, dan practiceSlugs Sesi 0–6 dari SSoT Git? Status buka/tutup sesi dan link meeting tetap aman.',
                        )
                      ) {
                        syncHandoutsMutation.mutate();
                      }
                    }}
                  >
                    <RefreshCw
                      className={`mr-1.5 h-4 w-4 ${syncHandoutsMutation.isPending ? 'animate-spin' : ''}`}
                    />
                    {syncHandoutsMutation.isPending
                      ? 'Menyinkronkan...'
                      : 'Sinkronkan Handout SSoT'}
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingSession(null);
                    setSessionDialogOpen(true);
                  }}
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Tambah Sesi Baru
                </Button>
              </div>
            </div>

            {sessions.map((session) => {
              const sessionRes = resources.filter(
                (r) => r.sessionId === session.id,
              );
              const preCount = sessionRes.filter(
                (r) => r.kind === 'PRE_CLASS_VIDEO',
              ).length;
              const recCount = sessionRes.filter(
                (r) => r.kind === 'RECORDING',
              ).length;
              const bonusCount = sessionRes.filter(
                (r) => r.kind === 'BONUS_VIDEO',
              ).length;

              return (
                <Card key={session.id}>
                  <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="font-mono">
                          Sesi {session.sessionNumber}
                        </Badge>
                        <Badge
                          variant={
                            session.status === 'PUBLISHED'
                              ? 'default'
                              : 'secondary'
                          }
                        >
                          {formatSessionStatusLabel(session.status)}
                        </Badge>
                        {session.scheduleLabel && (
                          <span className="text-xs text-muted-foreground">
                            {session.scheduleLabel}
                          </span>
                        )}
                      </div>
                      <p className="font-semibold">{session.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {preCount} pre-class · {recCount} rekaman · {bonusCount}{' '}
                        bonus · {sessionRes.length} total link
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={quickToggleSessionMutation.isPending}
                        onClick={() =>
                          quickToggleSessionMutation.mutate(session)
                        }
                      >
                        {session.status === 'PUBLISHED' ? (
                          <>
                            <Lock className="mr-1.5 h-3.5 w-3.5" />
                            Kunci
                          </>
                        ) : (
                          <>
                            <Unlock className="mr-1.5 h-3.5 w-3.5" />
                            Buka Sesi
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setEditingSession(session);
                          setSessionDialogOpen(true);
                        }}
                      >
                        Edit Materi &amp; Video
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 3: MATRIX, ATTENDANCE & PR REVIEW */}
        <TabsContent value="progress" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                Matriks Absensi &amp; Checkpoint PR
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Klik tombol absensi untuk siklus: <strong>—</strong> →{' '}
                <strong>H</strong> (Hadir) → <strong>I</strong> (Izin) →{' '}
                <strong>A</strong> (Absen) → hapus. Klik badge PR untuk
                membuka modal review.
              </p>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[180px]">Peserta</TableHead>
                    {sessions.map((session) => (
                      <TableHead key={session.id} className="text-center">
                        S{session.sessionNumber}
                      </TableHead>
                    ))}
                    <TableHead className="text-right">
                      Hadir Live (S1–S{liveSessions.length})
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrollments.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={sessions.length + 2}
                        className="h-20 text-center text-muted-foreground"
                      >
                        Tambahkan peserta terlebih dahulu untuk mencatat absensi.
                      </TableCell>
                    </TableRow>
                  ) : (
                    enrollments.map((member) => {
                      const liveStatuses = liveSessions.map(
                        (s) =>
                          attendanceLookup.get(`${member.id}:${s.id}`) ?? null,
                      );
                      const presentLiveCount = liveStatuses.filter(
                        (s) => s === 'PRESENT',
                      ).length;

                      return (
                        <TableRow key={member.id}>
                          <TableCell className="font-medium">
                            <div>
                              <p className="truncate text-sm">
                                {member.displayName || member.email}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {formatEnrollmentStatusLabel(member.status)}
                              </p>
                            </div>
                          </TableCell>
                          {sessions.map((session) => {
                            const att =
                              attendanceLookup.get(
                                `${member.id}:${session.id}`,
                              ) ?? null;
                            const sub = submissionLookup.get(
                              `${member.id}:${session.id}`,
                            );

                            return (
                              <TableCell
                                key={session.id}
                                className="text-center align-middle"
                              >
                                <div className="flex flex-col items-center gap-1">
                                  <button
                                    type="button"
                                    title={
                                      att
                                        ? `Absensi: ${formatAttendanceStatusLabel(att)} (klik untuk ubah)`
                                        : 'Belum diisi (klik untuk Hadir)'
                                    }
                                    onClick={() =>
                                      attendanceMutation.mutate({
                                        cohortId: cohort.id,
                                        sessionId: session.id,
                                        enrollmentId: member.id,
                                        status: nextAttendanceStatus(att),
                                      })
                                    }
                                    className={`inline-flex h-7 w-7 items-center justify-center rounded border text-xs font-semibold ${attendanceButtonClass(att)}`}
                                  >
                                    {attendanceShortCode(att)}
                                  </button>
                                  {sub && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReviewingSub(sub);
                                        setReviewStatus(sub.status);
                                        setReviewFeedback(
                                          sub.mentorFeedback ?? '',
                                        );
                                      }}
                                      className="rounded border bg-muted px-1.5 py-0.5 text-[10px] hover:bg-accent"
                                    >
                                      {sub.status === 'REVIEWED'
                                        ? 'OK'
                                        : sub.status === 'NEEDS_REVISION'
                                          ? 'Rev'
                                          : 'PR'}
                                    </button>
                                  )}
                                </div>
                              </TableCell>
                            );
                          })}
                          <TableCell className="text-right font-mono text-xs tabular-nums">
                            {presentLiveCount}/{liveSessions.length}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Submissions Review Queue */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-lg">Daftar Submission PR</CardTitle>
              <div className="flex flex-wrap gap-2">
                <select
                  value={subSessionFilter}
                  onChange={(e) => setSubSessionFilter(e.target.value)}
                  className="h-9 rounded-md border border-border bg-background px-2.5 text-xs"
                >
                  <option value="ALL">Semua Sesi</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      Sesi {s.sessionNumber}: {s.title}
                    </option>
                  ))}
                </select>
                <select
                  value={subStatusFilter}
                  onChange={(e) =>
                    setSubStatusFilter(
                      e.target.value as 'ALL' | WorkshopSubmissionStatus,
                    )
                  }
                  className="h-9 rounded-md border border-border bg-background px-2.5 text-xs"
                >
                  <option value="ALL">Semua Status</option>
                  {WORKSHOP_SUBMISSION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {formatSubmissionStatusLabel(s)}
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Peserta</TableHead>
                    <TableHead>Sesi</TableHead>
                    <TableHead>Link</TableHead>
                    <TableHead>Checklist</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubmissions.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="h-20 text-center text-muted-foreground"
                      >
                        Belum ada submission PR yang cocok.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSubmissions.map((sub) => {
                      const member = enrollmentLookup.get(sub.enrollmentId);
                      const session = sessionLookup.get(sub.sessionId);
                      const checkedCount =
                        (sub.checklistLocalGreen ? 1 : 0) +
                        (sub.checklistNoBadWaits ? 1 : 0) +
                        (sub.checklistNoSecrets ? 1 : 0);

                      return (
                        <TableRow key={sub.id}>
                          <TableCell className="text-sm font-medium">
                            {member?.displayName || member?.email || '—'}
                          </TableCell>
                          <TableCell className="text-xs">
                            Sesi {session?.sessionNumber ?? '?'}
                          </TableCell>
                          <TableCell className="text-xs space-y-0.5">
                            <a
                              href={sub.submissionUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-primary hover:underline"
                            >
                              PR / Repo
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            {sub.ciRunUrl && (
                              <div>
                                <a
                                  href={sub.ciRunUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                                >
                                  CI Run
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {checkedCount}/3
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {formatSubmissionStatusLabel(sub.status)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setReviewingSub(sub);
                                setReviewStatus(sub.status);
                                setReviewFeedback(sub.mentorFeedback ?? '');
                              }}
                            >
                              Review
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: SETTINGS */}
        <TabsContent value="settings" className="mt-6">
          <Card>
            <CardContent className="p-6">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveSettingsMutation.mutate();
                }}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-title">Judul Cohort</Label>
                    <Input
                      id="set-title"
                      required
                      value={setTitle}
                      onChange={(e) => setSetTitle(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-course-key">Course Key</Label>
                    <Input
                      id="set-course-key"
                      value={setCourseKey}
                      onChange={(e) => setSetCourseKey(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-subtitle">Subjudul</Label>
                  <Input
                    id="set-subtitle"
                    value={setSubtitle}
                    onChange={(e) => setSetSubtitle(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-description">Deskripsi Cohort</Label>
                  <Textarea
                    id="set-description"
                    rows={3}
                    value={setDesc}
                    onChange={(e) => setSetDesc(e.target.value)}
                    placeholder="Ringkasan singkat ruang kelas, jumlah sesi, dan alur materi..."
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-status">Status Cohort</Label>
                    <select
                      id="set-status"
                      value={setStatus}
                      onChange={(e) =>
                        setSetStatus(e.target.value as WorkshopCohortStatus)
                      }
                      className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                    >
                      {WORKSHOP_COHORT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {formatCohortStatusLabel(s)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-capacity">Kuota Peserta</Label>
                    <Input
                      id="set-capacity"
                      type="number"
                      min={1}
                      value={setCapacity}
                      onChange={(e) => setSetCapacity(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-start">Label Mulai</Label>
                    <Input
                      id="set-start"
                      value={setStartLabel}
                      onChange={(e) => setSetStartLabel(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="set-schedule">Ringkasan Jadwal</Label>
                  <Input
                    id="set-schedule"
                    value={setSchedule}
                    onChange={(e) => setSetSchedule(e.target.value)}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-meeting">
                      Link Live Meeting Default (Zoom / Meet)
                    </Label>
                    <Input
                      id="set-meeting"
                      type="url"
                      value={setMeetingUrl}
                      onChange={(e) => setSetMeetingUrl(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-community">
                      Link Grup Kelas (WA / Discord)
                    </Label>
                    <Input
                      id="set-community"
                      type="url"
                      value={setCommunityUrl}
                      onChange={(e) => setSetCommunityUrl(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="set-repo">Reference Repo URL</Label>
                    <Input
                      id="set-repo"
                      type="url"
                      value={setRepoUrl}
                      onChange={(e) => setSetRepoUrl(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-sut">URL SUT</Label>
                    <Input
                      id="set-sut"
                      type="url"
                      value={setSutUrl}
                      onChange={(e) => setSetSutUrl(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="set-docs">URL Swagger /docs</Label>
                    <Input
                      id="set-docs"
                      type="url"
                      value={setSutDocsUrl}
                      onChange={(e) => setSetSutDocsUrl(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="set-announcement">
                      Pengumuman Mentor (Markdown)
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewAnnouncement((prev) => !prev)}
                    >
                      {previewAnnouncement ? 'Editor' : 'Preview'}
                    </Button>
                  </div>
                  {previewAnnouncement ? (
                    <div className="rounded-lg border p-4">
                      <MarkdownRenderer
                        content={setAnnouncement || '*Tidak ada pengumuman.*'}
                        className="prose-sm max-w-none"
                      />
                    </div>
                  ) : (
                    <Textarea
                      id="set-announcement"
                      rows={4}
                      value={setAnnouncement}
                      onChange={(e) => setSetAnnouncement(e.target.value)}
                    />
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    disabled={saveSettingsMutation.isPending}
                  >
                    {saveSettingsMutation.isPending
                      ? 'Menyimpan...'
                      : 'Simpan Pengaturan'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Participant Dialog */}
      <Dialog open={addMemberOpen} onOpenChange={setAddMemberOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[580px]">
          <DialogHeader>
            <DialogTitle>Tambah Peserta Terpilih</DialogTitle>
            <DialogDescription>
              Pilih dari user TWE yang sudah daftar, dari pendaftar cohort, atau
              ketik email langsung.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Search registered TWE users */}
            <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
              <Label
                htmlFor="user-search"
                className="flex items-center gap-1.5 text-xs"
              >
                <Search className="h-3.5 w-3.5" />
                Cari User TWE Terdaftar
              </Label>
              <Input
                id="user-search"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="Ketik nama atau email user..."
              />
              {searchedUsers && searchedUsers.length > 0 && (
                <div className="max-h-36 space-y-1 overflow-y-auto pt-1">
                  {searchedUsers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setMemberEmail(u.email);
                        setMemberName(u.name ?? '');
                        setMemberAppId(null);
                        setMemberSandbox(
                          suggestSandboxId(cohort.slug, u.name || u.email),
                        );
                      }}
                      className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs hover:bg-accent"
                    >
                      <span className="truncate font-medium">
                        {u.name || '(tanpa nama)'} — {u.email}
                      </span>
                      <span className="shrink-0 text-primary">Pilih</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick pick from cohort applicants */}
            {unEnrolledApps.length > 0 && (
              <div className="space-y-1.5 rounded-lg border bg-muted/20 p-3">
                <p className="text-xs font-medium">
                  Dari Pendaftar {cohort.slug} ({unEnrolledApps.length})
                </p>
                <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                  {unEnrolledApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        setMemberEmail(app.email);
                        setMemberName(app.name);
                        setMemberAppId(app.id);
                        setMemberSandbox(
                          suggestSandboxId(cohort.slug, app.name),
                        );
                      }}
                      className="rounded border bg-background px-2 py-1 text-xs hover:border-primary"
                    >
                      {app.name} ({app.status})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                addMemberMutation.mutate();
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="member-email">Email *</Label>
                  <Input
                    id="member-email"
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="member-name">Nama Tampilan</Label>
                  <Input
                    id="member-name"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="member-sandbox">X-Sandbox-Id</Label>
                  <Input
                    id="member-sandbox"
                    value={memberSandbox}
                    onChange={(e) => setMemberSandbox(e.target.value)}
                    placeholder="batch1-budi"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="member-status">Status</Label>
                  <select
                    id="member-status"
                    value={memberStatus}
                    onChange={(e) =>
                      setMemberStatus(
                        e.target.value as WorkshopEnrollmentStatus,
                      )
                    }
                    className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                  >
                    {WORKSHOP_ENROLLMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {formatEnrollmentStatusLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="member-notes">Catatan Mentor (opsional)</Label>
                <Textarea
                  id="member-notes"
                  rows={2}
                  value={memberNotes}
                  onChange={(e) => setMemberNotes(e.target.value)}
                />
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setAddMemberOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={addMemberMutation.isPending}>
                  {addMemberMutation.isPending
                    ? 'Menyimpan...'
                    : 'Beri Akses Kelas'}
                </Button>
              </DialogFooter>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Participant Dialog */}
      <Dialog
        open={Boolean(editingMember)}
        onOpenChange={(open) => {
          if (!open) setEditingMember(null);
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Edit Peserta</DialogTitle>
            <DialogDescription>{editingMember?.email}</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3 py-2"
            onSubmit={(e) => {
              e.preventDefault();
              updateMemberMutation.mutate();
            }}
          >
            <div className="space-y-1">
              <Label htmlFor="edit-member-name">Nama Tampilan</Label>
              <Input
                id="edit-member-name"
                value={editMemberName}
                onChange={(e) => setEditMemberName(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="edit-member-status">Status Keanggotaan</Label>
                <select
                  id="edit-member-status"
                  value={editMemberStatus}
                  onChange={(e) =>
                    setEditMemberStatus(
                      e.target.value as WorkshopEnrollmentStatus,
                    )
                  }
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                >
                  {WORKSHOP_ENROLLMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {formatEnrollmentStatusLabel(s)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="edit-member-sandbox">X-Sandbox-Id</Label>
                <Input
                  id="edit-member-sandbox"
                  value={editMemberSandbox}
                  onChange={(e) => setEditMemberSandbox(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-member-repo">Repo GitHub</Label>
              <Input
                id="edit-member-repo"
                type="url"
                value={editMemberRepo}
                onChange={(e) => setEditMemberRepo(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-member-notes">Catatan Mentor</Label>
              <Textarea
                id="edit-member-notes"
                rows={3}
                value={editMemberNotes}
                onChange={(e) => setEditMemberNotes(e.target.value)}
              />
            </div>
            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditingMember(null)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={updateMemberMutation.isPending}>
                Simpan Perubahan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review PR Dialog */}
      <Dialog
        open={Boolean(reviewingSub)}
        onOpenChange={(open) => {
          if (!open) setReviewingSub(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[580px]">
          {reviewingSub && (
            <>
              <DialogHeader>
                <DialogTitle>Review Checkpoint / PR</DialogTitle>
                <DialogDescription>
                  {enrollmentLookup.get(reviewingSub.enrollmentId)?.displayName ||
                    enrollmentLookup.get(reviewingSub.enrollmentId)?.email}{' '}
                  · Sesi{' '}
                  {sessionLookup.get(reviewingSub.sessionId)?.sessionNumber}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={reviewingSub.submissionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Buka Link PR / Repo
                      <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                    </a>
                  </Button>
                  {reviewingSub.ciRunUrl && (
                    <Button variant="outline" size="sm" asChild>
                      <a
                        href={reviewingSub.ciRunUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Buka GitHub Actions CI
                        <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                      </a>
                    </Button>
                  )}
                </div>

                {reviewingSub.notes && (
                  <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                    <p className="text-xs font-medium text-muted-foreground">
                      Catatan Peserta
                    </p>
                    <p className="mt-1 whitespace-pre-wrap">
                      {reviewingSub.notes}
                    </p>
                  </div>
                )}

                {reviewingSub.selfCheckJson &&
                  Object.keys(reviewingSub.selfCheckJson).length > 0 && (
                    <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
                      <p className="text-xs font-semibold">
                        Self-Check 5 Core Components
                      </p>
                      {SELF_CHECK_COMPONENTS.map((comp) => {
                        const ans = reviewingSub.selfCheckJson?.[comp.key];
                        if (!ans) return null;
                        return (
                          <div key={comp.key} className="text-xs">
                            <p className="font-medium">{comp.label}</p>
                            <p className="text-muted-foreground">{ans}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                <div className="space-y-1.5">
                  <Label htmlFor="review-pr-status">Status Review</Label>
                  <select
                    id="review-pr-status"
                    value={reviewStatus}
                    onChange={(e) =>
                      setReviewStatus(
                        e.target.value as WorkshopSubmissionStatus,
                      )
                    }
                    className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                  >
                    {WORKSHOP_SUBMISSION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {formatSubmissionStatusLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-pr-feedback">Feedback Mentor</Label>
                  <Textarea
                    id="review-pr-feedback"
                    rows={4}
                    value={reviewFeedback}
                    onChange={(e) => setReviewFeedback(e.target.value)}
                    placeholder="Tulis catatan singkat soal locator, assertion, struktur kode..."
                  />
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setReviewingSub(null)}
                >
                  Batal
                </Button>
                <Button
                  disabled={reviewMutation.isPending}
                  onClick={() => reviewMutation.mutate()}
                >
                  {reviewMutation.isPending ? 'Menyimpan...' : 'Simpan Review'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Session Editor Dialog */}
      <WorkshopSessionDialog
        open={sessionDialogOpen}
        onOpenChange={setSessionDialogOpen}
        cohortSlug={cohort.slug}
        cohortId={cohort.id}
        initial={editingSession}
        resources={
          editingSession
            ? resources.filter((r) => r.sessionId === editingSession.id)
            : []
        }
        nextSessionNumber={nextSessionNumber}
      />

      {/* Cohort-level Resource Dialog */}
      <WorkshopResourceDialog
        open={cohortResDialogOpen}
        onOpenChange={setCohortResDialogOpen}
        cohortSlug={cohort.slug}
        cohortId={cohort.id}
        sessionId={null}
        contextLabel={`Umum Cohort: ${cohort.title}`}
        initial={editingCohortRes}
      />
    </div>
  );
}
