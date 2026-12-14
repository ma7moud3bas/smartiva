const { randomBytes, randomUUID } = require("node:crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../utills/db");
const { HttpError, hash, publicUser, text } = require("./http");

const TOKEN_AGE = 15 * 60;
const REFRESH_AGE = 14 * 24 * 60 * 60 * 1000;
const issuer = "smartiva-mobile";
const sessionKey = () => randomBytes(32).toString("base64url");

function mobileSecret() {
  if (!process.env.MOBILE_AUTH_SECRET) throw new HttpError(503, "Mobile authentication is not configured.");
  return process.env.MOBILE_AUTH_SECRET;
}

function readAccessToken(token) {
  try {
    return jwt.verify(token, mobileSecret(), { issuer, algorithms: ["HS256"] });
  } catch {
    throw new HttpError(401, "Your session has expired. Sign in again.");
  }
}

async function registerUser(body) {
  const email = text(body?.email, 191).toLowerCase();
  const password = body?.password;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, "Enter a valid email and a password of 8 to 72 bytes.");
  }
  try {
    return await db.user.create({
      data: {
        email, role: "user", name: text(body.name) || null,
        password: await bcrypt.hash(password, 12),
      },
    });
  } catch (error) {
    if (error.code === "P2002") throw new HttpError(409, "An account already exists for that email.");
    throw error;
  }
}

async function issueSession(user, tenantId, existing) {
  const refreshToken = sessionKey();
  const tokenHash = hash(refreshToken);
  const id = existing?.id ?? randomUUID();
  if (existing) {
    const updated = await db.mobileSession.updateMany({
      where: { id, tokenHash: existing.tokenHash, expiresAt: { gt: new Date() } },
      data: { tokenHash },
    });
    if (updated.count !== 1) throw new HttpError(401, "Your session has expired. Sign in again.");
  } else {
    await db.mobileSession.create({
      data: { id, userId: user.id, tokenHash, expiresAt: new Date(Date.now() + REFRESH_AGE) },
    });
  }
  const accessToken = jwt.sign({ tenantId, sid: id }, mobileSecret(), {
    subject: user.id, issuer, algorithm: "HS256", expiresIn: TOKEN_AGE,
  });
  return { accessToken, refreshToken, expiresIn: TOKEN_AGE, user: publicUser(user) };
}

async function login(request, response) {
  const email = text(request.body?.email).toLowerCase();
  const password = request.body?.password;
  const user = email && await db.user.findFirst({ where: { email, role: "user" } });
  if (!user?.password || typeof password !== "string" || Buffer.byteLength(password) > 72 ||
      !await bcrypt.compare(password, user.password)) {
    throw new HttpError(401, "Email or password is incorrect.");
  }
  response.json(await issueSession(user, request.tenant.id));
}

async function refresh(request, response) {
  const token = text(request.body?.refreshToken, 80);
  if (!token) throw new HttpError(401, "Your session has expired. Sign in again.");
  const existing = await db.mobileSession.findFirst({
    where: { tokenHash: hash(token), expiresAt: { gt: new Date() } },
    include: { user: true },
  });
  if (!existing) throw new HttpError(401, "Your session has expired. Sign in again.");
  response.json(await issueSession(existing.user, request.tenant.id, existing));
}

async function logout(request, response) {
  const token = text(request.body?.refreshToken, 80);
  if (token) await db.mobileSession.deleteMany({ where: { tokenHash: hash(token) } });
  response.status(204).end();
}

module.exports = { registerUser, login, refresh, logout, readAccessToken };
