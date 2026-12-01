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


class Phase03SpecificationTests(unittest.TestCase):
    def schema(self, name):
        return json.loads((ROOT / "specs/contracts/v1" / name).read_text(encoding="utf-8"))

    def test_all_specifications_validate(self):
        self.assertEqual(MODULE.validate(ROOT), [])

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

    def test_sql_foreign_key_and_uniqueness(self):
        self.assertEqual(MODULE.validate_sql(), [])

    def test_baseline_source_tampering_detected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            shutil.copytree(ROOT, root, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".git", "__pycache__"))
            manifest = root / "docs/BASELINE_V1_0_MANIFEST.json"
            manifest.write_text(manifest.read_text(encoding="utf-8").replace("26e194", "00e194", 1), encoding="utf-8")
            self.assertIn("blueprint validator failed", MODULE.validate(root))

    def test_unauthorized_verified_promotion_detected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            shutil.copytree(ROOT, root, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".git", "__pycache__"))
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
            shutil.copytree(ROOT, root, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".git", "__pycache__"))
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
