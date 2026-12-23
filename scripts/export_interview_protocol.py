"""Print the JSON Schema of the interview WebSocket protocol. Needs only pydantic.

Usage: python export_interview_protocol.py <Backend>/apps/interview-runtime/src/api/v1/schemas/interview_protocol.py
"""

import importlib.util
import json
import sys

from pydantic import TypeAdapter


def main() -> None:
    spec = importlib.util.spec_from_file_location("interview_protocol", sys.argv[1])
    protocol = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = protocol
    spec.loader.exec_module(protocol)

    schemas, definitions = TypeAdapter.json_schemas(
        [
            ("ClientMessage", "validation", protocol.ClientMessageAdapter),
            ("ServerMessage", "serialization", protocol.ServerMessageAdapter),
        ],
        ref_template="#/$defs/{model}",
    )
    result = {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "title": "InterviewProtocol",
        "x-protocol-version": protocol.PROTOCOL_VERSION,
        "x-session-replaced-close-code": protocol.SESSION_REPLACED_CLOSE_CODE,
        "$defs": {**definitions["$defs"], **{name: schema for (name, _), schema in schemas.items()}},
    }
    sys.stdout.reconfigure(encoding="utf-8", newline="\n")
    print(json.dumps(result, indent=2, sort_keys=True, ensure_ascii=False))


if __name__ == "__main__":
    main()
