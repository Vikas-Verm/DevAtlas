export function paginateProjects<T extends { name: string }>(
  projects: readonly T[],
  search: string,
  requestedPage: number,
  pageSize = 5,
) {
  const query = search.trim().toLocaleLowerCase();
  const filtered = query
    ? projects.filter((project) => project.name.toLocaleLowerCase().includes(query))
    : [...projects];
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.max(1, Math.min(Math.trunc(requestedPage) || 1, totalPages));
  const startIndex = (page - 1) * pageSize;
  return {
    filtered,
    items: filtered.slice(startIndex, startIndex + pageSize),
    page,
    totalPages,
    start: filtered.length ? startIndex + 1 : 0,
    end: Math.min(startIndex + pageSize, filtered.length),
  };
}
