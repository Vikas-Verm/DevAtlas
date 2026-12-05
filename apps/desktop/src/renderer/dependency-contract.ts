export interface DependencyAuthorizationProjection {
  authorizationId: string;
  entryIds: string[];
}

export interface DependencyAnalysisRequest {
  authorizationId: string;
  entryIds: string[];
}

/**
 * Keep the renderer-to-preload request shape explicit and independent of the
 * trusted authorization object's internal source/snapshot details.
 */
export function buildDependencyAnalysisRequest(
  authorization: DependencyAuthorizationProjection,
): DependencyAnalysisRequest {
  if (
    typeof authorization.authorizationId !== 'string' ||
    authorization.authorizationId.length === 0 ||
    !Array.isArray(authorization.entryIds) ||
    authorization.entryIds.length === 0 ||
    authorization.entryIds.some((entryId) => typeof entryId !== 'string' || entryId.length === 0)
  ) {
    throw new Error('DEPENDENCY_AUTHORIZATION_INVALID');
  }
  return {
    authorizationId: authorization.authorizationId,
    entryIds: [...authorization.entryIds],
  };
}
