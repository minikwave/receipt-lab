"""Download only pinned public data files. No remote code or credentials."""
from pathlib import Path
import hashlib, os, shutil, sys
from urllib.request import Request, urlopen

BASE = "https://huggingface.co/onnx-community/SmolLM2-135M-Instruct-ONNX/resolve/b8a5c0f183b78c55955a5364f610c36668b5e681/"
FILES = {
    "config.json": (976, "c2a0a40999a0f06e05f9137f7061410abcc1c49b"),
    "tokenizer.json": (3522656, "a7d434dcaa7ae62910bed536fb292282905c9b44"),
    "onnx/model_int8.onnx": (135658354, "0fab87142e3eb1fcacb881f8282e7473e62ad66920c347b81f088da6fda2da37")
}

def verify(path, size, expected):
    if not path.is_file() or path.stat().st_size != size:
        return False
    digest = hashlib.sha256() if len(expected)==64 else hashlib.sha1(f"blob {size}\0".encode())
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024*1024), b""):
            digest.update(block)
    return digest.hexdigest()==expected

def get_files(folder):
    folder.mkdir(exist_ok=True,parents=True)
    for name,(size,expected) in FILES.items():
        target=folder/Path(name).name
        if target.exists():
            if not verify(target,size,expected):
                raise ValueError("Existing file failed digest verification")
            print("PIN_OK",target.name,size)
            continue
        if shutil.disk_usage(folder).free < size+1024**3:
            raise OSError("Insufficient free space")
        temp=target.with_suffix(target.suffix+".part")
        with urlopen(Request(BASE+name,headers={"User-Agent":"ReceiptLab-local-demo/1"}),timeout=70) as resp, temp.open("xb") as dest:
            for b in iter(lambda:resp.read(1048576),b""):
                if dest.tell()+len(b)>size:
                    raise ValueError("Unexpected file size")
                dest.write(b)
        if not verify(temp,size,expected):
            raise ValueError("Incorrect file digest")
        temp.rename(target)
        print("PIN_OK",target.name,size,flush=True)

if __name__=="__main__":
    get_files(Path(sys.argv[1]))
