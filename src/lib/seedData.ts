import type { ProjectRecord, ServiceRecord, SiteContentRecord } from '../types/models';

export const DEFAULT_SITE_CONTENT: SiteContentRecord = {
  id: 'main',
  heroHeadline: 'Digital Solutions. Engineered to Perform.',
  heroDescription:
    "I'm Haani Muaad, a technical enthusiast and web developer building modern websites, powerful web applications and intelligent business solutions.",
  aboutTitle: 'Technical Enthusiast | Web Developer | Digital Problem Solver',
  aboutDescription:
    "I'm passionate about exploring technology, developing web applications and transforming ideas into practical digital solutions. My focus is on building functional, modern and purposeful technology that solves real-world problems.",
  contactEmail: 'contact@nexmuaad.com',
  githubUrl: 'https://github.com/',
  linkedinUrl: 'https://linkedin.com/',
};

export const INITIAL_SERVICES: ServiceRecord[] = [
  {
    id: 'full-stack-web-development',
    slug: 'full-stack-web-development',
    title: 'Full-Stack Web Development',
    description:
      'Complete web applications engineered to support your business operations, workflows and digital growth.',
    features: [
      'Custom frontend development',
      'Backend development',
      'Admin panels',
      'ERP systems',
      'CRM systems',
      'Database architecture',
      'User authentication',
      'Role-based access control',
      'Custom dashboards',
      'Business management systems',
      'API development and integration',
      'Automation systems',
    ],
    visualType: 'fullstack',
    displayOrder: 1,
    published: true,
  },
  {
    id: 'e-commerce-development',
    slug: 'e-commerce-development',
    title: 'E-Commerce Development',
    description:
      'Modern online shopping experiences designed to simplify product management, customer experience and business operations.',
    features: [
      'Custom e-commerce websites',
      'Product catalogues',
      'Shopping cart',
      'Order management',
      'Inventory management',
      'Customer accounts',
      'Admin dashboard',
      'Payment gateway integration for client projects',
      'Sales analytics',
      'Product management',
      'Delivery and order tracking integrations',
    ],
    visualType: 'ecommerce',
    displayOrder: 2,
    published: true,
  },
  {
    id: 'business-websites-digital-solutions',
    slug: 'business-websites-digital-solutions',
    title: 'Business Websites & Digital Solutions',
    description:
      'Purpose-built websites and digital tools that solve real business problems.',
    features: [
      'Business websites',
      'Service websites',
      'Portfolio websites',
      'Landing pages',
      'Booking systems',
      'Appointment management',
      'Custom web applications',
      'ERP and CRM solutions',
      'Workflow automation',
      'Business problem-solving systems',
      'Custom digital platforms',
    ],
    visualType: 'business',
    displayOrder: 3,
    published: true,
  },
];

export const INITIAL_PROJECTS: ProjectRecord[] = [
  {
    id: 'ethikko',
    title: 'ETHIKKO',
    description:
      'Smart public transportation application concept focused on route visibility, real-time stop guidance, and clearer commuter coordination across local transit networks.',
    category: 'Mobility & Smart Transit',
    status: 'CONCEPT',
    technologies: ['TypeScript', 'React', 'Tailwind CSS', 'PostgreSQL', 'API Development'],
    visualType: 'ethikko',
    featured: true,
    published: true,
  },
  {
    id: 'caliph-super-league',
    title: 'Caliph Super League',
    description:
      'Football league management and live scoreboard system prototype designed for fixture scheduling, match events, standings calculation, and organizer dashboards.',
    category: 'Sports Operations Platform',
    status: 'PROTOTYPE',
    technologies: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Node.js', 'Authentication'],
    visualType: 'csl',
    featured: true,
    published: true,
  },
  {
    id: 'emberon',
    title: 'EMBERON',
    description:
      'Electricity-free heating product concept presented through an engineered technical overview, material specification layout, and thermal design documentation.',
    category: 'Product Engineering Concept',
    status: 'CONCEPT',
    technologies: ['HTML', 'CSS', 'JavaScript', 'React', 'Tailwind CSS'],
    visualType: 'emberon',
    featured: true,
    published: true,
  },
];

export const TECHNOLOGY_GROUPS = [
  {
    name: 'Frontend',
    items: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Tailwind CSS'],
  },
  {
    name: 'Backend',
    items: ['Node.js', 'API Development', 'Server-Side Development'],
  },
  {
    name: 'Database & Services',
    items: ['Firebase Firestore', 'Supabase', 'PostgreSQL', 'Authentication Systems'],
  },
  {
    name: 'Development Tools',
    items: ['Git', 'GitHub', 'VS Code', 'Vercel'],
  },
] as const;

export const WHY_NEXMUAAD_PILLARS = [
  {
    index: '01',
    title: 'Structured Engineering',
    body: 'Every project starts with clean data architecture, clear user flows, and maintainable code built for real operational use.',
  },
  {
    index: '02',
    title: 'Purpose-Built Interfaces',
    body: 'Minimal, high-contrast interfaces tailored to how your visitors and staff actually work—free from decorative clutter.',
  },
  {
    index: '03',
    title: 'Security By Default',
    body: 'Role-based access controls, validated inputs, and isolated administrative consoles protect business and client records.',
  },
  {
    index: '04',
    title: 'Direct Founder Collaboration',
    body: 'Work directly with Haani Muaad from scoping and architecture through delivery and ongoing refinement.',
  },
] as const;
