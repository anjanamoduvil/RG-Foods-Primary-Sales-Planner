import fitz # PyMuPDF
import sys

try:
    doc = fitz.open("c:/Users/VICTUS/RG/R G Logo copy.pdf")
    page = doc.load_page(0) # load first page
    pix = page.get_pixmap(dpi=300) # render to high-res image
    pix.save("c:/Users/VICTUS/RG/rg_logo.png")
    print("SUCCESS: PDF logo converted to high-resolution PNG image!")
except Exception as e:
    print(f"ERROR: {str(e)}")
    sys.exit(1)
