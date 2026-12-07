from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.main import chunks, extract

def test_chunking_produces_overlapping_nonempty_chunks():
    result = chunks(("alpha beta gamma delta " * 100), size=120, overlap=20)
    assert len(result) > 1
    assert all(part.strip() for part in result)

def test_text_file_extraction():
    pages = extract("notes.txt", b"hello scamium")
    assert pages == [(None, "hello scamium")]

def test_unsupported_file_rejected():
    try:
        extract("archive.zip", b"")
        assert False
    except ValueError:
        assert True
