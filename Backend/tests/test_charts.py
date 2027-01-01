"""A chart has to answer the question above it."""
import base64

import numpy as np
import pandas as pd

from Backend.agents.vpe_agent import VPEAgent
from Backend.models.gal_schema import VisualizationEntry

DATA = pd.DataFrame({
    "pain_2": [1, 1, 0, 0, 0, 0, 0, 0],
    "pain_4": [0, 0, 1, 1, 1, 1, 0, 0],
    "age": [30, 40, 50, 60, 70, 80, 35, 45],
    "angina": [0, 1, 0, 1, 0, 1, 0, 1],
    "ill": [0, 1, 1, 1, 1, 0, 0, 0],
})


def draw(kind, *columns):
    entry = VisualizationEntry(question="q", chart_type=kind, variables_used=list(columns))
    return VPEAgent._create_chart(entry, DATA, target="ill")


def bars(chart):
    """Group and height of each bar. Plotly packs numbers as base64."""
    bar = chart["data"][0]
    y = bar["y"]
    heights = np.frombuffer(base64.b64decode(y["bdata"]), y["dtype"]) if isinstance(y, dict) else y
    return dict(zip(bar["x"], heights))


def test_split_columns_show_the_rate_of_each_group():
    assert bars(draw("bar", "pain_2", "pain_4", "ill")) == {"Pain 2": 0.5, "Pain 4": 0.75, "None of these": 0}


def test_one_group_shows_yes_and_no():
    assert bars(draw("grouped_bar", "angina", "ill")) == {"No": 0.5, "Yes": 0.5}


def test_yes_no_is_never_drawn_on_a_color_scale():
    chart = draw("scatter", "age", "pain_2", "ill")
    assert {t["name"] for t in chart["data"]} == {"No", "Yes"}
    assert "coloraxis" not in chart["layout"]
