import importlib.util
import json
import shutil
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("validate_phase03", ROOT / "scripts/validate_phase03.py")
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)

COPY_IGNORES = shutil.ignore_patterns(".git", "__pycache__", "node_modules", "dist", "coverage", ".vite")


class Phase03SpecificationTests(unittest.TestCase):
    def schema(self, name):
        return json.loads((ROOT / "specs/contracts/v1" / name).read_text(encoding="utf-8"))

    def test_all_specifications_validate(self):
        self.assertEqual(MODULE.validate(ROOT), [])

    def test_valid_and_invalid_examples_for_all_contracts(self):
        for path in sorted((ROOT / "specs/contracts/v1").glob("*.schema.json")):
            schema = json.loads(path.read_text(encoding="utf-8"))
            self.assertTrue(schema.get("examples"), path.name)
            self.assertTrue(schema.get("x-invalidExamples"), path.name)
            for example in schema["examples"]:
                self.assertEqual(MODULE.validate_instance(schema, example), [], path.name)
            for example in schema["x-invalidExamples"]:
                self.assertTrue(MODULE.validate_instance(schema, example), path.name)

    def test_compatibility_and_unsupported_keyword_policy(self):
        schema = self.schema("request-envelope.schema.json")
        request = {"schemaVersion": "2.0", "requestId": "a" * 36, "correlationId": "b" * 36, "operation": "workspace.get", "payload": {}}
        self.assertTrue(MODULE.validate_instance(schema, request))
        self.assertIn("pattern", MODULE.validation_limitations())
        self.assertIn("format", MODULE.validation_limitations())

    def test_missing_required_field(self):
        schema = self.schema("folder-grant.schema.json")
        errors = MODULE.validate_instance(schema, {"grantId": "bad"})
        self.assertTrue(any("workspaceId" in error for error in errors))

    def test_invalid_enum(self):
        schema = self.schema("job-status.schema.json")
        errors = MODULE.validate_instance(schema, {"jobId": "x", "state": "DONE", "attempt": 0})
        self.assertTrue(any("invalid enum" in error for error in errors))

    def test_unknown_privileged_field(self):
        schema = self.schema("request-envelope.schema.json")
        value = {"schemaVersion": "1.0", "requestId": "a" * 36, "correlationId": "b" * 36, "operation": "workspace.get", "payload": {}, "executeAnyCommand": True}
        self.assertTrue(any("unexpected field" in error for error in MODULE.validate_instance(schema, value)))

    def test_unsupported_transition(self):
        self.assertFalse(MODULE.job_transition("SUCCEEDED", "RUNNING"))
        self.assertTrue(MODULE.job_transition("FAILED", "QUEUED"))

    def test_evidence_transition(self):
        self.assertTrue(MODULE.evidence_transition("CURRENT", "STALE"))
        self.assertFalse(MODULE.evidence_transition("INVALIDATED", "CURRENT"))

    def test_permission_reference_policy(self):
        fixtures = json.loads((ROOT / "specs/policy/permission_fixtures.json").read_text(encoding="utf-8"))
        for fixture in fixtures:
            actual = MODULE.permission_decision(fixture["projectId"], fixture["requestedProjectId"], fixture["capability"], fixture["grantState"], fixture["expired"], fixture["approved"])
            self.assertEqual(actual, fixture["expected"], fixture["name"])

    def test_projection_and_vector_scope_invariants(self):
        self.assertTrue(MODULE.projection_scope_ok("p1", "p1"))
        self.assertFalse(MODULE.projection_scope_ok("p1", "p2"))
        self.assertTrue(MODULE.vector_compatible(3, 3, "model-v1", "model-v1", "p1", "p1"))
        self.assertFalse(MODULE.vector_compatible(3, 4, "model-v1", "model-v1", "p1", "p1"))
        self.assertFalse(MODULE.vector_compatible(3, 3, "model-v1", "model-v2", "p1", "p1"))
        self.assertFalse(MODULE.vector_compatible(3, 3, "model-v1", "model-v1", "p1", "p2"))

    def test_event_delivery_and_projection_state_invariants(self):
        self.assertEqual(MODULE.event_decision({"e1"}, 4, "e1", 5), "DUPLICATE")
        self.assertEqual(MODULE.event_decision(set(), 4, "e2", 4), "OUT_OF_ORDER")
        self.assertEqual(MODULE.event_decision(set(), 4, "e2", 5), "ACCEPT")
        self.assertFalse(MODULE.worker_result_allowed("CANCELLED"))
        self.assertFalse(MODULE.worker_result_allowed("CANCELLING"))
        self.assertTrue(MODULE.projection_transition("STALE", "REBUILDING"))
        self.assertFalse(MODULE.projection_transition("CURRENT", "CURRENT"))
        self.assertTrue(MODULE.idempotency_consistent("p1", "p1", "k1", "k1"))
        self.assertFalse(MODULE.idempotency_consistent("p1", "p2", "k1", "k1"))

    def test_evidence_provenance_promotion_is_not_implicit(self):
        self.assertFalse(MODULE.evidence_promotion_allowed("INFERRED", "OBSERVED"))
        self.assertFalse(MODULE.evidence_promotion_allowed("PROPOSED", "OBSERVED"))
        self.assertTrue(MODULE.evidence_promotion_allowed("OBSERVED", "VERIFIED"))

    def test_sql_foreign_key_and_uniqueness(self):
        self.assertEqual(MODULE.validate_sql(), [])

    def test_baseline_source_tampering_detected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            shutil.copytree(ROOT, root, dirs_exist_ok=True, ignore=COPY_IGNORES)
            manifest = root / "docs/BASELINE_V1_0_MANIFEST.json"
            manifest.write_text(manifest.read_text(encoding="utf-8").replace("26e194", "00e194", 1), encoding="utf-8")
            self.assertIn("blueprint validator failed", MODULE.validate(root))

    def test_unauthorized_verified_promotion_detected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            shutil.copytree(ROOT, root, dirs_exist_ok=True, ignore=COPY_IGNORES)
            register = root / "FEATURE_REGISTER.csv"
            text = register.read_text(encoding="utf-8")
            lines = text.splitlines()
            fields = lines[1].split(",")
            fields[5] = "VERIFIED"
            fields[7] = "synthetic evidence"
            lines[1] = ",".join(fields)
            register.write_text("\n".join(lines) + "\n", encoding="utf-8")
            bp_spec = importlib.util.spec_from_file_location("blueprint_copy", root / "scripts/validate_blueprint.py")
            blueprint = importlib.util.module_from_spec(bp_spec)
            assert bp_spec.loader is not None
            bp_spec.loader.exec_module(blueprint)
            self.assertTrue(any("documentation-only baseline" in error for error in blueprint.validate(root)))

    def test_incorrect_jira_id_detected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            shutil.copytree(ROOT, root, dirs_exist_ok=True, ignore=COPY_IGNORES)
            register = root / "FEATURE_REGISTER.csv"
            text = register.read_text(encoding="utf-8").replace("45.32,Optional Jira", "45.99,Optional Jira", 1)
            register.write_text(text, encoding="utf-8")
            bp_spec = importlib.util.spec_from_file_location("blueprint_copy_ids", root / "scripts/validate_blueprint.py")
            blueprint = importlib.util.module_from_spec(bp_spec)
            assert bp_spec.loader is not None
            bp_spec.loader.exec_module(blueprint)
            errors = blueprint.validate(root)
            self.assertTrue(any("missing Jira IDs" in error or "catalogue and CSV" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
