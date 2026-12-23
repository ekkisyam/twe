CREATE TABLE `workshop_attendance` (
	`id` text PRIMARY KEY NOT NULL,
	`cohort_id` text NOT NULL,
	`session_id` text NOT NULL,
	`enrollment_id` text NOT NULL,
	`status` text DEFAULT 'PRESENT' NOT NULL,
	`notes` text,
	`marked_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	FOREIGN KEY (`cohort_id`) REFERENCES `workshop_cohorts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`session_id`) REFERENCES `workshop_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`enrollment_id`) REFERENCES `workshop_enrollments`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "workshopAttendance_status_enum" CHECK("workshop_attendance"."status" IN ('PRESENT', 'EXCUSED', 'ABSENT'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workshop_attendance_enrollment_session` ON `workshop_attendance` (`enrollment_id`,`session_id`);--> statement-breakpoint
CREATE INDEX `idx_workshop_attendance_cohort_session` ON `workshop_attendance` (`cohort_id`,`session_id`);--> statement-breakpoint
CREATE TABLE `workshop_cohorts` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`course_key` text DEFAULT 'ngulik-playwright' NOT NULL,
	`title` text NOT NULL,
	`subtitle` text,
	`description` text,
	`status` text DEFAULT 'ACTIVE' NOT NULL,
	`schedule_summary` text,
	`start_date_label` text,
	`capacity` integer DEFAULT 10 NOT NULL,
	`live_meeting_url` text,
	`community_url` text,
	`reference_repo_url` text,
	`sut_url` text,
	`sut_docs_url` text,
	`announcement_markdown` text,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	CONSTRAINT "workshopCohorts_capacity_int32" CHECK("workshop_cohorts"."capacity" BETWEEN -2147483648 AND 2147483647),
	CONSTRAINT "workshopCohorts_status_enum" CHECK("workshop_cohorts"."status" IN ('DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workshop_cohorts_slug_unique` ON `workshop_cohorts` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_workshop_cohorts_status` ON `workshop_cohorts` (`status`);--> statement-breakpoint
CREATE INDEX `idx_workshop_cohorts_course_key` ON `workshop_cohorts` (`course_key`);--> statement-breakpoint
CREATE TABLE `workshop_enrollments` (
	`id` text PRIMARY KEY NOT NULL,
	`cohort_id` text NOT NULL,
	`user_id` text,
	`application_id` text,
	`email` text NOT NULL,
	`display_name` text,
	`status` text DEFAULT 'ACTIVE' NOT NULL,
	`sandbox_id` text,
	`github_repo_url` text,
	`mentor_notes` text,
	`enrolled_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	FOREIGN KEY (`cohort_id`) REFERENCES `workshop_cohorts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`application_id`) REFERENCES `workshop_applications`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "workshopEnrollments_status_enum" CHECK("workshop_enrollments"."status" IN ('ACTIVE', 'OBSERVER', 'GRADUATED', 'REVOKED'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workshop_enrollments_cohort_email` ON `workshop_enrollments` (`cohort_id`,`email`);--> statement-breakpoint
CREATE INDEX `idx_workshop_enrollments_user` ON `workshop_enrollments` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_workshop_enrollments_email` ON `workshop_enrollments` (`email`);--> statement-breakpoint
CREATE INDEX `idx_workshop_enrollments_cohort_status` ON `workshop_enrollments` (`cohort_id`,`status`);--> statement-breakpoint
CREATE TABLE `workshop_resources` (
	`id` text PRIMARY KEY NOT NULL,
	`cohort_id` text NOT NULL,
	`session_id` text,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`url` text NOT NULL,
	`duration_label` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_visible` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	FOREIGN KEY (`cohort_id`) REFERENCES `workshop_cohorts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`session_id`) REFERENCES `workshop_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "workshopResources_sortOrder_int32" CHECK("workshop_resources"."sort_order" BETWEEN -2147483648 AND 2147483647),
	CONSTRAINT "workshopResources_isVisible_boolean" CHECK("workshop_resources"."is_visible" IN (0, 1)),
	CONSTRAINT "workshopResources_kind_enum" CHECK("workshop_resources"."kind" IN ('PRE_CLASS_VIDEO', 'RECORDING', 'BONUS_VIDEO', 'SLIDES', 'HANDOUT', 'CHECKPOINT_REPO', 'LINK'))
);
--> statement-breakpoint
CREATE INDEX `idx_workshop_resources_cohort_session` ON `workshop_resources` (`cohort_id`,`session_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `workshop_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`cohort_id` text NOT NULL,
	`slug` text NOT NULL,
	`session_number` integer DEFAULT 0 NOT NULL,
	`title` text NOT NULL,
	`summary` text,
	`core_components` text,
	`duration_label` text,
	`scheduled_at` integer,
	`schedule_label` text,
	`status` text DEFAULT 'LOCKED' NOT NULL,
	`meeting_url` text,
	`checkpoint_branch` text,
	`content_markdown` text DEFAULT '' NOT NULL,
	`assignment_title` text,
	`assignment_markdown` text,
	`assignment_enabled` integer DEFAULT true NOT NULL,
	`requires_ci_url` integer DEFAULT false NOT NULL,
	`requires_self_check` integer DEFAULT false NOT NULL,
	`practice_slugs` text,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	FOREIGN KEY (`cohort_id`) REFERENCES `workshop_cohorts`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "workshopSessions_sessionNumber_int32" CHECK("workshop_sessions"."session_number" BETWEEN -2147483648 AND 2147483647),
	CONSTRAINT "workshopSessions_status_enum" CHECK("workshop_sessions"."status" IN ('DRAFT', 'LOCKED', 'PUBLISHED')),
	CONSTRAINT "workshopSessions_assignmentEnabled_boolean" CHECK("workshop_sessions"."assignment_enabled" IN (0, 1)),
	CONSTRAINT "workshopSessions_requiresCiUrl_boolean" CHECK("workshop_sessions"."requires_ci_url" IN (0, 1)),
	CONSTRAINT "workshopSessions_requiresSelfCheck_boolean" CHECK("workshop_sessions"."requires_self_check" IN (0, 1)),
	CONSTRAINT "workshopSessions_practiceSlugs_json" CHECK("workshop_sessions"."practice_slugs" IS NULL OR json_valid("workshop_sessions"."practice_slugs"))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workshop_sessions_cohort_slug` ON `workshop_sessions` (`cohort_id`,`slug`);--> statement-breakpoint
CREATE INDEX `idx_workshop_sessions_cohort_order` ON `workshop_sessions` (`cohort_id`,`session_number`);--> statement-breakpoint
CREATE TABLE `workshop_submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`cohort_id` text NOT NULL,
	`session_id` text NOT NULL,
	`enrollment_id` text NOT NULL,
	`user_id` text,
	`submission_url` text NOT NULL,
	`ci_run_url` text,
	`notes` text,
	`checklist_local_green` integer DEFAULT false NOT NULL,
	`checklist_no_bad_waits` integer DEFAULT false NOT NULL,
	`checklist_no_secrets` integer DEFAULT false NOT NULL,
	`self_check_json` text,
	`status` text DEFAULT 'SUBMITTED' NOT NULL,
	`mentor_feedback` text,
	`reviewed_at` integer,
	`created_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	`updated_at` integer DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)) NOT NULL,
	FOREIGN KEY (`cohort_id`) REFERENCES `workshop_cohorts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`session_id`) REFERENCES `workshop_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`enrollment_id`) REFERENCES `workshop_enrollments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "workshopSubmissions_checklistLocalGreen_boolean" CHECK("workshop_submissions"."checklist_local_green" IN (0, 1)),
	CONSTRAINT "workshopSubmissions_checklistNoBadWaits_boolean" CHECK("workshop_submissions"."checklist_no_bad_waits" IN (0, 1)),
	CONSTRAINT "workshopSubmissions_checklistNoSecrets_boolean" CHECK("workshop_submissions"."checklist_no_secrets" IN (0, 1)),
	CONSTRAINT "workshopSubmissions_selfCheckJson_json" CHECK("workshop_submissions"."self_check_json" IS NULL OR json_valid("workshop_submissions"."self_check_json")),
	CONSTRAINT "workshopSubmissions_status_enum" CHECK("workshop_submissions"."status" IN ('SUBMITTED', 'REVIEWED', 'NEEDS_REVISION'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_workshop_submissions_enrollment_session` ON `workshop_submissions` (`enrollment_id`,`session_id`);--> statement-breakpoint
CREATE INDEX `idx_workshop_submissions_cohort_session` ON `workshop_submissions` (`cohort_id`,`session_id`);