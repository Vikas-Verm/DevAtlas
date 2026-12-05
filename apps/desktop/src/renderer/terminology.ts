export interface TerminologyEntry {
  label: string;
  what: string;
  useful: string;
  example: string;
  limitation: string;
}

export const TERMINOLOGY: Record<string, TerminologyEntry> = {
  'ES import': {
    label: 'ES import',
    what: 'A static ECMAScript module import declaration.',
    useful: 'It records a declared source relationship and imported names.',
    example: "import { user } from './user';",
    limitation: 'Static syntax does not prove that a module loads at runtime.',
  },
  'CommonJS require': {
    label: 'CommonJS require',
    what: 'A CommonJS module load using a literal package or relative specifier.',
    useful: 'It captures older Node.js dependency syntax.',
    example: "const express = require('express');",
    limitation: 'Computed and dynamic requires remain unresolved.',
  },
  'Re-export': {
    label: 'Re-export',
    what: 'A module declaration that exposes a binding from another module.',
    useful: 'It shows how public module surfaces are assembled.',
    example: "export { user } from './user';",
    limitation: 'Binding semantics are not resolved beyond the validated snapshot.',
  },
  'Export declaration': {
    label: 'Export declaration',
    what: 'A declaration made available from the current module.',
    useful: 'It records the module’s observed exported surface.',
    example: 'export function start() {}',
    limitation: 'Exporting does not prove a consumer or runtime use.',
  },
  'Call site': {
    label: 'Call site',
    what: 'A syntactic function or method call expression.',
    useful: 'It provides an input for later relationship analysis.',
    example: 'service.start();',
    limitation: 'The receiver and runtime target are not semantically resolved.',
  },
  Unresolved: {
    label: 'Unresolved',
    what: 'Evidence whose target cannot be safely determined from the current snapshot.',
    useful: 'It makes uncertainty visible instead of inventing a relationship.',
    example: "import './dynamic-' + name;",
    limitation: 'No target is authorized or claimed.',
  },
  Internal: {
    label: 'Internal',
    what: 'A relationship whose target is another file in the same validated project snapshot.',
    useful: 'It shows project-local structure without probing arbitrary paths.',
    example: "import { user } from './user';",
    limitation: 'Static resolution does not prove runtime loading.',
  },
  External: {
    label: 'External',
    what: 'A package or module specifier that is not resolved to a project file.',
    useful: 'It separates declared package dependencies from project-local relationships.',
    example: "import express from 'express';",
    limitation: 'Installation and runtime availability are not checked.',
  },
  'API endpoint': {
    label: 'API endpoint',
    what: 'A method and path registered by a recognized Express application or router call.',
    useful: 'It provides a bounded map of declared HTTP route evidence.',
    example: "app.get('/health', handler);",
    limitation: 'A declaration does not prove the server runs or the endpoint is reachable.',
  },
  Route: {
    label: 'Route',
    what: 'A registered method and path on a recognized Express app or router.',
    useful: 'It summarizes declared request handling entry points.',
    example: "router.post('/users', createUser);",
    limitation: 'Runtime reachability and middleware effectiveness are not verified.',
  },
  Handler: {
    label: 'Handler',
    what: 'A function reference supplied to a route or middleware registration.',
    useful: 'It links registration syntax to a bounded declaration reference.',
    example: "app.get('/health', health);",
    limitation: 'The reference is syntactic and not executed or semantically resolved.',
  },
  Middleware: {
    label: 'Middleware',
    what: 'A function or reference passed to an Express use or route registration call.',
    useful: 'It records apparent registration order and scope.',
    example: 'app.use(auth);',
    limitation: 'Registration does not prove execution or security effectiveness.',
  },
  Controller: {
    label: 'Controller',
    what: 'A declaration classified by a conservative Controller-name heuristic.',
    useful: 'It highlights likely request-handling declarations for review.',
    example: 'class UserController {}',
    limitation: 'The classification is inferred and runtime role is not verified.',
  },
  Service: {
    label: 'Service',
    what: 'A declaration classified by a conservative Service-name heuristic.',
    useful: 'It highlights likely reusable application service declarations.',
    example: 'class UserService {}',
    limitation: 'The classification is inferred and business behavior is not established.',
  },
  'Frontend component': {
    label: 'Frontend component',
    what: 'A supported TSX class or uppercase function containing JSX syntax.',
    useful: 'It identifies component-shaped syntax for local review.',
    example: 'function UserCard() { return <div />; }',
    limitation: 'Framework mounting and rendering behavior are not verified.',
  },
};
