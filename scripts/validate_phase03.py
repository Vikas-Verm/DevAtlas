#!/usr/bin/env python3
"""Lightweight Phase 0.3 specification validator using Python stdlib only."""

from __future__ import annotations

import json
import sqlite3
import subprocess
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
CONTRACT_DIR = ROOT / "specs/contracts/v1"
CONTRACTS = sorted(CONTRACT_DIR.glob("*.schema.json"))
EXPECTED_CONTRACTS = {
    "request-envelope.schema.json", "response-envelope.schema.json", "error-envelope.schema.json",
    "workspace-descriptor.schema.json", "folder-grant.schema.json", "revision-reference.schema.json",
    "evidence-record.schema.json", "job-status.schema.json", "service-health.schema.json",
    "permission-decision.schema.json", "project-descriptor.schema.json", "repository-descriptor.schema.json",
    "source-location.schema.json", "source-snapshot.schema.json", "job-request.schema.json",
    "job-event.schema.json", "cancellation-request.schema.json", "projection-status.schema.json",
    "audit-event.schema.json", "redaction-metadata.schema.json",
}
NON_ENFORCED_KEYWORDS = {"pattern", "format", "items", "$ref", "oneOf", "allOf", "anyOf", "if", "then", "else", "minItems", "maxItems"}
JOB_TRANSITIONS = {
    "QUEUED": {"RUNNING"},
    "RUNNING": {"CANCELLING", "SUCCEEDED", "FAILED", "TIMED_OUT", "INTERRUPTED"},
    "CANCELLING": {"CANCELLED"},
    "INTERRUPTED": {"QUEUED"},
    "FAILED": {"QUEUED"},
    "CANCELLED": set(), "SUCCEEDED": set(), "TIMED_OUT": set(),
}
EVIDENCE_TRANSITIONS = {
    "CURRENT": {"STALE", "INVALIDATED"},
    "STALE": {"CURRENT", "INVALIDATED"},
    "INVALIDATED": set(),
}
ALLOWED_CAPABILITIES = {"READ_SOURCE", "READ_GIT", "RUN_TEST", "READ_JIRA", "WRITE_JIRA", "AI_CONTEXT"}


def _type_ok(value: Any, expected: str) -> bool:
    return {
        "object": isinstance(value, dict),
        "array": isinstance(value, list),
        "string": isinstance(value, str),
        "integer": isinstance(value, int) and not isinstance(value, bool),
        "number": isinstance(value, (int, float)) and not isinstance(value, bool),
        "boolean": isinstance(value, bool),
        "null": value is None,
    }.get(expected, True)


def validate_instance(schema: dict[str, Any], value: Any) -> list[str]:
    errors: list[str] = []
    if not _type_ok(value, schema.get("type", "object")):
        return ["wrong root type"]
    for field in schema.get("required", []):
        if field not in value:
            errors.append(f"missing required field: {field}")
    if schema.get("additionalProperties") is False:
        allowed = set(schema.get("properties", {}))
        errors.extend(f"unexpected field: {field}" for field in value if field not in allowed)
    for field, rule in schema.get("properties", {}).items():
        if field not in value:
            continue
        item = value[field]
        if "const" in rule and item != rule["const"]:
            errors.append(f"{field}: wrong const")
        if "enum" in rule and item not in rule["enum"]:
            errors.append(f"{field}: invalid enum")
        if "type" in rule:
            types = rule["type"] if isinstance(rule["type"], list) else [rule["type"]]
            if not any(_type_ok(item, expected) for expected in types):
                errors.append(f"{field}: wrong type")
        if isinstance(item, str) and len(item) < rule.get("minLength", 0):
            errors.append(f"{field}: too short")
        if isinstance(item, str) and len(item) > rule.get("maxLength", 10**9):
            errors.append(f"{field}: too long")
        if isinstance(item, (int, float)) and item < rule.get("minimum", float("-inf")):
            errors.append(f"{field}: below minimum")
        if isinstance(item, (int, float)) and item > rule.get("maximum", float("inf")):
            errors.append(f"{field}: above maximum")
    return errors


def job_transition(old: str, new: str) -> bool:
    return new in JOB_TRANSITIONS.get(old, set())


def evidence_transition(old: str, new: str) -> bool:
    return new in EVIDENCE_TRANSITIONS.get(old, set())


def permission_decision(project_id: str, requested_project_id: str, capability: str, grant_state: str, expired: bool, approved: bool) -> str:
    if project_id != requested_project_id or grant_state != "ACTIVE" or expired or capability not in ALLOWED_CAPABILITIES:
        return "DENY"
    if capability == "WRITE_JIRA" and not approved:
        return "REQUIRES_APPROVAL"
    return "ALLOW"


def projection_scope_ok(event_project_id: str, requested_project_id: str) -> bool:
    return bool(event_project_id and event_project_id == requested_project_id)


def vector_compatible(dimensions: int, expected_dimensions: int, model_id: str, expected_model_id: str, project_id: str, requested_project_id: str) -> bool:
    return dimensions == expected_dimensions and model_id == expected_model_id and project_id == requested_project_id


def event_decision(seen_ids: set[str], last_sequence: int, event_id: str, sequence: int) -> str:
    if event_id in seen_ids:
        return "DUPLICATE"
    if sequence <= last_sequence:
        return "OUT_OF_ORDER"
    return "ACCEPT"


def worker_result_allowed(job_state: str) -> bool:
    return job_state not in {"CANCELLING", "CANCELLED"}


def projection_transition(old: str, new: str) -> bool:
    transitions = {
        "CURRENT": {"STALE", "REBUILDING"},
        "STALE": {"CURRENT", "REBUILDING", "FAILED"},
        "REBUILDING": {"CURRENT", "FAILED"},
        "FAILED": {"REBUILDING"},
        "UNAVAILABLE": {"REBUILDING"},
    }
    return new in transitions.get(old, set())


def idempotency_consistent(project_id: str, event_project_id: str, key: str, repeated_key: str) -> bool:
    return bool(key) and key == repeated_key and project_id == event_project_id


def evidence_promotion_allowed(old_provenance: str, new_provenance: str) -> bool:
    return not (old_provenance in {"INFERRED", "PROPOSED"} and new_provenance == "OBSERVED")


def unsupported_keywords(value: Any) -> set[str]:
    found: set[str] = set()
    if isinstance(value, dict):
        for key, child in value.items():
            if key in NON_ENFORCED_KEYWORDS:
                found.add(key)
            found.update(unsupported_keywords(child))
    elif isinstance(value, list):
        for child in value:
            found.update(unsupported_keywords(child))
    return found


def validate_sql() -> list[str]:
    errors: list[str] = []
    connection = sqlite3.connect(":memory:")
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        connection.executescript((ROOT / "specs/sqlite_v1.sql").read_text(encoding="utf-8"))
        if connection.execute("PRAGMA foreign_keys").fetchone()[0] != 1:
            errors.append("SQLite foreign keys are not enabled explicitly")
        tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        required = {"workspaces", "projects", "repositories", "source_roots", "folder_grants", "revisions", "jobs", "job_events", "evidence_records", "projection_outbox"}
        errors.extend(f"missing SQL table: {name}" for name in sorted(required - tables))
        connection.execute("INSERT INTO workspaces VALUES ('w', 'Demo', '2026-12-01')")
        connection.execute("INSERT INTO projects VALUES ('p', 'w', 'Demo project', '2026-12-01')")
        try:
            connection.execute("INSERT INTO projects VALUES ('p2', 'w', 'Demo project', '2026-12-01')")
            errors.append("project uniqueness constraint did not reject duplicate")
        except sqlite3.IntegrityError:
            pass
        try:
            connection.execute("INSERT INTO projects VALUES ('orphan', 'missing-workspace', 'Orphan', '2026-12-01')")
            errors.append("foreign-key constraint did not reject orphan project")
        except sqlite3.IntegrityError:
            pass
        try:
            connection.execute("INSERT INTO jobs (job_id, workspace_id, kind, state, created_at) VALUES ('j', 'w', 'SCAN', 'INVALID', '2026-12-01')")
            errors.append("job state constraint did not reject invalid state")
        except sqlite3.IntegrityError:
            pass
    except sqlite3.Error as exc:
        errors.append(f"SQL validation failed: {exc}")
    finally:
        connection.close()
    return errors


def validate(root: Path = ROOT) -> list[str]:
    errors: list[str] = []
    warnings: set[str] = set()
    if {path.name for path in CONTRACTS} != EXPECTED_CONTRACTS:
        errors.append("contract file set is incomplete or unexpected")
    for path in CONTRACTS:
        try:
            schema = json.loads(path.read_text(encoding="utf-8"))
            if schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema":
                errors.append(f"{path.name}: wrong schema declaration")
            if schema.get("type") != "object" or schema.get("additionalProperties") is not False:
                errors.append(f"{path.name}: privileged contract must be closed object")
            if not schema.get("required"):
                errors.append(f"{path.name}: required list missing")
            for example in schema.get("examples", []):
                if validate_instance(schema, example):
                    errors.append(f"{path.name}: valid example does not validate")
            for example in schema.get("x-invalidExamples", []):
                if not validate_instance(schema, example):
                    errors.append(f"{path.name}: invalid example was accepted by supported rules")
            warnings.update(unsupported_keywords(schema))
        except (OSError, json.JSONDecodeError) as exc:
            errors.append(f"{path.name}: invalid JSON: {exc}")
    if validate_sql():
        errors.extend(validate_sql())
    try:
        fixtures = json.loads((root / "specs/policy/permission_fixtures.json").read_text(encoding="utf-8"))
        for fixture in fixtures:
            actual = permission_decision(fixture["projectId"], fixture["requestedProjectId"], fixture["capability"], fixture["grantState"], fixture["expired"], fixture["approved"])
            if actual != fixture["expected"]:
                errors.append(f"permission fixture failed: {fixture['name']}")
    except (OSError, json.JSONDecodeError, KeyError) as exc:
        errors.append(f"permission fixtures invalid: {exc}")
    baseline = subprocess.run(["python3", str(root / "scripts/validate_blueprint.py")], cwd=root, capture_output=True, text=True)
    if baseline.returncode != 0:
        errors.append("blueprint validator failed")
    return errors


def validation_limitations() -> set[str]:
    return set(NON_ENFORCED_KEYWORDS)


def main() -> int:
    errors = validate()
    if errors:
        print("PHASE 0.3 SPEC VALIDATION FAILED")
        print("\n".join(f"- {error}" for error in errors))
        return 1
    print("PHASE 0.3 SPEC VALIDATION PASSED")
    print(f"contracts={len(CONTRACTS)} sqlite=validated job_transitions=defined evidence_transitions=defined")
    print("unsupported_or_not_enforced=pattern,format,items,$ref,oneOf,allOf,anyOf,if,then,else,minItems,maxItems")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
