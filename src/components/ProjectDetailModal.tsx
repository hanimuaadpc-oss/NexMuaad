import { ExternalLink, X } from 'lucide-react';
import { ProjectVisual } from './ProjectVisuals';
import { sanitizeHref, type ProjectRecord, type ThemeMode } from '../types/models';

interface ProjectDetailModalProps {
  project: ProjectRecord | null;
  theme: ThemeMode;
  onClose: () => void;
  onDiscussProject: (projectTitle: string) => void;
}

export function ProjectDetailModal({
  project,
  theme,
  onClose,
  onDiscussProject,
}: ProjectDetailModalProps) {
  if (!project) return null;

  const safeUrl = sanitizeHref(project.projectUrl);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-theme surface-main"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-theme">
          <div className="flex items-center gap-2 text-xs font-mono-tech text-theme-muted">
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span className="text-accent">{project.status}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="w-9 h-9 inline-flex items-center justify-center border border-theme hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ProjectVisual
          type={project.visualType}
          title={project.title}
          theme={theme}
          coverImageUrl={project.coverImageUrl}
        />

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-3">
            <h2 id="project-modal-title" className="text-2xl sm:text-3xl font-bold tracking-tight">
              {project.title}
            </h2>
            <p className="text-sm sm:text-base text-theme-muted leading-relaxed">
              {project.description}
            </p>
          </div>

          <div className="border-t border-theme pt-5 space-y-2">
            <p className="font-mono-tech text-xs text-theme-muted">Technologies</p>
            <p className="text-sm leading-relaxed">
              {project.technologies.join(' · ')}
            </p>
          </div>

          <div className="border-t border-theme pt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onDiscussProject(project.title)}
              className="btn-primary px-5 py-2.5 text-sm cursor-pointer"
            >
              Discuss a Similar Project
            </button>
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium border border-theme hover:border-[var(--border-strong)]"
              >
                <span>Open Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
