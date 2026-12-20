from PIL import Image

for path, fmt in [("tamil-calendar.png", "PNG"), ("tamil.bmp", "BMP"), ("english.bmp", "BMP")]:
    with Image.open(path) as image:
        image.verify()
    with Image.open(path) as image:
        image.load()
        if image.format != fmt or image.size != (800, 480):
            raise ValueError(f"Invalid format or dimensions: {path}")
        if fmt == "BMP":
            with open(path, "rb") as file:
                header = file.read(54)
            if (image.mode != "RGB" or header[:2] != b"BM"
                    or int.from_bytes(header[28:30], "little") != 24
                    or int.from_bytes(header[30:34], "little") != 0):
                raise ValueError(f"Expected uncompressed 24-bit RGB BMP: {path}")
        gray = image.convert("L")
        if sum(gray.histogram()[:240]) < 3840 or sum(gray.histogram()[240:]) < 3840:
            raise ValueError(f"Blank or nearly uniform calendar image: {path}")
        print(f"Validated {path}: {fmt}, {image.size}, {image.mode}")
