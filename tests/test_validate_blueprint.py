import csv
import importlib.util
import json
import shutil
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("validate_blueprint", ROOT / "scripts/validate_blueprint.py")
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


class BlueprintValidationTests(unittest.TestCase):
    def copy_fixture(self):
        temp = tempfile.TemporaryDirectory()
        destination = Path(temp.name)
        for source in ROOT.iterdir():
            if source.name in {".git", "tests", "scripts"}:
                continue
            target = destination / source.name
            if source.is_dir():
                shutil.copytree(source, target, ignore=shutil.ignore_patterns("node_modules", "dist", "coverage", ".vite", "__pycache__"))
            else:
                target.write_bytes(source.read_bytes())
        return temp, destination

    def mutate_csv(self, root, transform):
        path = root / "FEATURE_REGISTER.csv"
        with path.open(newline="", encoding="utf-8") as handle:
            reader = csv.DictReader(handle)
            self.assertEqual(reader.fieldnames, MODULE.CSV_FIELDS)
            rows = list(reader)
            self.assertTrue(all(None not in row for row in rows))
        transform(rows)
        with path.open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=MODULE.CSV_FIELDS, extrasaction="raise")
            writer.writeheader()
            writer.writerows(rows)

    def test_malformed_csv_record_is_reported(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        path = root / "FEATURE_REGISTER.csv"
        lines = path.read_text(encoding="utf-8").splitlines()
        lines[41] = f"{lines[41]},unexpected"
        path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        errors = MODULE.validate(root)
        self.assertTrue(any("malformed CSV record at line 42" in error for error in errors))

    def test_valid_baseline(self):
        self.assertEqual(MODULE.validate(ROOT), [])

    def test_duplicate_id(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        self.mutate_csv(root, lambda rows: rows.__setitem__(1, {**rows[1], "id": rows[0]["id"]}))
        self.assertIn("duplicate feature IDs in CSV", MODULE.validate(root))

    def test_missing_id(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        self.mutate_csv(root, lambda rows: rows.pop())
        self.assertTrue(any("1026" in error for error in MODULE.validate(root)))

    def test_incorrect_jira_count(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        self.mutate_csv(root, lambda rows: rows.__setitem__(-1, {**rows[-1], "id": "44.25"}))
        self.assertTrue(any("Jira entries" in error for error in MODULE.validate(root)))

    def test_catalogue_csv_mismatch(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        path = root / "docs/FEATURE_CATALOGUE.md"
        path.write_text(path.read_text(encoding="utf-8").replace("45.01", "45.99", 1), encoding="utf-8")
        self.assertTrue(any("catalogue" in error for error in MODULE.validate(root)))

    def test_invalid_status(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        self.mutate_csv(root, lambda rows: rows.__setitem__(0, {**rows[0], "status": "DONE"}))
        self.assertTrue(any("invalid status" in error for error in MODULE.validate(root)))

    def test_invalid_phase(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        self.mutate_csv(root, lambda rows: rows.__setitem__(0, {**rows[0], "phase": "18"}))
        self.assertTrue(any("invalid phase" in error for error in MODULE.validate(root)))

    def test_incorrect_design_token(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        path = root / "docs/DESIGN_SYSTEM.md"
        path.write_text(path.read_text(encoding="utf-8").replace("#101010", "#000000", 1), encoding="utf-8")
        self.assertTrue(any("design token" in error for error in MODULE.validate(root)))

    def test_missing_documentation(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        (root / "docs/JIRA_INTEGRATION_SPEC.md").unlink()
        self.assertTrue(any("required documentation" in error for error in MODULE.validate(root)))

    def test_coordinated_original_requirement_replacement(self):
        temp, root = self.copy_fixture()
        self.addCleanup(temp.cleanup)
        self.mutate_csv(root, lambda rows: rows.__setitem__(0, {**rows[0], "requirement": "Changed everywhere"}))
        catalogue = root / "docs/FEATURE_CATALOGUE.md"
        catalogue.write_text(catalogue.read_text(encoding="utf-8").replace("Connect local folder", "Changed everywhere", 1), encoding="utf-8")
        self.assertTrue(any("original requirement changed" in error for error in MODULE.validate(root)))


if __name__ == "__main__":
    unittest.main()
