from base64 import b64encode
from io import BytesIO
from pathlib import Path

from PIL import Image

src = Path(
    r"C:\Users\a933182\.cursor\projects\c-Users-a933182-personal-projects-ostoul-api\assets\c__Users_a933182_AppData_Roaming_Cursor_User_workspaceStorage_918b5a0d245190c45d3121d74aff1b3a_images_ostoul_logo-307d2ac6-9350-46e8-998f-152acb25b5e2.png"
)
im = Image.open(src).convert("RGBA")
charcoal = (15, 15, 17, 255)
web = Path(__file__).resolve().parents[1] / "public"
im.save(web / "ostoul-logo.png", "PNG")


def opaque(size: int) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), charcoal)
    scaled = im.resize((size, size), Image.Resampling.LANCZOS)
    canvas.alpha_composite(scaled)
    return canvas.convert("RGB")


opaque(32).save(web / "favicon.png", "PNG", optimize=True)
opaque(192).save(web / "pwa-192.png", "PNG", optimize=True)
opaque(512).save(web / "pwa-512.png", "PNG", optimize=True)

embed = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
embed.alpha_composite(im.resize((128, 128), Image.Resampling.LANCZOS))
buf = BytesIO()
embed.save(buf, format="PNG", optimize=True)
b64 = b64encode(buf.getvalue()).decode("ascii")
svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">\n'
    f'  <image href="data:image/png;base64,{b64}" width="32" height="32"/>\n'
    "</svg>\n"
)
(web / "favicon.svg").write_text(svg, encoding="utf-8")
print("wrote", web / "favicon.svg", (web / "favicon.svg").stat().st_size)
