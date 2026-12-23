import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MessageSquare,
  Plus,
  Settings,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DataTablePagination } from '@/components/admin/data-table-pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
  formatCsvCell,
  WORKSHOP_APPLICATION_STATUSES,
  WORKSHOP_DEPOSIT_PREFERENCES,
  type WorkshopApplicationStatus,
  type WorkshopDepositPreference,
} from '@/lib/workshop-application';
import {
  formatCohortStatusLabel,
  suggestSandboxId,
  WORKSHOP_COHORT_STATUSES,
  type WorkshopCohortStatus,
} from '@/lib/workshop-classroom';
import {
  cloneAdminCohort,
  createAdminCohort,
  getAdminWorkshopApplications,
  getAdminWorkshopCohorts,
  seedPlaywrightBatch1Cohort,
  updateWorkshopApplication,
  upsertAdminEnrollment,
} from '@/server/admin/workshops.fn';

export const Route = createFileRoute('/admin/workshops/')({
  component: WorkshopsAdminIndex,
});

function formatQaExperience(value: string): string {
  switch (value) {
    case 'manual_lt_1y':
      return 'QA Manual (< 1 thn)';
    case 'manual_1_3y':
      return 'QA Manual (1–3 thn)';
    case 'manual_3y_plus':
      return 'QA Manual (3+ thn)';
    case 'junior_automation':
      return 'Junior Automation';
    case 'other':
      return 'Lainnya';
    default:
      return value;
  }
}

function formatCodingExperience(value: string): string {
  switch (value) {
    case 'none':
      return 'Belum pernah ngoding';
    case 'postman_basic':
      return 'Postman / API manual';
    case 'some_automation':
      return 'Pernah script automation';
    default:
      return value;
  }
}

function formatStatusLabel(status: WorkshopApplicationStatus): string {
  switch (status) {
    case 'APPLIED':
      return 'Applied';
    case 'SHORTLISTED':
      return 'Shortlisted';
    case 'INVITED':
      return 'Invited (Pre-Work)';
    case 'CONFIRMED':
      return 'Confirmed';
    case 'WAITLISTED':
      return 'Waitlisted';
    case 'DECLINED':
      return 'Declined';
  }
}

function isApplicationStatus(
  value: string,
): value is WorkshopApplicationStatus {
  return (WORKSHOP_APPLICATION_STATUSES as readonly string[]).includes(value);
}

function isDepositFilter(
  value: string,
): value is 'ALL' | WorkshopDepositPreference {
  return (
    value === 'ALL' ||
    (WORKSHOP_DEPOSIT_PREFERENCES as readonly string[]).includes(value)
  );
}

function WorkshopsAdminIndex() {
  const queryClient = useQueryClient();

  const { data: cohortsData, isLoading: cohortsLoading } = useQuery({
    queryKey: ['admin-workshop-cohorts'],
    queryFn: async () => {
      const res = await getAdminWorkshopCohorts();
      if (!res.success) throw new Error(res.error);
      return res.data;
    },
  });

  const { data: applications, isLoading: appsLoading } = useQuery({
    queryKey: ['admin-workshop-applications'],
    queryFn: async () => {
      const res = await getAdminWorkshopApplications();
      if (!res.success) {
        throw new Error(res.error || 'Failed to fetch workshop applications');
      }
      return res.data;
    },
  });

  type ApplicationRow = NonNullable<typeof applications>[number];
  type CohortRow = NonNullable<typeof cohortsData>[number];

  const cohorts = cohortsData ?? [];
  const hasBatch1 = cohorts.some((c) => c.slug === 'ngulik-playwright-batch-1');

  // Create cohort modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newSlug, setNewSlug] = useState('');
  const [newCourseKey, setNewCourseKey] = useState('ngulik-playwright');
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newStartLabel, setNewStartLabel] = useState('');
  const [newCapacity, setNewCapacity] = useState('10');
  const [newStatus, setNewStatus] = useState<WorkshopCohortStatus>('DRAFT');

  // Clone modal
  const [cloneSource, setCloneSource] = useState<CohortRow | null>(null);
  const [cloneSlug, setCloneSlug] = useState('');
  const [cloneTitle, setCloneTitle] = useState('');
  const [cloneStartLabel, setCloneStartLabel] = useState('');
  const [cloneIncludeRecordings, setCloneIncludeRecordings] = useState(false);

  // Enroll applicant modal
  const [enrollApp, setEnrollApp] = useState<ApplicationRow | null>(null);
  const [enrollCohortId, setEnrollCohortId] = useState('');
  const [enrollSandboxId, setEnrollSandboxId] = useState('');

  // Applications table state
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | WorkshopApplicationStatus
  >('ALL');
  const [depositFilter, setDepositFilter] = useState<
    'ALL' | WorkshopDepositPreference
  >('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] =
    useState<WorkshopApplicationStatus>('APPLIED');
  const [draftNotes, setDraftNotes] = useState('');

  const seedMutation = useMutation({
    mutationFn: async () => {
      const res = await seedPlaywrightBatch1Cohort();
      if (!res.success) throw new Error(res.error);
      return res.data;
    },
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({
        queryKey: ['admin-workshop-cohorts'],
      });
      toast.success(
        result.createdCohort
          ? `Batch 1 dibuat (${result.createdSessions} sesi, ${result.createdResources} link).`
          : `Batch 1 sudah ada (${result.createdSessions} sesi baru ditambahkan).`,
      );
    },
    onError: () => {
      toast.error('Gagal melakukan seed Batch 1.');
    },
  });

  const createCohortMutation = useMutation({
    mutationFn: async () => {
      const res = await createAdminCohort({
        data: {
          slug: newSlug.trim(),
          courseKey: newCourseKey.trim() || 'ngulik-playwright',
          title: newTitle.trim(),
          subtitle: newSubtitle.trim() || null,
          startDateLabel: newStartLabel.trim() || null,
          capacity: Number.parseInt(newCapacity, 10) || 10,
          status: newStatus,
        },
      });
      if (!res.success) throw new Error(res.error);
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['admin-workshop-cohorts'],
      });
      toast.success('Cohort baru berhasil dibuat.');
      setCreateOpen(false);
      setNewSlug('');
      setNewTitle('');
      setNewSubtitle('');
      setNewStartLabel('');
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal membuat cohort.');
    },
  });

  const cloneMutation = useMutation({
    mutationFn: async () => {
      if (!cloneSource) throw new Error('Cohort sumber belum dipilih.');
      const res = await cloneAdminCohort({
        data: {
          sourceCohortId: cloneSource.id,
          slug: cloneSlug.trim(),
          title: cloneTitle.trim(),
          startDateLabel: cloneStartLabel.trim() || null,
          includeRecordings: cloneIncludeRecordings,
        },
      });
      if (!res.success) throw new Error(res.error);
      return res;
    },
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({
        queryKey: ['admin-workshop-cohorts'],
      });
      toast.success(
        `Berhasil clone (${result.copiedSessions} sesi, ${result.copiedResources} resource).`,
      );
      setCloneSource(null);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal clone cohort.');
    },
  });

  const enrollAppMutation = useMutation({
    mutationFn: async () => {
      if (!enrollApp || !enrollCohortId) {
        throw new Error('Pilih cohort tujuan terlebih dahulu.');
      }
      const res = await upsertAdminEnrollment({
        data: {
          cohortId: enrollCohortId,
          email: enrollApp.email,
          displayName: enrollApp.name,
          applicationId: enrollApp.id,
          status: 'ACTIVE',
          sandboxId: enrollSandboxId.trim() || null,
        },
      });
      if (!res.success) throw new Error(res.error);
      return res;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-workshop-cohorts'] }),
        queryClient.invalidateQueries({
          queryKey: ['admin-workshop-applications'],
        }),
      ]);
      toast.success('Peserta berhasil di-enroll & status diset CONFIRMED.');
      setEnrollApp(null);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal enroll peserta.');
    },
  });

  const selectedApplication = useMemo(() => {
    if (!applications || !selectedId) return null;
    return applications.find((item) => item.id === selectedId) ?? null;
  }, [applications, selectedId]);

  const counts = useMemo(() => {
    const list = applications ?? [];
    return {
      total: list.length,
      shortlisted: list.filter((item) => item.status === 'SHORTLISTED').length,
      confirmed: list.filter((item) => item.status === 'CONFIRMED').length,
      waiver: list.filter(
        (item) => item.depositPreference === 'WAIVER_REQUESTED',
      ).length,
    };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const list = applications ?? [];
    return list.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (depositFilter !== 'ALL' && item.depositPreference !== depositFilter) {
        return false;
      }
      return true;
    });
  }, [applications, statusFilter, depositFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplications.length / pageSize),
  );
  const paginatedApplications = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredApplications.slice(start, start + pageSize);
  }, [filteredApplications, currentPage, pageSize]);

  const updateMutation = useMutation({
    mutationFn: async (payload: {
      id: string;
      status: WorkshopApplicationStatus;
      adminNotes: string;
    }) => {
      const res = await updateWorkshopApplication({ data: payload });
      if (!res.success) {
        throw new Error(res.error || 'Failed to update workshop application');
      }
      return res;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['admin-workshop-applications'],
      });
      toast.success('Application updated');
      setSelectedId(null);
    },
    onError: () => {
      toast.error('Failed to update application');
    },
  });

  function openReview(row: ApplicationRow) {
    setSelectedId(row.id);
    setDraftStatus(row.status);
    setDraftNotes(row.adminNotes ?? '');
  }

  function openEnrollModal(row: ApplicationRow) {
    const matchedCohort =
      cohorts.find((c) => c.slug === row.cohortSlug) ?? cohorts[0] ?? null;
    setEnrollApp(row);
    setEnrollCohortId(matchedCohort?.id ?? '');
    setEnrollSandboxId(
      suggestSandboxId(matchedCohort?.slug ?? row.cohortSlug, row.name),
    );
  }

  function openCloneModal(cohort: CohortRow) {
    setCloneSource(cohort);
    setCloneSlug(`${cohort.slug}-b2`);
    setCloneTitle(`${cohort.title} (Batch Baru)`);
    setCloneStartLabel('');
    setCloneIncludeRecordings(false);
  }

  function handleExportCsv() {
    if (!filteredApplications.length) {
      toast.error('No applications to export');
      return;
    }

    const headers = [
      'ID',
      'Cohort',
      'Status',
      'Name',
      'Email',
      'Contact',
      'QA Experience',
      'Coding Experience',
      'Deposit Preference',
      'Deposit Waiver Reason',
      'Motivation',
      'Admin Notes',
      'Applied At',
    ];

    const lines = [
      headers.map(formatCsvCell).join(','),
      ...filteredApplications.map((row) =>
        [
          row.id,
          row.cohortSlug,
          row.status,
          row.name,
          row.email,
          row.contactHandle,
          formatQaExperience(row.qaExperience),
          formatCodingExperience(row.codingExperience),
          row.depositPreference,
          row.depositWaiverReason ?? '',
          row.motivation,
          row.adminNotes ?? '',
          new Date(row.createdAt).toISOString(),
        ]
          .map(formatCsvCell)
          .join(','),
      ),
    ];

    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `workshop_applications_${new Date().toISOString().split('T')[0]}.csv`,
    );
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  if (cohortsLoading && appsLoading) {
    return (
      <div className="p-8 text-center">Loading workshop dashboard...</div>
    );
  }

  return (
    <div className="container mx-auto space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/admin">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Workshops &amp; Ruang Kelas
            </h1>
            <p className="mt-1 text-muted-foreground">
              Kelola cohort privat, peserta terpilih, materi &amp; video, absensi,
              PR review, serta pendaftar masuk.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!hasBatch1 && (
            <Button
              variant="outline"
              onClick={() => seedMutation.mutate()}
              disabled={seedMutation.isPending}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" />
              {seedMutation.isPending
                ? 'Seeding...'
                : 'Seed Ngulik Playwright Batch 1'}
            </Button>
          )}
          <Button onClick={() => setCreateOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Buat Kelas / Cohort Baru
          </Button>
        </div>
      </div>

      <Tabs defaultValue="cohorts" className="w-full">
        <TabsList>
          <TabsTrigger value="cohorts">
            Cohorts &amp; Kelas ({cohorts.length})
          </TabsTrigger>
          <TabsTrigger value="applications">
            Pendaftar ({applications?.length ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cohorts" className="mt-6 space-y-4">
          {cohorts.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-start gap-4 p-8">
                <div>
                  <h2 className="text-xl font-semibold">
                    Belum ada cohort ruang kelas
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Gunakan tombol seed untuk langsung memuat kurikulum 6 sesi +
                    Sesi 0 Ngulik Playwright Batch 1 (lengkap dengan Handout
                    JS/TS Basics), atau buat cohort baru untuk kelas lain.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => seedMutation.mutate()}
                    disabled={seedMutation.isPending}
                  >
                    <Sparkles className="mr-2 h-4 w-4" />
                    Seed Ngulik Playwright Batch 1
                  </Button>
                  <Button variant="outline" onClick={() => setCreateOpen(true)}>
                    Buat Cohort Kosong
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {cohorts.map((cohort) => (
                <Card key={cohort.id}>
                  <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="outline">
                          {formatCohortStatusLabel(cohort.status)}
                        </Badge>
                        <span className="font-mono text-xs text-muted-foreground">
                          {cohort.courseKey}
                        </span>
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold tracking-tight">
                          {cohort.title}
                        </h2>
                        <p className="font-mono text-xs text-muted-foreground">
                          /{cohort.slug}
                        </p>
                        {cohort.subtitle && (
                          <p className="mt-1.5 text-sm text-muted-foreground">
                            {cohort.subtitle}
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/30 p-3 text-center text-xs">
                        <div>
                          <p className="text-muted-foreground">Peserta</p>
                          <p className="mt-0.5 text-sm font-semibold tabular-nums">
                            {cohort.activeCount}/{cohort.capacity}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Sesi Dibuka</p>
                          <p className="mt-0.5 text-sm font-semibold tabular-nums">
                            {cohort.publishedSessions}/{cohort.totalSessions}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">PR Pending</p>
                          <p className="mt-0.5 text-sm font-semibold tabular-nums">
                            {cohort.pendingReviews}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t pt-4">
                      <Button asChild size="sm">
                        <Link
                          to="/admin/workshops/$cohortSlug"
                          params={{ cohortSlug: cohort.slug }}
                        >
                          <Settings className="mr-1.5 h-3.5 w-3.5" />
                          Kelola Kelas
                        </Link>
                      </Button>
                      <Button variant="outline" size="sm" asChild>
                        <Link
                          to="/$locale/kelas-saya/$cohortSlug"
                          params={{ locale: 'id', cohortSlug: cohort.slug }}
                        >
                          <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                          Preview
                        </Link>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openCloneModal(cohort)}
                      >
                        <Copy className="mr-1.5 h-3.5 w-3.5" />
                        Clone Batch
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="applications" className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="status-filter" className="text-xs">
                  Status
                </Label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(e) => {
                    const value = e.target.value;
                    setStatusFilter(
                      value === 'ALL'
                        ? 'ALL'
                        : isApplicationStatus(value)
                          ? value
                          : 'ALL',
                    );
                    setCurrentPage(1);
                  }}
                  className="h-9 rounded-md border border-border bg-background px-3 text-sm"
                >
                  <option value="ALL">All statuses</option>
                  {WORKSHOP_APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {formatStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Label htmlFor="deposit-filter" className="text-xs">
                  Deposit
                </Label>
                <select
                  id="deposit-filter"
                  value={depositFilter}
                  onChange={(e) => {
                    const value = e.target.value;
                    setDepositFilter(isDepositFilter(value) ? value : 'ALL');
                    setCurrentPage(1);
                  }}
                  className="h-9 rounded-md border border-border bg-background px-3 text-sm"
                >
                  <option value="ALL">All deposit options</option>
                  <option value="WILLING">Rp 500 rb</option>
                  <option value="WAIVER_REQUESTED">Tanpa Deposit</option>
                </select>
              </div>
            </div>

            <Button
              onClick={handleExportCsv}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Total Pendaftar
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {counts.total}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Shortlisted
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {counts.shortlisted}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Confirmed Seats
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {counts.confirmed} / 10 kursi
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Tanpa Deposit
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {counts.waiver}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Applicant</TableHead>
                    <TableHead>Pengalaman</TableHead>
                    <TableHead>Deposit</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedApplications.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="h-24 text-center text-muted-foreground"
                      >
                        No workshop applications found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedApplications.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <ApplicationStatusBadge status={row.status} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{row.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {row.email}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {row.contactHandle}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col text-xs">
                            <span className="font-medium">
                              {formatQaExperience(row.qaExperience)}
                            </span>
                            <span className="text-muted-foreground">
                              {formatCodingExperience(row.codingExperience)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <DepositBadge preference={row.depositPreference} />
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(row.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {cohorts.length > 0 && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => openEnrollModal(row)}
                              >
                                <UserPlus className="mr-1 h-3.5 w-3.5" />
                                Enroll
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openReview(row)}
                            >
                              Review
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              <DataTablePagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                setPageSize={setPageSize}
                onPageChange={setCurrentPage}
                totalItems={filteredApplications.length}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Cohort Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Buat Kelas / Cohort Baru</DialogTitle>
            <DialogDescription>
              Cocok untuk batch lanjutan (misal Batch 2) atau topik baru (misal
              Ngulik Maestro).
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4 py-2"
            onSubmit={(e) => {
              e.preventDefault();
              createCohortMutation.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="cohort-title">Nama Kelas / Cohort *</Label>
              <Input
                id="cohort-title"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Ngulik Maestro — Batch 1"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cohort-slug">Slug URL *</Label>
                <Input
                  id="cohort-slug"
                  required
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  placeholder="ngulik-maestro-batch-1"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cohort-key">Course Key</Label>
                <Input
                  id="cohort-key"
                  value={newCourseKey}
                  onChange={(e) => setNewCourseKey(e.target.value)}
                  placeholder="ngulik-playwright"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cohort-subtitle">Subjudul</Label>
              <Input
                id="cohort-subtitle"
                value={newSubtitle}
                onChange={(e) => setNewSubtitle(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cohort-start">Mulai</Label>
                <Input
                  id="cohort-start"
                  value={newStartLabel}
                  onChange={(e) => setNewStartLabel(e.target.value)}
                  placeholder="Februari 2027"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cohort-cap">Kuota</Label>
                <Input
                  id="cohort-cap"
                  type="number"
                  min={1}
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cohort-status">Status</Label>
                <select
                  id="cohort-status"
                  value={newStatus}
                  onChange={(e) =>
                    setNewStatus(e.target.value as WorkshopCohortStatus)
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
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCreateOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={createCohortMutation.isPending}>
                {createCohortMutation.isPending ? 'Membuat...' : 'Buat Cohort'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Clone Cohort Dialog */}
      <Dialog
        open={Boolean(cloneSource)}
        onOpenChange={(open) => {
          if (!open) setCloneSource(null);
        }}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Clone Batch</DialogTitle>
            <DialogDescription>
              Salin struktur sesi &amp; materi dari{' '}
              <strong>{cloneSource?.title}</strong>. Semua sesi baru otomatis
              direset ke status <strong>Terkunci</strong>.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4 py-2"
            onSubmit={(e) => {
              e.preventDefault();
              cloneMutation.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="clone-title">Nama Cohort Baru *</Label>
              <Input
                id="clone-title"
                required
                value={cloneTitle}
                onChange={(e) => setCloneTitle(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="clone-slug">Slug Baru *</Label>
                <Input
                  id="clone-slug"
                  required
                  value={cloneSlug}
                  onChange={(e) => setCloneSlug(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="clone-start">Label Mulai</Label>
                <Input
                  id="clone-start"
                  value={cloneStartLabel}
                  onChange={(e) => setCloneStartLabel(e.target.value)}
                  placeholder="Maret 2027"
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
              <div>
                <Label htmlFor="clone-recordings" className="text-sm">
                  Ikut salin rekaman sesi live
                </Label>
                <p className="text-xs text-muted-foreground">
                  Secara default hanya video persiapan, slide, handout &amp; link
                  yang disalin.
                </p>
              </div>
              <Switch
                id="clone-recordings"
                checked={cloneIncludeRecordings}
                onCheckedChange={setCloneIncludeRecordings}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCloneSource(null)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={cloneMutation.isPending}>
                {cloneMutation.isPending ? 'Menyalin...' : 'Clone Cohort'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Enroll Applicant Dialog */}
      <Dialog
        open={Boolean(enrollApp)}
        onOpenChange={(open) => {
          if (!open) setEnrollApp(null);
        }}
      >
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Enroll Pendaftar ke Cohort</DialogTitle>
            <DialogDescription>
              {enrollApp?.name} ({enrollApp?.email}) akan mendapat akses ruang
              kelas dan status pendaftarannya menjadi CONFIRMED.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4 py-2"
            onSubmit={(e) => {
              e.preventDefault();
              enrollAppMutation.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="enroll-cohort">Cohort Tujuan *</Label>
              <select
                id="enroll-cohort"
                value={enrollCohortId}
                onChange={(e) => {
                  const id = e.target.value;
                  setEnrollCohortId(id);
                  const chosen = cohorts.find((c) => c.id === id);
                  if (chosen && enrollApp) {
                    setEnrollSandboxId(
                      suggestSandboxId(chosen.slug, enrollApp.name),
                    );
                  }
                }}
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
              >
                {cohorts.map((cohort) => (
                  <option key={cohort.id} value={cohort.id}>
                    {cohort.title} ({cohort.activeCount}/{cohort.capacity})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="enroll-sandbox">X-Sandbox-Id Peserta</Label>
              <Input
                id="enroll-sandbox"
                value={enrollSandboxId}
                onChange={(e) => setEnrollSandboxId(e.target.value)}
                placeholder="batch1-budi"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEnrollApp(null)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={enrollAppMutation.isPending}>
                {enrollAppMutation.isPending ? 'Memproses...' : 'Konfirmasi Enroll'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review Applicant Dialog */}
      <Dialog
        open={Boolean(selectedApplication)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DialogContent className="sm:max-w-[640px]">
          {selectedApplication && (
            <>
              <DialogHeader>
                <DialogTitle>Review Applicant</DialogTitle>
                <DialogDescription>
                  {selectedApplication.name} ·{' '}
                  {new Date(selectedApplication.createdAt).toLocaleString()}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-2">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      Email
                    </Label>
                    <div className="text-sm font-medium">
                      <a
                        href={`mailto:${selectedApplication.email}`}
                        className="flex items-center gap-1.5 text-primary hover:underline"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {selectedApplication.email}
                      </a>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      WhatsApp / Threads
                    </Label>
                    <div className="flex items-center gap-1.5 text-sm font-medium">
                      <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
                      {selectedApplication.contactHandle}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      Pengalaman QA &amp; Ngoding
                    </Label>
                    <p className="text-sm">
                      {formatQaExperience(selectedApplication.qaExperience)} ·{' '}
                      {formatCodingExperience(
                        selectedApplication.codingExperience,
                      )}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      Deposit Preference
                    </Label>
                    <div>
                      <DepositBadge
                        preference={selectedApplication.depositPreference}
                      />
                    </div>
                  </div>
                </div>

                {selectedApplication.depositPreference ===
                  'WAIVER_REQUESTED' && (
                  <div className="space-y-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 p-3">
                    <Label className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      Alasan Pengajuan Tanpa Deposit
                    </Label>
                    <p className="whitespace-pre-wrap text-sm">
                      {selectedApplication.depositWaiverReason || '-'}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Tujuan &amp; Kendala (Motivasi)
                  </Label>
                  <div className="max-h-44 overflow-y-auto whitespace-pre-wrap rounded-md border bg-muted/30 p-3 text-sm">
                    {selectedApplication.motivation}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="review-status">Status Kurasi</Label>
                    <select
                      id="review-status"
                      value={draftStatus}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (isApplicationStatus(val)) setDraftStatus(val);
                      }}
                      className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                    >
                      {WORKSHOP_APPLICATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {formatStatusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-notes">Admin Notes</Label>
                  <Textarea
                    id="review-notes"
                    rows={3}
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Catatan Readiness Gate 48 jam, link repo, atau hasil follow-up..."
                  />
                </div>
              </div>

              <DialogFooter className="flex-wrap justify-between gap-2">
                <div>
                  {cohorts.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const app = selectedApplication;
                        setSelectedId(null);
                        openEnrollModal(app);
                      }}
                    >
                      <UserPlus className="mr-1.5 h-4 w-4" />
                      Enroll ke Cohort
                    </Button>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => setSelectedId(null)}
                    disabled={updateMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      updateMutation.mutate({
                        id: selectedApplication.id,
                        status: draftStatus,
                        adminNotes: draftNotes,
                      });
                    }}
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ApplicationStatusBadge({
  status,
}: {
  status: WorkshopApplicationStatus;
}) {
  switch (status) {
    case 'APPLIED':
      return (
        <Badge
          variant="outline"
          className="border-blue-500/20 bg-blue-500/10 text-blue-600"
        >
          Applied
        </Badge>
      );
    case 'SHORTLISTED':
      return (
        <Badge
          variant="outline"
          className="border-amber-500/20 bg-amber-500/10 text-amber-600"
        >
          Shortlisted
        </Badge>
      );
    case 'INVITED':
      return (
        <Badge
          variant="outline"
          className="border-purple-500/20 bg-purple-500/10 text-purple-600"
        >
          Invited
        </Badge>
      );
    case 'CONFIRMED':
      return (
        <Badge
          variant="outline"
          className="border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
        >
          Confirmed
        </Badge>
      );
    case 'WAITLISTED':
      return <Badge variant="secondary">Waitlisted</Badge>;
    case 'DECLINED':
      return (
        <Badge
          variant="outline"
          className="border-red-500/20 bg-red-500/10 text-red-600"
        >
          Declined
        </Badge>
      );
  }
}

function DepositBadge({
  preference,
}: {
  preference: WorkshopDepositPreference;
}) {
  if (preference === 'WAIVER_REQUESTED') {
    return (
      <Badge
        variant="outline"
        className="border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
      >
        Tanpa Deposit
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
    >
      Rp 500 rb
    </Badge>
  );
}
