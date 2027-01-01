"""Run from the project folder: python -m pytest Backend/tests"""
from Backend.agents.lom_parser import LOMParser
from Backend.models.lom_schema import RCAHypothesis, TimelineEvent


def summary(tmp_path):
    lines = [f"2026-01-01T10:{i:02d}:00Z INFO [shop] order accepted id={i} took={100 + i}ms" for i in range(50)]
    lines.insert(40, "2026-01-01T10:39:30Z INFO [deploy] release shop v2 finished")
    (tmp_path / "shop.log").write_text("\n".join(lines), encoding="utf-8")
    rows = ["timestamp,memory_mb"] + [f"2026-01-01T10:{i:02d}:00Z,{400 + i * 10}" for i in range(50)]
    (tmp_path / "metrics.csv").write_text("\n".join(rows), encoding="utf-8")
    (tmp_path / "cache.py").write_text("x = 1\n" * 150 + "def last_function():\n    pass\n", encoding="utf-8")
    return LOMParser.build_llm_summary(LOMParser.parse_directory(tmp_path))


def test_a_release_late_in_the_log_is_shown(tmp_path):
    text = summary(tmp_path)
    assert "release shop v2 finished" in text
    assert text.count("order accepted") == 2


def test_metrics_keep_their_times(tmp_path):
    assert "2026-01-01T10:10:00Z=500" in summary(tmp_path)


def test_code_is_not_cut_short(tmp_path):
    assert "def last_function" in summary(tmp_path).split("Code:")[1]


def test_sentences_are_not_cut_at_commas():
    text = "Memory grew, so the process was killed by the system."
    assert RCAHypothesis(supporting_evidence=text).supporting_evidence == [text]
    assert RCAHypothesis(affected_components="shop, payment").affected_components == ["shop", "payment"]


def test_time_moves_out_of_the_description():
    event = TimelineEvent(description="2026-01-01T10:39:30Z: Release finished")
    assert (event.timestamp, event.description) == ("2026-01-01T10:39:30Z", "Release finished")
