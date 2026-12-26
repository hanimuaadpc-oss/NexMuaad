import { useCallback, useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { PublicSite } from './components/PublicSite';
import { InquiryPage } from './components/InquiryPage';
import { AdminConsole } from './components/AdminConsole';
import { db } from './lib/firebase';
import { DEFAULT_SITE_CONTENT, INITIAL_PROJECTS, INITIAL_SERVICES } from './lib/seedData';
import type {
  ProjectRecord,
  ServiceCategory,
  ServiceRecord,
  SiteContentRecord,
  ThemeMode,
} from './types/models';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem('nexmuaad-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [path, setPath] = useState<string>(() => window.location.pathname || '/');
  const [inquiryService, setInquiryService] = useState<ServiceCategory | undefined>(undefined);
  const [inquiryProjectNote, setInquiryProjectNote] = useState<string | undefined>(undefined);

  const [services, setServices] = useState<ServiceRecord[]>(INITIAL_SERVICES);
  const [projects, setProjects] = useState<ProjectRecord[]>(INITIAL_PROJECTS);
  const [siteContent, setSiteContent] = useState<SiteContentRecord>(DEFAULT_SITE_CONTENT);

  // Sync theme to documentElement & localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('nexmuaad-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Listen to browser history navigation
  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load published services, projects, and site copy from Firestore (fallback gracefully to canonical initial content if empty)
  useEffect(() => {
    let active = true;
    async function loadPublicCatalog() {
      try {
        const [svcSnap, projSnap, contentSnap] = await Promise.all([
          getDocs(query(collection(db, 'services'), where('published', '==', true), orderBy('displayOrder', 'asc'), limit(20))),
          getDocs(query(collection(db, 'projects'), where('published', '==', true), orderBy('createdAt', 'desc'), limit(40))),
          getDoc(doc(db, 'siteContent', 'main')),
        ]);
        if (!active) return;
        if (!svcSnap.empty) {
          setServices(svcSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRecord, 'id'>) })));
        }
        if (!projSnap.empty) {
          setProjects(projSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectRecord, 'id'>) })));
        }
        if (contentSnap.exists()) {
          setSiteContent({ id: 'main', ...(contentSnap.data() as Omit<SiteContentRecord, 'id'>) });
        }
      } catch {
        // Keep canonical initial content displayed cleanly
      }
    }
    void loadPublicCatalog();
    return () => {
      active = false;
    };
  }, [path]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const navigate = useCallback((nextPath: string, sectionId?: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
      setPath(nextPath);
    }
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleStartProject = useCallback(
    (serviceCategory?: ServiceCategory, projectNote?: string) => {
      setInquiryService(serviceCategory);
      setInquiryProjectNote(projectNote);
      navigate('/start-project');
    },
    [navigate],
  );

  // Separate protected Admin Console route
  if (path.startsWith('/admin')) {
    return (
      <ErrorBoundary>
        <AdminConsole
          theme={theme}
          onToggleTheme={toggleTheme}
          onExitToSite={() => navigate('/')}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen surface-main flex flex-col">
        <Navbar
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigate={navigate}
          activePath={path}
        />

        <div className="flex-1">
          {path === '/start-project' ? (
            <InquiryPage
              initialService={inquiryService}
              initialProjectNote={inquiryProjectNote}
              onBack={() => navigate('/')}
            />
          ) : (
            <PublicSite
              theme={theme}
              services={services}
              projects={projects}
              siteContent={siteContent}
              onStartProject={handleStartProject}
            />
          )}
        </div>

        <Footer theme={theme} siteContent={siteContent} onNavigate={navigate} />
      </div>
    </ErrorBoundary>
  );
}
