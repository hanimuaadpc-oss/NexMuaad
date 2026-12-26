import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Code2,
  Database,
  Layers,
  Terminal,
} from 'lucide-react';
import { HeroTechnicalVisual, ProjectVisual, ServiceSchematic } from './ProjectVisuals';
import { ProjectDetailModal } from './ProjectDetailModal';
import { TECHNOLOGY_GROUPS, WHY_NEXMUAAD_PILLARS } from '../lib/seedData';
import type {
  ProjectRecord,
  ServiceCategory,
  ServiceRecord,
  SiteContentRecord,
  ThemeMode,
} from '../types/models';

interface PublicSiteProps {
  theme: ThemeMode;
  services: ServiceRecord[];
  projects: ProjectRecord[];
  siteContent: SiteContentRecord;
  onStartProject: (serviceCategory?: ServiceCategory, projectNote?: string) => void;
}

const TECH_ICONS = [Layers, Terminal, Database, Code2];

export function PublicSite({
  theme,
  services,
  projects,
  siteContent,
  onStartProject,
}: PublicSiteProps) {
  const [expandedServiceId, setExpandedServiceId] = useState<string | null>(
    services[0]?.id ?? null,
  );
  const [projectCategory, setProjectCategory] = useState<string>('ALL');
  const [selectedProject, setSelectedProject] = useState<ProjectRecord | null>(null);

  const visibleServices = useMemo(
    () => [...services].filter((s) => s.published).sort((a, b) => a.displayOrder - b.displayOrder),
    [services],
  );

  const visibleProjects = useMemo(
    () => projects.filter((p) => p.published),
    [projects],
  );

  const categories = useMemo(() => {
    const unique = new Set<string>(visibleProjects.map((p) => p.category));
    return ['ALL', ...Array.from(unique)];
  }, [visibleProjects]);

  const filteredProjects = useMemo(() => {
    if (projectCategory === 'ALL') return visibleProjects;
    return visibleProjects.filter((p) => p.category === projectCategory);
  }, [visibleProjects, projectCategory]);

  const mapServiceTitleToCategory = (title: string): ServiceCategory => {
    if (title.toLowerCase().includes('e-commerce')) return 'E-Commerce Development';
    if (title.toLowerCase().includes('business')) return 'Business Websites & Digital Solutions';
    return 'Full-Stack Web Development';
  };

  return (
    <main>
      {/* HERO SECTION */}
      <section id="home" className="border-b border-theme">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-between gap-10"
            >
              <div className="space-y-6">
                <p className="font-mono-tech text-xs text-accent tracking-wide">
                  NEXMUAAD · DIGITAL SOLUTIONS
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-bold leading-[1.06] tracking-[-0.03em] [text-wrap:balance]">
                  {siteContent.heroHeadline}
                </h1>
                <p className="text-base sm:text-lg text-theme-muted leading-relaxed max-w-xl">
                  {siteContent.heroDescription}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onStartProject()}
                    className="btn-primary inline-flex items-center gap-2 px-6 py-3.5 text-sm cursor-pointer"
                  >
                    <span>Start a Project</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#services"
                    className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold border border-theme hover:border-[var(--border-strong)] transition-colors"
                  >
                    Explore Services
                  </a>
                </div>
              </div>

              {/* Three Service Indicators */}
              <div className="border-t border-theme pt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  ['01', 'Full-Stack Development'],
                  ['02', 'E-Commerce Development'],
                  ['03', 'Business Solutions'],
                ].map(([num, label]) => (
                  <div key={num} className="space-y-1">
                    <p className="font-mono-tech text-xs text-accent tabular-nums">{num}</p>
                    <p className="text-sm font-medium">{label}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <HeroTechnicalVisual theme={theme} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* SERVICES SECTION */}
      <section id="services" className="border-b border-theme">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-24 space-y-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono-tech text-xs text-accent">Services</p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Three core engineering capabilities.
              </h2>
            </div>
            <p className="text-sm text-theme-muted max-w-sm">
              Every service is tailored to operational requirements. NEXMUAAD collects no online payments on this site.
            </p>
          </div>

          <div className="space-y-0 border-t border-theme">
            {visibleServices.map((service, idx) => {
              const isExpanded = expandedServiceId === service.id;
              return (
                <article
                  key={service.id}
                  className="border-b border-theme py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                >
                  <div className="lg:col-span-7 space-y-5">
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono-tech text-sm text-accent tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                        {service.title}
                      </h3>
                    </div>
                    <p className="text-base text-theme-muted leading-relaxed max-w-xl">
                      {service.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => onStartProject(mapServiceTitleToCategory(service.title))}
                        className="btn-primary px-5 py-2.5 text-sm cursor-pointer"
                      >
                        Discuss Your Project
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedServiceId(isExpanded ? null : service.id)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-theme hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        <span>{isExpanded ? 'Hide Scope' : `View Scope (${service.features.length})`}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="pt-4 border-t border-theme/70">
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-theme-muted">
                          {service.features.map((feat) => (
                            <li key={feat} className="flex items-start gap-2.5">
                              <span className="font-mono-tech text-accent text-xs mt-1">—</span>
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5">
                    <div className="border border-theme surface-secondary p-4">
                      <ServiceSchematic type={service.visualType} theme={theme} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* PROJECTS PORTFOLIO SECTION */}
      <section id="projects" className="border-b border-theme">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-24 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono-tech text-xs text-accent">Selected Projects</p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Concepts, prototypes, and system builds.
              </h2>
              <p className="text-sm text-theme-muted">
                Presented transparently as concepts or prototypes unless marked deployed.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 border border-theme surface-secondary">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setProjectCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    projectCategory === cat
                      ? 'bg-[var(--accent-fill)] text-[var(--accent-on-fill)]'
                      : 'text-theme-muted hover:text-[var(--text-main)]'
                  }`}
                >
                  {cat === 'ALL' ? 'All Projects' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="group border border-theme surface-main flex flex-col justify-between transition-colors hover:border-[var(--border-strong)]"
              >
                <div>
                  <ProjectVisual
                    type={project.visualType}
                    title={project.title}
                    theme={theme}
                    coverImageUrl={project.coverImageUrl}
                  />
                  <div className="p-6 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-mono-tech text-theme-muted">
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-accent">{project.status}</span>
                    </div>
                    <h3 className="text-xl font-bold tracking-tight">{project.title}</h3>
                    <p className="text-sm text-theme-muted leading-relaxed">
                      {project.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-theme/70 space-y-4">
                  <p className="text-xs text-theme-muted truncate">
                    {project.technologies.join(' · ')}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:opacity-80 cursor-pointer"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* WHY WORK WITH NEXMUAAD */}
      <section className="border-b border-theme surface-secondary">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-24 space-y-12">
          <div className="space-y-3 max-w-2xl">
            <p className="font-mono-tech text-xs text-accent">Approach</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Why work with NEXMUAAD.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-theme">
            {WHY_NEXMUAAD_PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                className="p-7 border-r border-b border-theme surface-main space-y-3"
              >
                <p className="font-mono-tech text-xs text-accent tabular-nums">{pillar.index}</p>
                <h3 className="text-lg font-bold tracking-tight">{pillar.title}</h3>
                <p className="text-sm text-theme-muted leading-relaxed">{pillar.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="border-b border-theme">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="font-mono-tech text-xs text-accent">About</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Haani Muaad</h2>
            <p className="text-sm font-medium text-theme-muted">{siteContent.aboutTitle}</p>
          </div>
          <div className="lg:col-span-7 space-y-6">
            <p className="text-base sm:text-lg leading-relaxed text-[var(--text-main)]">
              {siteContent.aboutDescription}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-theme">
              <div className="space-y-2">
                <p className="font-mono-tech text-xs text-accent">Technical Interests</p>
                <p className="text-sm text-theme-muted leading-relaxed">
                  Full-stack architecture, operational business systems, clean interface design, and practical workflow automation.
                </p>
              </div>
              <div className="space-y-2">
                <p className="font-mono-tech text-xs text-accent">Development Approach</p>
                <p className="text-sm text-theme-muted leading-relaxed">
                  Understand the core problem first, model clear data structures, keep interfaces readable, and verify security before delivery.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TECHNOLOGIES SECTION */}
      <section className="border-b border-theme surface-secondary">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-24 space-y-12">
          <div className="space-y-3 max-w-2xl">
            <p className="font-mono-tech text-xs text-accent">Technologies</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Stack and development tools.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TECHNOLOGY_GROUPS.map((group, idx) => {
              const Icon = TECH_ICONS[idx % TECH_ICONS.length];
              return (
                <div key={group.name} className="border border-theme surface-main p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-theme pb-3">
                    <h3 className="text-sm font-bold">{group.name}</h3>
                    <Icon className="w-4 h-4 text-accent" />
                  </div>
                  <ul className="space-y-2 text-sm text-theme-muted font-mono-tech">
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTACT / INQUIRY CALL TO ACTION */}
      <section id="contact" className="max-w-7xl mx-auto px-5 sm:px-8 pt-20 sm:pt-24">
        <div className="border border-theme surface-main bg-tech-grid p-8 sm:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <p className="font-mono-tech text-xs text-accent">Project Inquiry</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight [text-wrap:balance]">
              Have a project idea or business workflow to build?
            </h2>
            <p className="text-base text-theme-muted leading-relaxed">
              Submit your project brief directly without creating an account. You will receive a unique
              reference ID immediately upon submission.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onStartProject()}
              className="btn-primary inline-flex items-center gap-2 px-7 py-3.5 text-sm cursor-pointer"
            >
              <span>Start a Project</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <ProjectDetailModal
        project={selectedProject}
        theme={theme}
        onClose={() => setSelectedProject(null)}
        onDiscussProject={(title) => {
          setSelectedProject(null);
          onStartProject(undefined, title);
        }}
      />
    </main>
  );
}
