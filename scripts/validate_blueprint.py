#!/usr/bin/env python3
"""Validate the documentation scope contract without third-party dependencies."""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import sys
from pathlib import Path

EXPECTED_TOKENS = {
    "Primary background": "#101010",
    "Sidebar": "#151515",
    "Card and panel": "#1B1B1B",
    "Elevated surface": "#242424",
    "Hover": "#292929",
    "Border": "#303030",
    "Brand and primary action": "#F5A524",
    "Primary hover": "#FFB547",
    "Primary button text": "#101010",
    "Primary text": "#EDEDED",
    "Secondary text": "#969696",
    "Selected navigation": "#292419",
    "Success and added": "#22C55E",
    "Warning and modified": "#FACC15",
    "Error and removed": "#F87171",
    "Information": "#60A5FA",
}
VALID_STATUSES = {"PLANNED", "IN_PROGRESS", "BLOCKED", "IMPLEMENTED_UNVERIFIED", "VERIFIED", "DEFERRED"}
CSV_FIELDS = ["id", "module", "requirement", "priority", "phase", "status", "acceptance_test", "evidence"]
REQUIRED_DOCS = {
    "MASTER_PRODUCT_BLUEPRINT.md",
    "FEATURE_REGISTER.csv",
    "PROJECT_STATUS.md",
    "docs/FEATURE_CATALOGUE.md",
    "docs/ENGINEERING_SPEC.md",
    "docs/MODULE_SPECIFICATIONS.md",
    "docs/ROADMAP.md",
    "docs/DECISIONS.md",
    "docs/modules.json",
    "docs/UI_UX_SPECIFICATION.md",
    "docs/DESIGN_SYSTEM.md",
    "docs/JIRA_INTEGRATION_SPEC.md",
    "docs/ENVIRONMENT_AUDIT.md",
    "docs/TECHNOLOGY_COMPATIBILITY.md",
    "docs/PHASE_0_FOUNDATION_PLAN.md",
    "docs/PHASE_0_FIXTURE_PLAN.md",
    "docs/BLUEPRINT_V1_1_RECONCILIATION_REPORT.md",
    "docs/BASELINE_V1_0_MANIFEST.json",
}


def ids_from_catalogue(path: Path) -> list[str]:
    return re.findall(r"\*\*(\d+\.\d{2})\*\*", path.read_text(encoding="utf-8"))


def baseline_from_handover(root: Path) -> dict[str, str]:
    source = root / "DevAtlas_Chat_Handover.md"
    text = source.read_text(encoding="utf-8")
    start_marker = "## Source document: `docs/FEATURE_CATALOGUE.md` (V1.0)"
    end_marker = "## Source document: `docs/ENGINEERING_SPEC.md` (V1.0)"
    if start_marker not in text or end_marker not in text:
        raise ValueError("handover catalogue markers are missing")
    section = text.split(start_marker, 1)[1].split(end_marker, 1)[0]
    return dict(re.findall(r"- \*\*(\d+\.\d{2})\*\*\s+(.+)", section))


def fail(errors: list[str], message: str) -> None:
    errors.append(message)


def validate(root: Path) -> list[str]:
    errors: list[str] = []
    csv_path = root / "FEATURE_REGISTER.csv"
    catalogue_path = root / "docs/FEATURE_CATALOGUE.md"
    modules_path = root / "docs/modules.json"

    try:
        with csv_path.open(newline="", encoding="utf-8") as handle:
            reader = csv.DictReader(handle)
            if reader.fieldnames != CSV_FIELDS:
                fail(errors, f"CSV header mismatch: expected {CSV_FIELDS}, got {reader.fieldnames}")
            rows = []
            for line_number, row in enumerate(reader, 2):
                if row.get(None) is not None:
                    fail(errors, f"malformed CSV record at line {line_number}: unexpected extra fields")
                missing = [field for field in CSV_FIELDS if row.get(field) is None]
                if missing:
                    fail(errors, f"malformed CSV record at line {line_number}: missing fields {', '.join(missing)}")
                rows.append(row)
    except OSError as exc:
        fail(errors, f"cannot read CSV: {exc}")
        rows = []
    csv_ids = [row.get("id", "") for row in rows]
    if len(csv_ids) != len(set(csv_ids)):
        fail(errors, "duplicate feature IDs in CSV")
    if len(csv_ids) != 1026:
        fail(errors, f"CSV has {len(csv_ids)} entries; expected 1026")
    if len([item for item in csv_ids if not item.startswith("45.")]) != 994:
        fail(errors, "CSV does not contain exactly 994 original entries")
    if len([item for item in csv_ids if item.startswith("45.")]) != 32:
        fail(errors, "CSV does not contain exactly 32 Jira entries")
    if set(f"45.{number:02d}" for number in range(1, 33)) - set(csv_ids):
        missing = sorted(set(f"45.{number:02d}" for number in range(1, 33)) - set(csv_ids))
        fail(errors, f"missing Jira IDs: {', '.join(missing)}")
    for row in rows:
        if row.get("status") not in VALID_STATUSES:
            fail(errors, f"invalid status for {row.get('id')}: {row.get('status')}")
        try:
            phase = int(row.get("phase", "-1"))
        except ValueError:
            phase = -1
        if phase not in range(18):
            fail(errors, f"invalid phase for {row.get('id')}: {row.get('phase')}")
    row_by_id = {row.get("id"): row for row in rows}
    if "17.02" not in row_by_id or "Jira" not in row_by_id["17.02"].get("requirement", ""):
        fail(errors, "preserved 17.02 Jira import is missing")
    if any(row.get("status") == "VERIFIED" and not row.get("evidence") for row in rows):
        fail(errors, "a VERIFIED feature lacks evidence")
    if any(row.get("status") == "VERIFIED" for row in rows):
        fail(errors, "documentation-only baseline must not mark product features VERIFIED")

    catalogue_ids = ids_from_catalogue(catalogue_path)
    if len(catalogue_ids) != 1026:
        fail(errors, f"catalogue has {len(catalogue_ids)} IDs; expected 1026")
    if len(catalogue_ids) != len(set(catalogue_ids)):
        fail(errors, "duplicate feature IDs in catalogue")
    if set(catalogue_ids) != set(csv_ids):
        fail(errors, "catalogue and CSV feature ID sets differ")

    try:
        handover_baseline = baseline_from_handover(root)
        manifest = json.loads((root / "docs/BASELINE_V1_0_MANIFEST.json").read_text(encoding="utf-8"))
        actual_hash = hashlib.sha256((root / manifest["sourceFile"]).read_bytes()).hexdigest()
        if actual_hash != manifest.get("sourceSha256"):
            fail(errors, "handover SHA-256 differs from baseline manifest")
        if len(handover_baseline) != 994:
            fail(errors, f"handover baseline has {len(handover_baseline)} entries; expected 994")
        current_originals = {row["id"]: row["requirement"] for row in rows if not row["id"].startswith("45.")}
        if set(current_originals) != set(handover_baseline):
            fail(errors, "current original ID set differs from independent handover baseline")
        for feature_id, requirement in handover_baseline.items():
            if current_originals.get(feature_id) != requirement:
                fail(errors, f"original requirement changed for {feature_id}")
    except (OSError, ValueError, json.JSONDecodeError, KeyError) as exc:
        fail(errors, f"independent baseline validation failed: {exc}")

    try:
        modules = json.loads(modules_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        fail(errors, f"cannot read modules JSON: {exc}")
        modules = []
    module_ids = [module.get("id") for module in modules]
    if len(modules) != 45 or len(set(module_ids)) != 45:
        fail(errors, f"module inventory has {len(modules)} unique modules; expected 45")
    if set(module_ids) != {f"{number:02d}" for number in range(1, 46)}:
        fail(errors, "module inventory IDs are not exactly 01 through 45")
    module_feature_ids = []
    for module in modules:
        prefix = f"{int(module['id']):d}."
        module_feature_ids.extend(f"{prefix}{index:02d}" for index, _ in enumerate(module.get("features", []), 1))
    if set(module_feature_ids) != set(csv_ids):
        fail(errors, "module inventory feature counts do not match CSV IDs")
    if len(module_feature_ids) != 1026:
        fail(errors, f"module inventory has {len(module_feature_ids)} feature entries; expected 1026")
    if not any(module.get("id") == "42" and len(module.get("features", [])) == 25 for module in modules):
        fail(errors, "accepted 25-role Module 42 commitment is not preserved")
    if not any(module.get("id") == "39" for module in modules):
        fail(errors, "accepted custom vector database module is missing")
    if not any(module.get("id") == "41" for module in modules):
        fail(errors, "accepted LangGraph module is missing")

    for relative in REQUIRED_DOCS:
        if not (root / relative).is_file():
            fail(errors, f"required documentation missing: {relative}")
    design = (root / "docs/DESIGN_SYSTEM.md").read_text(encoding="utf-8")
    for label, value in EXPECTED_TOKENS.items():
        if f"| {label} | `{value}` |" not in design:
            fail(errors, f"design token mismatch or missing: {label}")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    errors = validate(args.root.resolve())
    if errors:
        print("BLUEPRINT VALIDATION FAILED")
        for error in errors:
            print(f"- {error}")
        return 1
    print("BLUEPRINT VALIDATION PASSED")
    print("modules=45 entries=1026 original=994 jira=32 phases=0..17")
    print("statuses=valid design_tokens=exact required_docs=present product_verified=0")
    return 0


if __name__ == "__main__":
    sys.exit(main())
