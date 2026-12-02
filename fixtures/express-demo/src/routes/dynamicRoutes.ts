import type { Express } from 'express';

export function registerDynamicReportRoute(app: Express, resourceName = 'dynamic-reports'): void {
  const route = `/api/${resourceName}/:id`;
  app.get(route, (req, res) => {
    res.json({ route: 'dynamic-report', id: req.params.id, runtime: true });
  });
}
