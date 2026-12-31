"""LangChain chat model that routes completions through the local Claude Code CLI (`claude -p`).

Used when Backend/config.json has "provider": "claude_cli". Each call runs a fresh,
tool-free, non-persistent headless Claude session; the prompt is sent via stdin.
"""
import os
import shutil
import subprocess
import tempfile
from typing import Any, List, Optional

from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, BaseMessage, SystemMessage
from langchain_core.outputs import ChatGeneration, ChatResult

_SYSTEM = (
    "You are the reasoning engine inside EVA, an autonomous data-analysis backend. "
    "Follow the instructions in the input exactly. When JSON is requested, output only raw JSON."
)


class ChatClaudeCLI(BaseChatModel):
    model: str = "sonnet"
    timeout: int = 600

    @property
    def _llm_type(self) -> str:
        return "claude-cli"

    def _generate(self, messages: List[BaseMessage], stop: Optional[List[str]] = None,
                  run_manager: Any = None, **kwargs: Any) -> ChatResult:
        parts = []
        for m in messages:
            role = "SYSTEM INSTRUCTIONS" if isinstance(m, SystemMessage) else m.type.upper()
            parts.append(f"### {role}\n{m.content}")
        prompt = "\n\n".join(parts)

        exe = shutil.which("claude") or shutil.which("claude.cmd") or "claude"
        cmd = [exe, "-p", "--model", self.model, "--tools", "", "--no-session-persistence",
               "--strict-mcp-config", "--disable-slash-commands", "--output-format", "text",
               "--system-prompt", _SYSTEM]
        proc = subprocess.run(cmd, input=prompt, capture_output=True, text=True, encoding="utf-8",
                              timeout=self.timeout, cwd=tempfile.gettempdir(), env=os.environ.copy())
        if proc.returncode != 0:
            raise RuntimeError(f"claude CLI failed ({proc.returncode}): {proc.stderr[:500] or proc.stdout[:500]}")
        text = proc.stdout.strip()
        return ChatResult(generations=[ChatGeneration(message=AIMessage(content=text))])
