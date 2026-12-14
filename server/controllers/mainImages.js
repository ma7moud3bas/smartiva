const { randomUUID } = require("node:crypto");
const { mkdir, writeFile } = require("node:fs/promises");
const path = require("node:path");

const formats = [
  ["png", (data) => data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))],
  ["jpg", (data) => data[0] === 255 && data[1] === 216 && data[2] === 255],
  ["webp", (data) => data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WEBP"],
];

async function uploadMainImage(req, res, next) {
  try {
    const file = req.files?.uploadedFile;
    const format = file?.data && formats.find(([, matches]) => matches(file.data));
    if (!format) return res.status(400).json({ error: "Choose a PNG, JPEG or WebP image." });
    const filename = randomUUID() + "." + format[0];
    const root = process.env.UPLOAD_DIR || path.resolve(__dirname, "../../uploads");
    const directory = path.join(root, req.tenant.id);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, filename), file.data, { flag: "wx" });
    return res.json({ filename: "api/storefront/v1/assets/" + filename });
  } catch (error) {
    next(error);
  }
}

module.exports = { uploadMainImage };
