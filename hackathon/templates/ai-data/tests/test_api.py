import os
import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import MAX_CSV_BYTES, app


class APITests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_csv_summary(self):
        response = self.client.post("/analyze", files={"file": ("data.csv", b"name,value\na,2\nb,4\nc,\n", "text/csv")})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["rows"], 3)
        self.assertEqual(data["missing"]["value"], 1)
        self.assertEqual(data["numeric_summary"]["value"]["mean"], 3)

    def test_invalid_and_large_csv(self):
        for content, status in [(b"", 422), (b"name\n", 422), (b"\xff", 422), (b"x" * (MAX_CSV_BYTES + 1), 413)]:
            with self.subTest(status=status, size=len(content)):
                self.assertEqual(self.client.post("/analyze", files={"file": ("data.csv", content)}).status_code, status)

    def test_text_only_csv(self):
        response = self.client.post("/analyze", files={"file": ("data.csv", b"name\na\nb\n")})
        self.assertEqual(response.json()["numeric_summary"], {})

    def test_ai_validation_and_missing_key(self):
        self.assertEqual(self.client.post("/generate", json={"prompt": "  "}).status_code, 422)
        with patch.dict(os.environ, {"OPENAI_API_KEY": ""}):
            self.assertEqual(self.client.post("/generate", json={"prompt": "Hello"}).status_code, 503)

    def test_ai_provider_call(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test-only"}), patch("app.main.AsyncOpenAI") as factory:
            client = factory.return_value.__aenter__.return_value
            client.responses.create = AsyncMock()
            client.responses.create.return_value.output_text = "Xin chào"
            response = self.client.post("/generate", json={"prompt": " Hello "})
            self.assertEqual(response.json(), {"text": "Xin chào"})
            self.assertEqual(client.responses.create.call_args.kwargs["input"], "Hello")


if __name__ == "__main__":
    unittest.main()
