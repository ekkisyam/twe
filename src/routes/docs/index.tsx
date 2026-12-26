import { createFileRoute, Link } from '@tanstack/react-router';
import {
  FileText,
  Code,
  BookOpen,
  GitBranch,
  ExternalLink,
} from 'lucide-react';

export const Route = createFileRoute('/docs/')({
  component: DocsIndexPage,
});

const docLinks = [
  {
    title: 'API Documentation',
    description: 'Interactive Swagger UI for exploring our REST API endpoints',
    href: '/docs/api',
    icon: Code,
    internal: true,
  },
  {
    title: 'Product Requirements',
    description: 'PRD - Features, user flows, and product vision',
    href: 'https://github.com/ekkisyam/twe/blob/main/docs/PRD.md',
    icon: FileText,
    internal: false,
  },
  {
    title: 'Technical Design',
    description: 'TDD - Architecture, database schema, and technical decisions',
    href: 'https://github.com/ekkisyam/twe/blob/main/docs/TDD.md',
    icon: GitBranch,
    internal: false,
  },
  {
    title: 'Challenge Progression',
    description: 'Learning path from Manual QA to Automation Engineer',
    href: 'https://github.com/ekkisyam/twe/blob/main/docs/challenge_progression.md',
    icon: BookOpen,
    internal: false,
  },
];

function DocsIndexPage() {
  return (
    <div className="min-h-screen bg-[var(--warm-canvas)] text-[var(--graphite)]">
      <div className="mx-auto max-w-5xl px-6 py-12">
        {/* Header */}
        <div className="mb-12 text-center">
          <h1 className="mb-4 text-4xl font-semibold tracking-[-0.03em]">
            Documentation
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-[var(--muted-graphite)]">
            Explore the technical documentation, API reference, and learning
            resources for TestingWithEkki.
          </p>
        </div>

        {/* Doc Links Grid */}
        <div className="mb-16 grid gap-6 md:grid-cols-2">
          {docLinks.map((doc) => {
            const Icon = doc.icon;
            const LinkComponent = doc.internal ? Link : 'a';
            const linkProps = doc.internal
              ? { to: doc.href }
              : {
                  href: doc.href,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                };

            return (
              <LinkComponent
                key={doc.title}
                {...linkProps}
                className="group rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-6 transition-[border-color,box-shadow] duration-200 ease-(--ease-ui-out) hover:border-[var(--brand-orange)]/45 hover:shadow-sm"
              >
                <div className="flex items-start gap-4">
                  <div className="rounded-lg bg-[var(--orange-tint)] p-3">
                    <Icon className="h-6 w-6 text-[var(--brand-orange-text)]" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold transition-colors group-hover:text-[var(--brand-orange-text)]">
                        {doc.title}
                      </h2>
                      {!doc.internal && (
                        <ExternalLink className="h-4 w-4 text-[var(--muted-graphite)]" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[var(--muted-graphite)]">
                      {doc.description}
                    </p>
                  </div>
                </div>
              </LinkComponent>
            );
          })}
        </div>

        {/* Practice Section */}
        <div className="rounded-xl border border-[var(--soft-border)] bg-[var(--paper-surface)] p-8">
          <h2 className="mb-2 text-2xl font-semibold tracking-[-0.02em]">
            Practice
          </h2>
          <p className="mb-6 text-[var(--muted-graphite)]">
            Browse the current hands-on practice catalog and its progressive
            tracks in the main app.
          </p>
          <div className="mt-6 border-t border-[var(--soft-border)] pt-6">
            <Link
              to="/$locale/practice"
              params={{ locale: 'en' }}
              className="inline-flex items-center gap-2 font-medium text-[var(--brand-orange-text)] hover:underline"
            >
              Browse Practice →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
