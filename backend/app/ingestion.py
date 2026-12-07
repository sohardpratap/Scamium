from io import BytesIO
from pathlib import Path
from docx import Document
from pypdf import PdfReader

SUPPORTED={".pdf",".docx",".txt",".md",".markdown"}

def extract(name,data):
    ext=Path(name).suffix.lower()
    if ext==".pdf":
        return [(i+1,page.extract_text() or "") for i,page in enumerate(PdfReader(BytesIO(data)).pages)]
    if ext==".docx":
        return [(None,"\n".join(p.text for p in Document(BytesIO(data)).paragraphs))]
    if ext in (".txt",".md",".markdown"):
        return [(None,data.decode("utf-8-sig",errors="replace"))]
    raise ValueError("Supported files: PDF, DOCX, TXT, MD")

def chunks(text,size=1100,overlap=180):
    text=" ".join(text.split())
    out=[]
    start=0
    while start<len(text):
        end=min(start+size,len(text))
        if end<len(text):
            boundary=text.rfind(" ",start+size//2,end)
            if boundary>start:
                end=boundary
        if text[start:end].strip():
            out.append(text[start:end].strip())
        if end==len(text):
            break
        start=max(end-overlap,start+1)
    return out
