import crypto from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(moduleDir, "..");
const OFFERS_DIR = path.join(projectRoot, "public", "assets", "mistwood", "offers");
export const offerUploadDir = path.join(projectRoot, "public", "uploads", "offers");
export const OFFER_UPLOAD_PREFIX = "/uploads/offers/";

const FALLBACK_OFFER_IMAGE_KEYS = [
  "highland-escape",
  "long-stay",
  "family-getaway",
  "romantic-retreat",
  "festive-holiday",
];

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const EXT_BY_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

function readOfferImageCatalog() {
  const manifest = path.join(OFFERS_DIR, "sources.json");
  if (!existsSync(manifest)) {
    return FALLBACK_OFFER_IMAGE_KEYS.map((key) => ({ key, file: `${key}.jpg` }));
  }
  try {
    const data = JSON.parse(readFileSync(manifest, "utf8"));
    const photos = Array.isArray(data.photos) ? data.photos : [];
    const rows = photos
      .map((photo) => {
        const file = String(photo.file || "").trim();
        if (!file) return null;
        const key = String(photo.key || file.replace(/\.(jpg|jpeg|png|webp)$/i, "")).trim();
        return { key, file };
      })
      .filter(Boolean);
    return rows.length ? rows : FALLBACK_OFFER_IMAGE_KEYS.map((key) => ({ key, file: `${key}.jpg` }));
  } catch {
    return FALLBACK_OFFER_IMAGE_KEYS.map((key) => ({ key, file: `${key}.jpg` }));
  }
}

let catalogCache = null;

function getOfferImageCatalog() {
  if (!catalogCache) catalogCache = readOfferImageCatalog();
  return catalogCache;
}

export function getOfferImageKeys() {
  return getOfferImageCatalog().map((row) => row.key);
}

export async function ensureOfferUploadDir() {
  await fs.mkdir(offerUploadDir, { recursive: true });
}

function safeUniqueFilename(mimetype) {
  const ext = EXT_BY_MIME[mimetype];
  if (!ext) return null;
  return `${crypto.randomUUID()}${ext}`;
}

export const offerImageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, offerUploadDir),
    filename: (_req, file, cb) => {
      const name = safeUniqueFilename(file.mimetype);
      if (!name) return cb(new Error("Unsupported image type."));
      cb(null, name);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPEG, PNG, WebP, and AVIF images are allowed."));
  },
});

export function handleOfferImageUpload(req, res, next) {
  const type = String(req.headers["content-type"] || "");
  if (!type.includes("multipart/form-data")) return next();
  offerImageUpload.single("image")(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "Image must be 10 MB or smaller." });
    }
    return res.status(400).json({ error: error.message || "Image upload failed." });
  });
}

export function offerUploadPublicPath(filename) {
  return `${OFFER_UPLOAD_PREFIX}${filename}`;
}

export function isOfferUploadPath(imageUrl) {
  return typeof imageUrl === "string" && imageUrl.startsWith(OFFER_UPLOAD_PREFIX);
}

export async function deleteOfferFileIfUploaded(imageUrl) {
  if (!isOfferUploadPath(imageUrl)) return;
  const relative = imageUrl.slice(OFFER_UPLOAD_PREFIX.length);
  if (!relative || relative.includes("..") || relative.includes("/") || relative.includes("\\")) return;
  const full = path.normalize(path.join(offerUploadDir, relative));
  if (!full.startsWith(offerUploadDir)) return;
  await fs.unlink(full).catch(() => {});
}

const OFFER_SELECT = `
  select id,
         name,
         description,
         discount_percent as "discountPercent",
         start_date::text as "startDate",
         end_date::text as "endDate",
         min_nights as "minNights",
         image_key as "imageKey",
         image_url as "imageUrl",
         image_alt as "imageAlt",
         featured,
         badge,
         sort_order as "sortOrder",
         active
    from special_offers
`;

export function offerImageUrl(imageKey) {
  const catalog = getOfferImageCatalog();
  const hit = catalog.find((row) => row.key === imageKey);
  const fallback = catalog[0] || { file: "highland-escape.jpg" };
  const file = hit?.file || fallback.file;
  return `/assets/mistwood/offers/${file}`;
}

export function mapOfferRow(row) {
  const uploaded = typeof row.imageUrl === "string" ? row.imageUrl.trim() : "";
  return {
    ...row,
    discountPercent: Number(row.discountPercent),
    minNights: Number(row.minNights),
    sortOrder: Number(row.sortOrder),
    imageUrl: uploaded || offerImageUrl(row.imageKey),
  };
}

export async function listPublicOffers(pool) {
  const { rows } = await pool.query(
    `${OFFER_SELECT} where active order by featured desc, sort_order asc, start_date asc`,
  );
  return rows.map(mapOfferRow);
}

export async function listAdminOffers(pool) {
  const { rows } = await pool.query(`${OFFER_SELECT} order by sort_order asc, start_date asc`);
  return rows.map(mapOfferRow);
}

function readBoolean(value, fallback) {
  if (value === true || value === "true" || value === "1" || value === 1 || value === "on") return true;
  if (value === false || value === "false" || value === "0" || value === 0 || value === "") return false;
  if (value == null) return fallback;
  return Boolean(value);
}

export function validateOfferBody(body, { partial = false } = {}) {
  const errors = [];
  const out = {};
  const source = body && typeof body === "object" ? body : {};

  if (!partial || "name" in source) {
    const name = typeof source.name === "string" ? source.name.trim() : "";
    if (!name || name.length > 120) errors.push("Offer name is required (max 120 characters).");
    else out.name = name;
  }

  if (!partial || "discountPercent" in source) {
    const pct = Number(source.discountPercent);
    if (!Number.isFinite(pct) || pct <= 0 || pct > 100) errors.push("Discount must be between 1 and 100.");
    else out.discountPercent = pct;
  }

  if (!partial || "startDate" in source || "endDate" in source) {
    const startDate = String(source.startDate || "").slice(0, 10);
    const endDate = String(source.endDate || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      errors.push("Valid start and end dates are required (YYYY-MM-DD).");
    } else if (endDate <= startDate) {
      errors.push("End date must be after start date.");
    } else {
      out.startDate = startDate;
      out.endDate = endDate;
    }
  }

  if (!partial || "minNights" in source) {
    const minNights = Number.parseInt(source.minNights, 10);
    if (!Number.isInteger(minNights) || minNights < 1 || minNights > 60) {
      errors.push("Minimum nights must be between 1 and 60.");
    } else out.minNights = minNights;
  }

  if (!partial || "imageKey" in source) {
    const imageKey = typeof source.imageKey === "string" ? source.imageKey.trim() : "";
    if (!imageKey) {
      if (!partial) out.imageKey = "highland-escape";
    } else if (!getOfferImageKeys().includes(imageKey)) {
      errors.push("Choose a valid offer image.");
    } else {
      out.imageKey = imageKey;
    }
  }

  if (!partial || "description" in source) {
    const description = typeof source.description === "string" ? source.description.trim().slice(0, 2000) : "";
    if (!description) errors.push("Description is required.");
    else out.description = description;
  }

  if (!partial || "imageAlt" in source) {
    out.imageAlt = typeof source.imageAlt === "string" ? source.imageAlt.trim().slice(0, 240) : "";
  }

  if (!partial || "featured" in source) out.featured = readBoolean(source.featured, false);
  if (!partial || "active" in source) out.active = readBoolean(source.active, true);

  if (!partial || "badge" in source) {
    const badge = source.badge == null || source.badge === "" ? null : String(source.badge).trim().slice(0, 80);
    out.badge = badge;
  }

  if (!partial || "sortOrder" in source) {
    const sortOrder = Number.parseInt(source.sortOrder, 10);
    out.sortOrder = Number.isFinite(sortOrder) ? sortOrder : 0;
  }

  return { errors, out };
}
