const ALLOWED = {
  common: [],
  prisma: ['common'],
  events: ['common'],
  health: ['common', 'prisma'],
  identity: ['common', 'prisma'],
  catalog: ['common', 'prisma'],
  geo: ['common'],
  payment: ['common', 'prisma'],
  loyalty: ['common', 'prisma', 'events', 'payment'],
  ordering: [
    'common',
    'prisma',
    'events',
    'catalog',
    'geo',
    'payment',
    'loyalty',
  ],
  delivery: ['common', 'prisma', 'events', 'catalog', 'geo', 'ordering'],
  notification: ['common', 'prisma', 'events', 'ordering', 'loyalty'],
  review: ['common', 'prisma', 'catalog', 'ordering', 'delivery'],
};

const MODULES = Object.keys(ALLOWED);
const GENERATED = '^src/generated/';

const moduleRules = Object.entries(ALLOWED).map(([name, allowed]) => ({
  name: `module-${name}`,
  severity: 'error',
  comment: `${name} may only depend on: ${allowed.join(', ') || 'nothing'}`,
  from: { path: `^src/${name}/` },
  to: {
    path: '^src/',
    pathNot: `^src/(${[name, ...allowed, 'generated'].join('|')})/`,
  },
}));

module.exports = {
  forbidden: [
    {
      name: 'unknown-module',
      severity: 'error',
      comment: 'Every folder in src/ must be listed in ALLOWED',
      from: {
        path: '^src/[^/]+/',
        pathNot: `^src/(${[...MODULES, 'generated'].join('|')})/`,
      },
      to: {},
    },
    ...moduleRules,
    {
      name: 'module-internals',
      severity: 'error',
      comment: 'Other modules may only import the root files of a module',
      from: { path: '^src/([^/]+)/' },
      to: { path: '^src/[^/]+/[^/]+/', pathNot: '^src/($1|generated)/' },
    },
    {
      name: 'root-internals',
      severity: 'error',
      comment: 'Root files may only import the root files of a module',
      from: { path: '^src/[^/]+\\.ts$' },
      to: { path: '^src/[^/]+/[^/]+/' },
    },
    {
      name: 'generated-client',
      severity: 'error',
      comment:
        'Only PrismaService and infrastructure code use the Prisma client',
      from: { pathNot: '^src/(prisma|[^/]+/infrastructure)/' },
      to: { path: GENERATED },
    },
    {
      name: 'pure-domain',
      severity: 'error',
      comment: 'Domain code depends only on its own domain folder and common',
      from: { path: '^src/([^/]+)/domain/' },
      to: { path: '^src/', pathNot: '^src/($1/domain|common)/' },
    },
    {
      name: 'pure-domain-packages',
      severity: 'error',
      comment: 'Domain code must not depend on NestJS or Prisma',
      from: { path: '^src/[^/]+/domain/' },
      to: { path: '(^|/)node_modules/(@nestjs|@prisma|prisma)/' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: ['node_modules', GENERATED] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
    skipAnalysisNotInRules: true,
  },
};
