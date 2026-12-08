import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router, type Request, type Response } from 'express';
import { db, UPLOADS_DIR } from './db.ts';
import {
  attachAuthUser,
  clearSessionCookie,
  createSession,
  hashPassword,
  requireAdmin,
  requireAuth,
  requirePasswordReady,
  revokeAllUserSessions,
  revokeSessionByHash,
  setSessionCookie,
  verifyPassword,
  type AuthenticatedRequest,
  type UserRole,
} from './auth.ts';

export const apiRouter = Router();

apiRouter.use(attachAuthUser);

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatPropertyRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    propertyCode: String(row.property_code),
    title: String(row.title),
    description: String(row.description),
    category: String(row.category),
    listingType: String(row.listing_type) as 'Sale' | 'Rent',
    price: Number(row.price),
    currency: String(row.currency || 'USD'),
    city: String(row.city),
    district: String(row.district),
    address: String(row.address),
    areaSqm: Number(row.area_sqm),
    bedrooms: Number(row.bedrooms),
    bathrooms: Number(row.bathrooms),
    facilities: safeJsonParse<string[]>(row.facilities_json, []),
    images: safeJsonParse<string[]>(row.images_json, []),
    ownerName: String(row.owner_name || ''),
    ownerPhone: String(row.owner_phone || ''),
    agentId: row.agent_id ? Number(row.agent_id) : null,
    agentName: row.agent_name ? String(row.agent_name) : null,
    agentPhone: row.agent_phone ? String(row.agent_phone) : null,
    agentWhatsapp: row.agent_whatsapp ? String(row.agent_whatsapp) : null,
    agentEmail: row.agent_email ? String(row.agent_email) : null,
    agentPhoto: row.agent_photo ? String(row.agent_photo) : null,
    submittedByUserId: row.submitted_by_user_id ? Number(row.submitted_by_user_id) : null,
    status: String(row.status),
    featured: Number(row.featured) === 1,
    listingDate: String(row.listing_date),
    createdAt: String(row.created_at),
  };
}

function sanitizeImageUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

function getSetting<T>(key: string, fallback: T): T {
  const row = db.prepare(`SELECT value_json FROM system_settings WHERE key = ?`).get(key) as
    | { value_json: string }
    | undefined;
  if (!row) return fallback;
  return safeJsonParse<T>(row.value_json, fallback);
}

// =========================
// AUTHENTICATION ENDPOINTS
// =========================

apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  const userRow = db
    .prepare(
      `SELECT id, username, password_hash, role, full_name, email, phone, whatsapp, city,
              avatar_url, is_active, must_change_password, created_at
       FROM users WHERE username = ? COLLATE NOCASE`
    )
    .get(username) as Record<string, unknown> | undefined;

  if (!userRow || !verifyPassword(password, String(userRow.password_hash))) {
    res.status(401).json({ error: 'Invalid username or password.' });
    return;
  }

  if (Number(userRow.is_active) !== 1) {
    res.status(403).json({ error: 'This account has been deactivated. Contact an administrator.' });
    return;
  }

  const userId = Number(userRow.id);
  const userAgent = String(req.headers['user-agent'] || 'Web Browser');
  const rawToken = createSession(userId, userAgent);
  setSessionCookie(req, res, rawToken);

  res.json({
    token: rawToken,
    user: {
      id: userId,
      username: String(userRow.username),
      role: String(userRow.role) as UserRole,
      fullName: String(userRow.full_name || ''),
      email: String(userRow.email || ''),
      phone: String(userRow.phone || ''),
      whatsapp: String(userRow.whatsapp || ''),
      city: String(userRow.city || ''),
      avatarUrl: String(userRow.avatar_url || ''),
      isActive: true,
      mustChangePassword: Number(userRow.must_change_password) === 1,
      createdAt: String(userRow.created_at),
    },
  });
});

apiRouter.post('/auth/register', (req: Request, res: Response) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
  const city = typeof req.body?.city === 'string' ? req.body.city.trim() : 'Mogadishu';

  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
    res.status(400).json({
      error: 'Username must be 3–32 characters and contain only letters, numbers, dots, or underscores.',
    });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const existing = db
    .prepare(`SELECT id FROM users WHERE username = ? COLLATE NOCASE`)
    .get(username);
  if (existing) {
    res.status(409).json({ error: 'Username is already taken.' });
    return;
  }

  // Always force USER role on public registration
  const result = db
    .prepare(
      `INSERT INTO users (username, password_hash, role, full_name, email, phone, whatsapp, city, is_active, must_change_password)
       VALUES (?, ?, 'USER', ?, ?, ?, ?, ?, 1, 0)`
    )
    .run(
      username,
      hashPassword(password),
      fullName || username,
      email,
      phone,
      phone.replace(/[^+\d]/g, ''),
      city
    );

  const userId = Number(result.lastInsertRowid);
  const rawToken = createSession(userId, String(req.headers['user-agent'] || 'Web Browser'));
  setSessionCookie(req, res, rawToken);

  const created = db
    .prepare(
      `SELECT id, username, role, full_name, email, phone, whatsapp, city, avatar_url, is_active, must_change_password, created_at
       FROM users WHERE id = ?`
    )
    .get(userId) as Record<string, unknown>;

  res.status(201).json({
    token: rawToken,
    user: {
      id: Number(created.id),
      username: String(created.username),
      role: 'USER' as UserRole,
      fullName: String(created.full_name || ''),
      email: String(created.email || ''),
      phone: String(created.phone || ''),
      whatsapp: String(created.whatsapp || ''),
      city: String(created.city || ''),
      avatarUrl: String(created.avatar_url || ''),
      isActive: true,
      mustChangePassword: false,
      createdAt: String(created.created_at),
    },
  });
});

apiRouter.post('/auth/logout', (req: AuthenticatedRequest, res: Response) => {
  if (req.sessionTokenHash) {
    revokeSessionByHash(req.sessionTokenHash);
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

apiRouter.get('/auth/me', (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser || null });
});

apiRouter.post('/auth/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.authUser!;
  const currentPassword =
    typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: 'Current password and new password are required.' });
    return;
  }
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }
  if (currentPassword === newPassword) {
    res.status(400).json({ error: 'New password must be different from your current password.' });
    return;
  }

  const row = db.prepare(`SELECT password_hash FROM users WHERE id = ?`).get(user.id) as {
    password_hash: string;
  };
  if (!verifyPassword(currentPassword, row.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  db.prepare(
    `UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = datetime('now') WHERE id = ?`
  ).run(hashPassword(newPassword), user.id);

  res.json({ ok: true, mustChangePassword: false });
});

apiRouter.patch(
  '/auth/profile',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const fullName =
      typeof req.body?.fullName === 'string' ? req.body.fullName.trim().slice(0, 100) : user.fullName;
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 120) : user.email;
    const phone =
      typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 40) : user.phone;
    const whatsapp =
      typeof req.body?.whatsapp === 'string' ? req.body.whatsapp.trim().slice(0, 40) : user.whatsapp;
    const city = typeof req.body?.city === 'string' ? req.body.city.trim().slice(0, 60) : user.city;

    let nextUsername = user.username;
    if (
      user.role === 'ADMIN' &&
      typeof req.body?.username === 'string' &&
      req.body.username.trim() !== user.username
    ) {
      const candidate = req.body.username.trim();
      if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(candidate)) {
        res.status(400).json({ error: 'Invalid username format.' });
        return;
      }
      const conflict = db
        .prepare(`SELECT id FROM users WHERE username = ? COLLATE NOCASE AND id != ?`)
        .get(candidate, user.id);
      if (conflict) {
        res.status(409).json({ error: 'That username is already in use.' });
        return;
      }
      nextUsername = candidate;
    }

    db.prepare(
      `UPDATE users SET username = ?, full_name = ?, email = ?, phone = ?, whatsapp = ?, city = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(nextUsername, fullName, email, phone, whatsapp, city, user.id);

    res.json({
      user: {
        ...user,
        username: nextUsername,
        fullName,
        email,
        phone,
        whatsapp,
        city,
      },
    });
  }
);

apiRouter.get(
  '/auth/sessions',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT id, user_agent, expires_at, created_at, token_hash FROM sessions WHERE user_id = ? ORDER BY created_at DESC`
      )
      .all(req.authUser!.id) as Array<Record<string, unknown>>;

    res.json({
      sessions: rows.map((r) => ({
        id: Number(r.id),
        userAgent: String(r.user_agent),
        expiresAt: String(r.expires_at),
        createdAt: String(r.created_at),
        isCurrent: String(r.token_hash) === req.sessionTokenHash,
      })),
    });
  }
);

apiRouter.delete(
  '/auth/sessions/:id',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid session ID.' });
      return;
    }
    db.prepare(`DELETE FROM sessions WHERE id = ? AND user_id = ?`).run(id, req.authUser!.id);
    res.json({ ok: true });
  }
);

// =========================
// PUBLIC ENDPOINTS
// =========================

apiRouter.get('/public/settings', (_req: Request, res: Response) => {
  res.json({
    branding: getSetting('branding', {}),
    homepage: getSetting('homepage', {}),
    general: getSetting('general', {}),
  });
});

apiRouter.get('/public/meta', (_req: Request, res: Response) => {
  const categories = db
    .prepare(`SELECT id, name, somali_name, description, is_active, sort_order FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, id ASC`)
    .all() as Array<Record<string, unknown>>;

  const locations = db
    .prepare(`SELECT id, city, somali_name, region, districts_json, is_active, sort_order FROM locations WHERE is_active = 1 ORDER BY sort_order ASC, id ASC`)
    .all() as Array<Record<string, unknown>>;

  const cityCountsRaw = db
    .prepare(`SELECT city, COUNT(*) AS count FROM properties WHERE status = 'Available' GROUP BY city`)
    .all() as Array<{ city: string; count: number }>;
  const cityCounts: Record<string, number> = {};
  for (const row of cityCountsRaw) {
    cityCounts[row.city] = Number(row.count);
  }

  const categoryCountsRaw = db
    .prepare(`SELECT category, COUNT(*) AS count FROM properties WHERE status = 'Available' GROUP BY category`)
    .all() as Array<{ category: string; count: number }>;
  const categoryCounts: Record<string, number> = {};
  for (const row of categoryCountsRaw) {
    categoryCounts[row.category] = Number(row.count);
  }

  const agents = db
    .prepare(`SELECT id, name, title, city, phone, whatsapp, email, bio, photo_url, languages, verified FROM agents WHERE is_active = 1 ORDER BY id ASC`)
    .all() as Array<Record<string, unknown>>;

  res.json({
    categories: categories.map((c) => ({
      id: Number(c.id),
      name: String(c.name),
      somaliName: String(c.somali_name),
      description: String(c.description),
      availableCount: categoryCounts[String(c.name)] || 0,
    })),
    locations: locations.map((l) => ({
      id: Number(l.id),
      city: String(l.city),
      somaliName: String(l.somali_name),
      region: String(l.region),
      districts: safeJsonParse<string[]>(l.districts_json, []),
      availableCount: cityCounts[String(l.city)] || 0,
    })),
    agents: agents.map((a) => ({
      id: Number(a.id),
      name: String(a.name),
      title: String(a.title),
      city: String(a.city),
      phone: String(a.phone),
      whatsapp: String(a.whatsapp),
      email: String(a.email),
      bio: String(a.bio),
      photoUrl: String(a.photo_url),
      languages: String(a.languages),
      verified: Number(a.verified) === 1,
    })),
  });
});

apiRouter.get('/public/properties', (req: AuthenticatedRequest, res: Response) => {
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const listingType =
    typeof req.query.listingType === 'string' ? req.query.listingType.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const minBeds = req.query.minBeds ? Number(req.query.minBeds) : null;
  const minBaths = req.query.minBaths ? Number(req.query.minBaths) : null;
  const minArea = req.query.minArea ? Number(req.query.minArea) : null;
  const featured = req.query.featured === '1' || req.query.featured === 'true';

  const requestedStatus =
    typeof req.query.status === 'string' ? req.query.status.trim() : 'Available';
  // Public queries may only inspect Available (or Rented/Sold if requested explicitly), never Pending/Rejected unless Admin
  const isAdmin = req.authUser?.role === 'ADMIN' && !req.authUser.mustChangePassword;
  const allowedPublicStatuses = ['Available', 'Rented', 'Sold'];
  const statusFilter = isAdmin
    ? requestedStatus
    : allowedPublicStatuses.includes(requestedStatus)
      ? requestedStatus
      : 'Available';

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(60, Math.max(1, Number(req.query.limit) || 12));
  const offset = (page - 1) * limit;

  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
  let orderBy = 'p.featured DESC, p.listing_date DESC, p.id DESC';
  if (sort === 'price_asc') orderBy = 'p.price ASC, p.id ASC';
  if (sort === 'price_desc') orderBy = 'p.price DESC, p.id DESC';
  if (sort === 'area_desc') orderBy = 'p.area_sqm DESC, p.id DESC';

  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (statusFilter && statusFilter !== 'ALL') {
    clauses.push('p.status = ?');
    params.push(statusFilter);
  }
  if (city) {
    clauses.push('p.city = ?');
    params.push(city);
  }
  if (district) {
    clauses.push('p.district = ?');
    params.push(district);
  }
  if (category) {
    clauses.push('p.category = ?');
    params.push(category);
  }
  if (listingType === 'Sale' || listingType === 'Rent') {
    clauses.push('p.listing_type = ?');
    params.push(listingType);
  }
  if (minPrice !== null && !Number.isNaN(minPrice)) {
    clauses.push('p.price >= ?');
    params.push(minPrice);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice) && maxPrice > 0) {
    clauses.push('p.price <= ?');
    params.push(maxPrice);
  }
  if (minBeds !== null && !Number.isNaN(minBeds) && minBeds > 0) {
    clauses.push('p.bedrooms >= ?');
    params.push(minBeds);
  }
  if (minBaths !== null && !Number.isNaN(minBaths) && minBaths > 0) {
    clauses.push('p.bathrooms >= ?');
    params.push(minBaths);
  }
  if (minArea !== null && !Number.isNaN(minArea) && minArea > 0) {
    clauses.push('p.area_sqm >= ?');
    params.push(minArea);
  }
  if (featured) {
    clauses.push('p.featured = 1');
  }
  if (search) {
    clauses.push(
      `(p.title LIKE ? OR p.description LIKE ? OR p.city LIKE ? OR p.district LIKE ? OR p.property_code LIKE ?)`
    );
    const term = `%${search}%`;
    params.push(term, term, term, term, term);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS count FROM properties p ${whereSql}`)
    .get(...params) as { count: number };
  const total = Number(totalRow.count);

  const rows = db
    .prepare(
      `SELECT p.*, a.name AS agent_name, a.phone AS agent_phone, a.whatsapp AS agent_whatsapp,
              a.email AS agent_email, a.photo_url AS agent_photo
       FROM properties p
       LEFT JOIN agents a ON a.id = p.agent_id
       ${whereSql}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Array<Record<string, unknown>>;

  res.json({
    items: rows.map(formatPropertyRow),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

apiRouter.get('/public/properties/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid property ID.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT p.*, a.name AS agent_name, a.phone AS agent_phone, a.whatsapp AS agent_whatsapp,
              a.email AS agent_email, a.photo_url AS agent_photo
       FROM properties p
       LEFT JOIN agents a ON a.id = p.agent_id
       WHERE p.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }

  const isAdmin = req.authUser?.role === 'ADMIN' && !req.authUser.mustChangePassword;
  const isOwner = req.authUser && Number(row.submitted_by_user_id) === req.authUser.id;
  if ((row.status === 'Pending Approval' || row.status === 'Rejected') && !isAdmin && !isOwner) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }

  const similarRows = db
    .prepare(
      `SELECT p.*, a.name AS agent_name, a.phone AS agent_phone, a.whatsapp AS agent_whatsapp,
              a.email AS agent_email, a.photo_url AS agent_photo
       FROM properties p
       LEFT JOIN agents a ON a.id = p.agent_id
       WHERE p.city = ? AND p.id != ? AND p.status = 'Available'
       ORDER BY (CASE WHEN p.category = ? THEN 0 ELSE 1 END), p.featured DESC, p.id DESC
       LIMIT 4`
    )
    .all(String(row.city), id, String(row.category)) as Array<Record<string, unknown>>;

  res.json({
    property: formatPropertyRow(row),
    similar: similarRows.map(formatPropertyRow),
  });
});

apiRouter.post('/public/inquiries', (req: AuthenticatedRequest, res: Response) => {
  const propertyId = req.body?.propertyId ? Number(req.body.propertyId) : null;
  const senderName =
    typeof req.body?.senderName === 'string' ? req.body.senderName.trim().slice(0, 120) : '';
  const senderPhone =
    typeof req.body?.senderPhone === 'string' ? req.body.senderPhone.trim().slice(0, 40) : '';
  const senderEmail =
    typeof req.body?.senderEmail === 'string' ? req.body.senderEmail.trim().slice(0, 120) : '';
  const message =
    typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1200) : '';

  if (!senderName || !senderPhone || !message) {
    res.status(400).json({ error: 'Name, phone number, and message are required.' });
    return;
  }

  if (propertyId !== null) {
    const prop = db.prepare(`SELECT id FROM properties WHERE id = ?`).get(propertyId);
    if (!prop) {
      res.status(404).json({ error: 'Referenced property does not exist.' });
      return;
    }
  }

  const result = db
    .prepare(
      `INSERT INTO inquiries (property_id, user_id, sender_name, sender_phone, sender_email, message, status)
       VALUES (?, ?, ?, ?, ?, ?, 'New')`
    )
    .run(propertyId, req.authUser?.id ?? null, senderName, senderPhone, senderEmail, message);

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    ok: true,
  });
});

// =========================
// AUTHENTICATED USER ROUTES
// =========================

apiRouter.get(
  '/user/saved',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT p.*, a.name AS agent_name, a.phone AS agent_phone, a.whatsapp AS agent_whatsapp,
                a.email AS agent_email, a.photo_url AS agent_photo
         FROM saved_properties sp
         JOIN properties p ON p.id = sp.property_id
         LEFT JOIN agents a ON a.id = p.agent_id
         WHERE sp.user_id = ?
         ORDER BY sp.created_at DESC`
      )
      .all(req.authUser!.id) as Array<Record<string, unknown>>;

    res.json({ items: rows.map(formatPropertyRow) });
  }
);

apiRouter.post(
  '/user/saved/:propertyId',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const propertyId = Number(req.params.propertyId);
    if (!Number.isInteger(propertyId)) {
      res.status(400).json({ error: 'Invalid property ID.' });
      return;
    }
    const exists = db.prepare(`SELECT id FROM properties WHERE id = ?`).get(propertyId);
    if (!exists) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }
    db.prepare(`INSERT OR IGNORE INTO saved_properties (user_id, property_id) VALUES (?, ?)`).run(
      req.authUser!.id,
      propertyId
    );
    res.json({ ok: true });
  }
);

apiRouter.delete(
  '/user/saved/:propertyId',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const propertyId = Number(req.params.propertyId);
    db.prepare(`DELETE FROM saved_properties WHERE user_id = ? AND property_id = ?`).run(
      req.authUser!.id,
      propertyId
    );
    res.json({ ok: true });
  }
);

apiRouter.get(
  '/user/inquiries',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT i.*, p.title AS property_title, p.city AS property_city, p.property_code
         FROM inquiries i
         LEFT JOIN properties p ON p.id = i.property_id
         WHERE i.user_id = ?
         ORDER BY i.created_at DESC`
      )
      .all(req.authUser!.id) as Array<Record<string, unknown>>;

    res.json({
      items: rows.map((r) => ({
        id: Number(r.id),
        propertyId: r.property_id ? Number(r.property_id) : null,
        propertyTitle: r.property_title ? String(r.property_title) : 'General Inquiry',
        propertyCity: r.property_city ? String(r.property_city) : '',
        propertyCode: r.property_code ? String(r.property_code) : '',
        senderName: String(r.sender_name),
        senderPhone: String(r.sender_phone),
        senderEmail: String(r.sender_email),
        message: String(r.message),
        status: String(r.status),
        createdAt: String(r.created_at),
      })),
    });
  }
);

apiRouter.get(
  '/user/properties',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT p.*, a.name AS agent_name, a.phone AS agent_phone, a.whatsapp AS agent_whatsapp,
                a.email AS agent_email, a.photo_url AS agent_photo
         FROM properties p
         LEFT JOIN agents a ON a.id = p.agent_id
         WHERE p.submitted_by_user_id = ?
         ORDER BY p.created_at DESC`
      )
      .all(req.authUser!.id) as Array<Record<string, unknown>>;

    res.json({ items: rows.map(formatPropertyRow) });
  }
);

apiRouter.post(
  '/user/properties',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const description =
      typeof body.description === 'string' ? body.description.trim().slice(0, 2500) : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const listingType = body.listingType === 'Rent' ? 'Rent' : 'Sale';
    const price = Number(body.price);
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const district = typeof body.district === 'string' ? body.district.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const areaSqm = Math.max(0, Number(body.areaSqm) || 0);
    const bedrooms = Math.max(0, Number(body.bedrooms) || 0);
    const bathrooms = Math.max(0, Number(body.bathrooms) || 0);
    const facilities = Array.isArray(body.facilities)
      ? body.facilities.filter((f: unknown): f is string => typeof f === 'string').slice(0, 16)
      : [];
    const images = Array.isArray(body.images)
      ? body.images.map(sanitizeImageUrl).filter(Boolean).slice(0, 8)
      : ['/src/assets/images/hero_hargeisa_residence_1796729455727.jpg'];

    if (!title || !category || !city || !district || !Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'Title, category, city, district, and positive price are required.' });
      return;
    }

    const code = `GS-USR-${Date.now().toString().slice(-6)}`;
    const result = db
      .prepare(
        `INSERT INTO properties (
          property_code, title, description, category, listing_type, price, currency,
          city, district, address, area_sqm, bedrooms, bathrooms, facilities_json, images_json,
          owner_name, owner_phone, submitted_by_user_id, status, featured
        ) VALUES (?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Approval', 0)`
      )
      .run(
        code,
        title,
        description || `${title} in ${district}, ${city}.`,
        category,
        listingType,
        Math.round(price),
        city,
        district,
        address || `${district}, ${city}`,
        Math.round(areaSqm),
        Math.round(bedrooms),
        Math.round(bathrooms),
        JSON.stringify(facilities),
        JSON.stringify(images),
        req.authUser!.fullName || req.authUser!.username,
        req.authUser!.phone || '',
        req.authUser!.id
      );

    res.status(201).json({ id: Number(result.lastInsertRowid), propertyCode: code, status: 'Pending Approval' });
  }
);

apiRouter.patch(
  '/user/properties/:id',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid property ID.' });
      return;
    }
    const existing = db
      .prepare(`SELECT * FROM properties WHERE id = ? AND submitted_by_user_id = ?`)
      .get(id, req.authUser!.id) as Record<string, unknown> | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Listing not found or access denied.' });
      return;
    }

    const b = req.body || {};
    const title = typeof b.title === 'string' && b.title.trim() ? b.title.trim() : String(existing.title);
    const description =
      typeof b.description === 'string' ? b.description.trim() : String(existing.description);
    const price =
      typeof b.price === 'number' && Number.isFinite(b.price) && b.price > 0
        ? Math.round(b.price)
        : Number(existing.price);

    db.prepare(
      `UPDATE properties SET title = ?, description = ?, price = ?, updated_at = datetime('now') WHERE id = ? AND submitted_by_user_id = ?`
    ).run(title, description, price, id, req.authUser!.id);

    res.json({ ok: true });
  }
);

apiRouter.delete(
  '/user/properties/:id',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    const info = db
      .prepare(`DELETE FROM properties WHERE id = ? AND submitted_by_user_id = ?`)
      .run(id, req.authUser!.id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Listing not found or access denied.' });
      return;
    }
    res.json({ ok: true });
  }
);

// =========================
// ADMIN ENDPOINTS
// =========================

apiRouter.get('/admin/stats', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const counts = db
    .prepare(
      `SELECT
        COUNT(*) AS totalProperties,
        SUM(CASE WHEN listing_type = 'Sale' THEN 1 ELSE 0 END) AS forSaleCount,
        SUM(CASE WHEN listing_type = 'Rent' THEN 1 ELSE 0 END) AS forRentCount,
        SUM(CASE WHEN status = 'Pending Approval' THEN 1 ELSE 0 END) AS pendingCount,
        SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) AS approvedCount,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejectedCount,
        SUM(CASE WHEN status = 'Rented' THEN 1 ELSE 0 END) AS rentedCount,
        SUM(CASE WHEN status = 'Sold' THEN 1 ELSE 0 END) AS soldCount
       FROM properties`
    )
    .get() as Record<string, number>;

  const userCounts = db
    .prepare(
      `SELECT
        SUM(CASE WHEN role = 'USER' THEN 1 ELSE 0 END) AS totalUsers,
        SUM(CASE WHEN role = 'ADMIN' THEN 1 ELSE 0 END) AS totalAdmins,
        SUM(CASE WHEN role = 'AGENT' THEN 1 ELSE 0 END) AS totalAgentUsers
       FROM users`
    )
    .get() as Record<string, number>;

  const totalAgents = (
    db.prepare(`SELECT COUNT(*) AS count FROM agents`).get() as { count: number }
  ).count;
  const totalCustomers = (
    db.prepare(`SELECT COUNT(*) AS count FROM customers`).get() as { count: number }
  ).count;
  const inquiryCounts = db
    .prepare(
      `SELECT COUNT(*) AS totalInquiries,
              SUM(CASE WHEN status = 'New' THEN 1 ELSE 0 END) AS newInquiriesCount
       FROM inquiries`
    )
    .get() as Record<string, number>;

  const byCity = db
    .prepare(
      `SELECT city,
              COUNT(*) AS total,
              SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) AS available,
              SUM(CASE WHEN listing_type = 'Sale' THEN 1 ELSE 0 END) AS sale,
              SUM(CASE WHEN listing_type = 'Rent' THEN 1 ELSE 0 END) AS rent
       FROM properties
       GROUP BY city
       ORDER BY available DESC, city ASC`
    )
    .all() as Array<Record<string, unknown>>;

  const byCategory = db
    .prepare(
      `SELECT category, COUNT(*) AS count
       FROM properties
       GROUP BY category
       ORDER BY count DESC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    totalProperties: Number(counts.totalProperties || 0),
    forSaleCount: Number(counts.forSaleCount || 0),
    forRentCount: Number(counts.forRentCount || 0),
    pendingCount: Number(counts.pendingCount || 0),
    approvedCount: Number(counts.approvedCount || 0),
    rejectedCount: Number(counts.rejectedCount || 0),
    rentedCount: Number(counts.rentedCount || 0),
    soldCount: Number(counts.soldCount || 0),
    totalUsers: Number(userCounts.totalUsers || 0),
    totalAdmins: Number(userCounts.totalAdmins || 0),
    totalAgents: Number(totalAgents || 0),
    totalCustomers: Number(totalCustomers || 0),
    totalInquiries: Number(inquiryCounts.totalInquiries || 0),
    newInquiriesCount: Number(inquiryCounts.newInquiriesCount || 0),
    byCity: byCity.map((c) => ({
      city: String(c.city),
      total: Number(c.total),
      available: Number(c.available),
      sale: Number(c.sale),
      rent: Number(c.rent),
    })),
    byCategory: byCategory.map((c) => ({
      category: String(c.category),
      count: Number(c.count),
    })),
  });
});

// User & Admin Management
apiRouter.get('/admin/users', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (role === 'ADMIN' || role === 'USER' || role === 'AGENT') {
    clauses.push('role = ?');
    params.push(role);
  }
  if (status === 'active') {
    clauses.push('is_active = 1');
  } else if (status === 'inactive') {
    clauses.push('is_active = 0');
  }
  if (search) {
    clauses.push('(username LIKE ? OR full_name LIKE ? OR email LIKE ? OR city LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT id, username, role, full_name, email, phone, whatsapp, city, avatar_url,
              is_active, must_change_password, created_at, updated_at
       FROM users ${whereSql} ORDER BY role ASC, created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  res.json({
    users: rows.map((r) => ({
      id: Number(r.id),
      username: String(r.username),
      role: String(r.role) as UserRole,
      fullName: String(r.full_name || ''),
      email: String(r.email || ''),
      phone: String(r.phone || ''),
      whatsapp: String(r.whatsapp || ''),
      city: String(r.city || ''),
      avatarUrl: String(r.avatar_url || ''),
      isActive: Number(r.is_active) === 1,
      mustChangePassword: Number(r.must_change_password) === 1,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    })),
  });
});

apiRouter.post('/admin/users', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const temporaryPassword =
    typeof req.body?.temporaryPassword === 'string' ? req.body.temporaryPassword : '';
  const role: UserRole =
    req.body?.role === 'ADMIN' ? 'ADMIN' : req.body?.role === 'AGENT' ? 'AGENT' : 'USER';
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
  const city = typeof req.body?.city === 'string' ? req.body.city.trim() : 'Mogadishu';

  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
    res.status(400).json({ error: 'Username must be 3–32 characters (letters, numbers, _, ., -).' });
    return;
  }
  if (temporaryPassword.length < 8) {
    res.status(400).json({ error: 'Temporary password must be at least 8 characters.' });
    return;
  }

  const existing = db
    .prepare(`SELECT id FROM users WHERE username = ? COLLATE NOCASE`)
    .get(username);
  if (existing) {
    res.status(409).json({ error: 'Username already exists.' });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO users (username, password_hash, role, full_name, email, phone, whatsapp, city, is_active, must_change_password)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`
    )
    .run(
      username,
      hashPassword(temporaryPassword),
      role,
      fullName || username,
      email,
      phone,
      phone.replace(/[^+\d]/g, ''),
      city
    );

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    username,
    role,
    mustChangePassword: true,
  });
});

apiRouter.patch('/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId)) {
    res.status(400).json({ error: 'Invalid user ID.' });
    return;
  }

  const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId) as
    | Record<string, unknown>
    | undefined;
  if (!target) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const currentRole = String(target.role) as UserRole;
  const currentActive = Number(target.is_active) === 1;

  const nextRole: UserRole =
    req.body?.role === 'ADMIN' || req.body?.role === 'USER' || req.body?.role === 'AGENT'
      ? req.body.role
      : currentRole;
  const nextActive =
    typeof req.body?.isActive === 'boolean' ? req.body.isActive : currentActive;

  if (req.authUser!.id === targetId && !nextActive) {
    res.status(400).json({ error: 'You cannot deactivate your own administrator account.' });
    return;
  }
  if (req.authUser!.id === targetId && nextRole !== 'ADMIN') {
    res.status(400).json({ error: 'You cannot remove your own administrator role.' });
    return;
  }

  // Multi-Admin safeguard: maintain at least 2 active administrators
  if (currentRole === 'ADMIN' && currentActive && (nextRole !== 'ADMIN' || !nextActive)) {
    const activeAdmins = (
      db
        .prepare(`SELECT COUNT(*) AS count FROM users WHERE role = 'ADMIN' AND is_active = 1`)
        .get() as { count: number }
    ).count;

    if (activeAdmins <= 2) {
      res.status(400).json({
        error:
          'At least two (2) active administrator accounts must remain active in the system. Create or activate another administrator first.',
      });
      return;
    }
  }

  const fullName =
    typeof req.body?.fullName === 'string'
      ? req.body.fullName.trim()
      : String(target.full_name || '');
  const email =
    typeof req.body?.email === 'string' ? req.body.email.trim() : String(target.email || '');
  const phone =
    typeof req.body?.phone === 'string' ? req.body.phone.trim() : String(target.phone || '');
  const city =
    typeof req.body?.city === 'string' ? req.body.city.trim() : String(target.city || '');
  const username =
    typeof req.body?.username === 'string' && req.body.username.trim()
      ? req.body.username.trim()
      : String(target.username);

  if (username !== String(target.username)) {
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
      res.status(400).json({ error: 'Invalid username format.' });
      return;
    }
    const conflict = db
      .prepare(`SELECT id FROM users WHERE username = ? COLLATE NOCASE AND id != ?`)
      .get(username, targetId);
    if (conflict) {
      res.status(409).json({ error: 'Username already taken.' });
      return;
    }
  }

  db.prepare(
    `UPDATE users SET username = ?, role = ?, full_name = ?, email = ?, phone = ?, whatsapp = ?, city = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(
    username,
    nextRole,
    fullName,
    email,
    phone,
    phone.replace(/[^+\d]/g, ''),
    city,
    nextActive ? 1 : 0,
    targetId
  );

  if (
    typeof req.body?.newTemporaryPassword === 'string' &&
    req.body.newTemporaryPassword.length > 0
  ) {
    if (req.body.newTemporaryPassword.length < 8) {
      res.status(400).json({ error: 'Reset password must be at least 8 characters.' });
      return;
    }
    db.prepare(
      `UPDATE users SET password_hash = ?, must_change_password = 1, updated_at = datetime('now') WHERE id = ?`
    ).run(hashPassword(req.body.newTemporaryPassword), targetId);
    revokeAllUserSessions(targetId);
  }

  if (!nextActive) {
    revokeAllUserSessions(targetId);
  }

  res.json({ ok: true });
});

apiRouter.delete('/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId)) {
    res.status(400).json({ error: 'Invalid user ID.' });
    return;
  }

  if (req.authUser!.id === targetId) {
    res.status(400).json({ error: 'You cannot delete your own active account.' });
    return;
  }

  const target = db.prepare(`SELECT role, is_active FROM users WHERE id = ?`).get(targetId) as
    | { role: string; is_active: number }
    | undefined;
  if (!target) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  if (target.role === 'ADMIN') {
    const activeAdmins = (
      db
        .prepare(`SELECT COUNT(*) AS count FROM users WHERE role = 'ADMIN' AND is_active = 1`)
        .get() as { count: number }
    ).count;

    if (activeAdmins <= 2 && target.is_active === 1) {
      res.status(400).json({
        error:
          'Cannot delete administrator: at least two (2) active administrator accounts must be maintained.',
      });
      return;
    }
    const totalAdmins = (
      db.prepare(`SELECT COUNT(*) AS count FROM users WHERE role = 'ADMIN'`).get() as { count: number }
    ).count;
    if (totalAdmins <= 2) {
      res.status(400).json({
        error: 'System must maintain at least two (2) administrator accounts.',
      });
      return;
    }
  }

  db.prepare(`DELETE FROM users WHERE id = ?`).run(targetId);
  res.json({ ok: true });
});

// Admin Properties CRUD
apiRouter.get('/admin/properties', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const listingType =
    typeof req.query.listingType === 'string' ? req.query.listingType.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const offset = (page - 1) * limit;

  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (city) {
    clauses.push('p.city = ?');
    params.push(city);
  }
  if (category) {
    clauses.push('p.category = ?');
    params.push(category);
  }
  if (status) {
    clauses.push('p.status = ?');
    params.push(status);
  }
  if (listingType === 'Sale' || listingType === 'Rent') {
    clauses.push('p.listing_type = ?');
    params.push(listingType);
  }
  if (search) {
    clauses.push('(p.title LIKE ? OR p.property_code LIKE ? OR p.district LIKE ? OR p.owner_name LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const total = (
    db.prepare(`SELECT COUNT(*) AS count FROM properties p ${whereSql}`).get(...params) as {
      count: number;
    }
  ).count;

  const rows = db
    .prepare(
      `SELECT p.*, a.name AS agent_name, a.phone AS agent_phone, a.whatsapp AS agent_whatsapp,
              a.email AS agent_email, a.photo_url AS agent_photo
       FROM properties p
       LEFT JOIN agents a ON a.id = p.agent_id
       ${whereSql}
       ORDER BY (CASE WHEN p.status = 'Pending Approval' THEN 0 ELSE 1 END), p.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as Array<Record<string, unknown>>;

  res.json({
    items: rows.map(formatPropertyRow),
    total: Number(total),
    page,
    totalPages: Math.max(1, Math.ceil(Number(total) / limit)),
  });
});

apiRouter.post('/admin/properties', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const b = req.body || {};
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  const description = typeof b.description === 'string' ? b.description.trim() : '';
  const category = typeof b.category === 'string' ? b.category.trim() : '';
  const listingType = b.listingType === 'Rent' ? 'Rent' : 'Sale';
  const price = Number(b.price);
  const city = typeof b.city === 'string' ? b.city.trim() : '';
  const district = typeof b.district === 'string' ? b.district.trim() : '';
  const address = typeof b.address === 'string' ? b.address.trim() : '';
  const areaSqm = Math.max(0, Number(b.areaSqm) || 0);
  const bedrooms = Math.max(0, Number(b.bedrooms) || 0);
  const bathrooms = Math.max(0, Number(b.bathrooms) || 0);
  const ownerName = typeof b.ownerName === 'string' ? b.ownerName.trim() : '';
  const ownerPhone = typeof b.ownerPhone === 'string' ? b.ownerPhone.trim() : '';
  const agentId = b.agentId ? Number(b.agentId) : null;
  const validStatuses = ['Available', 'Rented', 'Sold', 'Pending Approval', 'Rejected'];
  const status = validStatuses.includes(b.status) ? b.status : 'Available';
  const featured = b.featured ? 1 : 0;

  const facilities = Array.isArray(b.facilities)
    ? b.facilities.filter((f: unknown): f is string => typeof f === 'string')
    : [];
  const images = Array.isArray(b.images)
    ? b.images.map(sanitizeImageUrl).filter(Boolean)
    : ['/src/assets/images/hero_somalia_villa_1796729455161.jpg'];

  if (!title || !category || !city || !district || !Number.isFinite(price) || price <= 0) {
    res.status(400).json({ error: 'Title, category, city, district, and positive price are required.' });
    return;
  }

  const code = `GS-${city.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-5)}`;
  const result = db
    .prepare(
      `INSERT INTO properties (
        property_code, title, description, category, listing_type, price, currency,
        city, district, address, area_sqm, bedrooms, bathrooms, facilities_json, images_json,
        owner_name, owner_phone, agent_id, status, featured
      ) VALUES (?, ?, ?, ?, ?, ?, 'USD', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      code,
      title,
      description || `${title} in ${district}, ${city}.`,
      category,
      listingType,
      Math.round(price),
      city,
      district,
      address || `${district}, ${city}`,
      Math.round(areaSqm),
      Math.round(bedrooms),
      Math.round(bathrooms),
      JSON.stringify(facilities),
      JSON.stringify(images.length ? images : ['/src/assets/images/hero_somalia_villa_1796729455161.jpg']),
      ownerName,
      ownerPhone,
      agentId,
      status,
      featured
    );

  res.status(201).json({ id: Number(result.lastInsertRowid), propertyCode: code });
});

apiRouter.patch('/admin/properties/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid property ID.' });
    return;
  }
  const existing = db.prepare(`SELECT * FROM properties WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }

  const b = req.body || {};
  const validStatuses = ['Available', 'Rented', 'Sold', 'Pending Approval', 'Rejected'];
  const status = validStatuses.includes(b.status) ? b.status : String(existing.status);

  const title = typeof b.title === 'string' && b.title.trim() ? b.title.trim() : String(existing.title);
  const description =
    typeof b.description === 'string' ? b.description.trim() : String(existing.description);
  const category =
    typeof b.category === 'string' && b.category.trim()
      ? b.category.trim()
      : String(existing.category);
  const listingType =
    b.listingType === 'Sale' || b.listingType === 'Rent'
      ? b.listingType
      : String(existing.listing_type);
  const price =
    typeof b.price === 'number' && Number.isFinite(b.price) && b.price > 0
      ? Math.round(b.price)
      : Number(existing.price);
  const city = typeof b.city === 'string' && b.city.trim() ? b.city.trim() : String(existing.city);
  const district =
    typeof b.district === 'string' && b.district.trim()
      ? b.district.trim()
      : String(existing.district);
  const address =
    typeof b.address === 'string' ? b.address.trim() : String(existing.address);
  const areaSqm =
    typeof b.areaSqm === 'number' && Number.isFinite(b.areaSqm)
      ? Math.max(0, Math.round(b.areaSqm))
      : Number(existing.area_sqm);
  const bedrooms =
    typeof b.bedrooms === 'number' && Number.isFinite(b.bedrooms)
      ? Math.max(0, Math.round(b.bedrooms))
      : Number(existing.bedrooms);
  const bathrooms =
    typeof b.bathrooms === 'number' && Number.isFinite(b.bathrooms)
      ? Math.max(0, Math.round(b.bathrooms))
      : Number(existing.bathrooms);
  const ownerName =
    typeof b.ownerName === 'string' ? b.ownerName.trim() : String(existing.owner_name || '');
  const ownerPhone =
    typeof b.ownerPhone === 'string' ? b.ownerPhone.trim() : String(existing.owner_phone || '');
  const agentId =
    b.agentId === null
      ? null
      : typeof b.agentId === 'number'
        ? b.agentId
        : existing.agent_id
          ? Number(existing.agent_id)
          : null;
  const featured =
    typeof b.featured === 'boolean' ? (b.featured ? 1 : 0) : Number(existing.featured);
  const facilitiesJson = Array.isArray(b.facilities)
    ? JSON.stringify(b.facilities.filter((f: unknown): f is string => typeof f === 'string'))
    : String(existing.facilities_json);
  const imagesJson = Array.isArray(b.images)
    ? JSON.stringify(b.images.map(sanitizeImageUrl).filter(Boolean))
    : String(existing.images_json);

  db.prepare(
    `UPDATE properties SET
      title = ?, description = ?, category = ?, listing_type = ?, price = ?,
      city = ?, district = ?, address = ?, area_sqm = ?, bedrooms = ?, bathrooms = ?,
      facilities_json = ?, images_json = ?, owner_name = ?, owner_phone = ?,
      agent_id = ?, status = ?, featured = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    title,
    description,
    category,
    listingType,
    price,
    city,
    district,
    address,
    areaSqm,
    bedrooms,
    bathrooms,
    facilitiesJson,
    imagesJson,
    ownerName,
    ownerPhone,
    agentId,
    status,
    featured,
    id
  );

  res.json({ ok: true });
});

apiRouter.delete('/admin/properties/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Invalid property ID.' });
    return;
  }
  db.prepare(`DELETE FROM properties WHERE id = ?`).run(id);
  res.json({ ok: true });
});

// Agents CRUD
apiRouter.get('/admin/agents', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const rows = db.prepare(`SELECT * FROM agents ORDER BY id DESC`).all() as Array<Record<string, unknown>>;
  res.json({
    agents: rows.map((a) => ({
      id: Number(a.id),
      name: String(a.name),
      title: String(a.title),
      city: String(a.city),
      phone: String(a.phone),
      whatsapp: String(a.whatsapp),
      email: String(a.email),
      bio: String(a.bio),
      photoUrl: String(a.photo_url),
      languages: String(a.languages),
      verified: Number(a.verified) === 1,
      isActive: Number(a.is_active) === 1,
    })),
  });
});

apiRouter.post('/admin/agents', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const b = req.body || {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const city = typeof b.city === 'string' ? b.city.trim() : '';
  const phone = typeof b.phone === 'string' ? b.phone.trim() : '';
  const email = typeof b.email === 'string' ? b.email.trim() : '';
  if (!name || !city || !phone) {
    res.status(400).json({ error: 'Agent name, city, and phone are required.' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO agents (name, title, city, phone, whatsapp, email, bio, photo_url, languages, verified, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    )
    .run(
      name,
      typeof b.title === 'string' ? b.title.trim() : 'Property Advisor',
      city,
      phone,
      typeof b.whatsapp === 'string' ? b.whatsapp.trim() : phone.replace(/[^+\d]/g, ''),
      email,
      typeof b.bio === 'string' ? b.bio.trim() : '',
      sanitizeImageUrl(b.photoUrl) || '/src/assets/images/hero_somalia_villa_1796729455161.jpg',
      typeof b.languages === 'string' ? b.languages.trim() : 'Somali, English',
      b.verified === false ? 0 : 1
    );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

apiRouter.patch('/admin/agents/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare(`SELECT * FROM agents WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Agent not found.' });
    return;
  }
  const b = req.body || {};
  db.prepare(
    `UPDATE agents SET name = ?, title = ?, city = ?, phone = ?, whatsapp = ?, email = ?, bio = ?, photo_url = ?, languages = ?, verified = ?, is_active = ? WHERE id = ?`
  ).run(
    typeof b.name === 'string' ? b.name.trim() : String(existing.name),
    typeof b.title === 'string' ? b.title.trim() : String(existing.title),
    typeof b.city === 'string' ? b.city.trim() : String(existing.city),
    typeof b.phone === 'string' ? b.phone.trim() : String(existing.phone),
    typeof b.whatsapp === 'string' ? b.whatsapp.trim() : String(existing.whatsapp),
    typeof b.email === 'string' ? b.email.trim() : String(existing.email),
    typeof b.bio === 'string' ? b.bio.trim() : String(existing.bio),
    typeof b.photoUrl === 'string' ? sanitizeImageUrl(b.photoUrl) : String(existing.photo_url),
    typeof b.languages === 'string' ? b.languages.trim() : String(existing.languages),
    typeof b.verified === 'boolean' ? (b.verified ? 1 : 0) : Number(existing.verified),
    typeof b.isActive === 'boolean' ? (b.isActive ? 1 : 0) : Number(existing.is_active),
    id
  );
  res.json({ ok: true });
});

apiRouter.delete('/admin/agents/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  db.prepare(`DELETE FROM agents WHERE id = ?`).run(Number(req.params.id));
  res.json({ ok: true });
});

// Customers CRUD
apiRouter.get('/admin/customers', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const rows = db.prepare(`SELECT * FROM customers ORDER BY id DESC`).all() as Array<
    Record<string, unknown>
  >;
  res.json({
    customers: rows.map((c) => ({
      id: Number(c.id),
      name: String(c.name),
      phone: String(c.phone),
      whatsapp: String(c.whatsapp),
      email: String(c.email),
      city: String(c.city),
      interestType: String(c.interest_type),
      budgetUsd: Number(c.budget_usd),
      notes: String(c.notes),
      status: String(c.status),
      createdAt: String(c.created_at),
    })),
  });
});

apiRouter.post('/admin/customers', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const b = req.body || {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const phone = typeof b.phone === 'string' ? b.phone.trim() : '';
  const city = typeof b.city === 'string' ? b.city.trim() : 'Mogadishu';
  if (!name || !phone) {
    res.status(400).json({ error: 'Customer name and phone are required.' });
    return;
  }
  const interestType = ['Buy', 'Rent', 'Sell', 'Invest'].includes(b.interestType)
    ? b.interestType
    : 'Buy';
  const status = ['Active', 'Closed', 'Lead'].includes(b.status) ? b.status : 'Lead';
  const result = db
    .prepare(
      `INSERT INTO customers (name, phone, whatsapp, email, city, interest_type, budget_usd, notes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name,
      phone,
      typeof b.whatsapp === 'string' ? b.whatsapp.trim() : phone.replace(/[^+\d]/g, ''),
      typeof b.email === 'string' ? b.email.trim() : '',
      city,
      interestType,
      Math.max(0, Number(b.budgetUsd) || 0),
      typeof b.notes === 'string' ? b.notes.trim() : '',
      status
    );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

apiRouter.patch('/admin/customers/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare(`SELECT * FROM customers WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Customer not found.' });
    return;
  }
  const b = req.body || {};
  db.prepare(
    `UPDATE customers SET name = ?, phone = ?, whatsapp = ?, email = ?, city = ?, interest_type = ?, budget_usd = ?, notes = ?, status = ? WHERE id = ?`
  ).run(
    typeof b.name === 'string' ? b.name.trim() : String(existing.name),
    typeof b.phone === 'string' ? b.phone.trim() : String(existing.phone),
    typeof b.whatsapp === 'string' ? b.whatsapp.trim() : String(existing.whatsapp),
    typeof b.email === 'string' ? b.email.trim() : String(existing.email),
    typeof b.city === 'string' ? b.city.trim() : String(existing.city),
    ['Buy', 'Rent', 'Sell', 'Invest'].includes(b.interestType)
      ? b.interestType
      : String(existing.interest_type),
    typeof b.budgetUsd === 'number' ? Math.max(0, Math.round(b.budgetUsd)) : Number(existing.budget_usd),
    typeof b.notes === 'string' ? b.notes.trim() : String(existing.notes),
    ['Active', 'Closed', 'Lead'].includes(b.status) ? b.status : String(existing.status),
    id
  );
  res.json({ ok: true });
});

apiRouter.delete('/admin/customers/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  db.prepare(`DELETE FROM customers WHERE id = ?`).run(Number(req.params.id));
  res.json({ ok: true });
});

// Categories & Locations CRUD
apiRouter.get('/admin/categories', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const rows = db.prepare(`SELECT * FROM categories ORDER BY sort_order ASC, id ASC`).all() as Array<
    Record<string, unknown>
  >;
  res.json({
    categories: rows.map((c) => ({
      id: Number(c.id),
      name: String(c.name),
      somaliName: String(c.somali_name),
      description: String(c.description),
      isActive: Number(c.is_active) === 1,
      sortOrder: Number(c.sort_order),
    })),
  });
});

apiRouter.post('/admin/categories', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO categories (name, somali_name, description, is_active, sort_order) VALUES (?, ?, ?, 1, 99)`
    )
    .run(
      name,
      typeof req.body?.somaliName === 'string' ? req.body.somaliName.trim() : '',
      typeof req.body?.description === 'string' ? req.body.description.trim() : ''
    );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

apiRouter.patch('/admin/categories/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare(`SELECT * FROM categories WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  const b = req.body || {};
  db.prepare(
    `UPDATE categories SET name = ?, somali_name = ?, description = ?, is_active = ? WHERE id = ?`
  ).run(
    typeof b.name === 'string' && b.name.trim() ? b.name.trim() : String(existing.name),
    typeof b.somaliName === 'string' ? b.somaliName.trim() : String(existing.somali_name),
    typeof b.description === 'string' ? b.description.trim() : String(existing.description),
    typeof b.isActive === 'boolean' ? (b.isActive ? 1 : 0) : Number(existing.is_active),
    id
  );
  res.json({ ok: true });
});

apiRouter.delete('/admin/categories/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  db.prepare(`DELETE FROM categories WHERE id = ?`).run(Number(req.params.id));
  res.json({ ok: true });
});

apiRouter.get('/admin/locations', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const rows = db.prepare(`SELECT * FROM locations ORDER BY sort_order ASC, id ASC`).all() as Array<
    Record<string, unknown>
  >;
  res.json({
    locations: rows.map((l) => ({
      id: Number(l.id),
      city: String(l.city),
      somaliName: String(l.somali_name),
      region: String(l.region),
      districts: safeJsonParse<string[]>(l.districts_json, []),
      isActive: Number(l.is_active) === 1,
    })),
  });
});

apiRouter.post('/admin/locations', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
  if (!city) {
    res.status(400).json({ error: 'City name is required.' });
    return;
  }
  const districts = Array.isArray(req.body?.districts)
    ? req.body.districts.filter((d: unknown): d is string => typeof d === 'string')
    : [];
  const result = db
    .prepare(
      `INSERT INTO locations (city, somali_name, region, districts_json, is_active, sort_order) VALUES (?, ?, ?, ?, 1, 99)`
    )
    .run(
      city,
      typeof req.body?.somaliName === 'string' ? req.body.somaliName.trim() : city,
      typeof req.body?.region === 'string' ? req.body.region.trim() : '',
      JSON.stringify(districts)
    );
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

apiRouter.patch('/admin/locations/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const existing = db.prepare(`SELECT * FROM locations WHERE id = ?`).get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Location not found.' });
    return;
  }
  const b = req.body || {};
  db.prepare(
    `UPDATE locations SET city = ?, somali_name = ?, region = ?, districts_json = ?, is_active = ? WHERE id = ?`
  ).run(
    typeof b.city === 'string' && b.city.trim() ? b.city.trim() : String(existing.city),
    typeof b.somaliName === 'string' ? b.somaliName.trim() : String(existing.somali_name),
    typeof b.region === 'string' ? b.region.trim() : String(existing.region),
    Array.isArray(b.districts)
      ? JSON.stringify(b.districts.filter((d: unknown): d is string => typeof d === 'string'))
      : String(existing.districts_json),
    typeof b.isActive === 'boolean' ? (b.isActive ? 1 : 0) : Number(existing.is_active),
    id
  );
  res.json({ ok: true });
});

apiRouter.delete('/admin/locations/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  db.prepare(`DELETE FROM locations WHERE id = ?`).run(Number(req.params.id));
  res.json({ ok: true });
});

// Inquiries Management
apiRouter.get('/admin/inquiries', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(
      `SELECT i.*, p.title AS property_title, p.city AS property_city, p.property_code
       FROM inquiries i
       LEFT JOIN properties p ON p.id = i.property_id
       ORDER BY i.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    inquiries: rows.map((r) => ({
      id: Number(r.id),
      propertyId: r.property_id ? Number(r.property_id) : null,
      propertyTitle: r.property_title ? String(r.property_title) : 'General Inquiry',
      propertyCity: r.property_city ? String(r.property_city) : '',
      propertyCode: r.property_code ? String(r.property_code) : '',
      senderName: String(r.sender_name),
      senderPhone: String(r.sender_phone),
      senderEmail: String(r.sender_email),
      message: String(r.message),
      status: String(r.status),
      createdAt: String(r.created_at),
    })),
  });
});

apiRouter.patch('/admin/inquiries/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = ['New', 'Contacted', 'Closed'].includes(req.body?.status)
    ? req.body.status
    : null;
  if (!status) {
    res.status(400).json({ error: 'Invalid inquiry status.' });
    return;
  }
  db.prepare(`UPDATE inquiries SET status = ? WHERE id = ?`).run(status, id);
  res.json({ ok: true });
});

apiRouter.delete('/admin/inquiries/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  db.prepare(`DELETE FROM inquiries WHERE id = ?`).run(Number(req.params.id));
  res.json({ ok: true });
});

// System Settings (Branding, Homepage, General)
apiRouter.put('/admin/settings/:key', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const key = req.params.key;
  if (key !== 'branding' && key !== 'homepage' && key !== 'general') {
    res.status(400).json({ error: 'Invalid settings key.' });
    return;
  }

  const payload = req.body;
  if (!payload || typeof payload !== 'object') {
    res.status(400).json({ error: 'Invalid settings payload.' });
    return;
  }

  if (key === 'branding') {
    const clean = {
      systemName: String(payload.systemName || 'GURYASAMO').trim().slice(0, 60),
      tagline: String(payload.tagline || 'Find Your Dream Property.').trim().slice(0, 120),
      logoUrl: sanitizeImageUrl(payload.logoUrl),
      faviconUrl: sanitizeImageUrl(payload.faviconUrl),
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(String(payload.primaryColor))
        ? String(payload.primaryColor)
        : '#102A43',
      secondaryColor: /^#[0-9a-fA-F]{6}$/.test(String(payload.secondaryColor))
        ? String(payload.secondaryColor)
        : '#D4AF37',
      backgroundColor: /^#[0-9a-fA-F]{6}$/.test(String(payload.backgroundColor))
        ? String(payload.backgroundColor)
        : '#FFFFFF',
      footerText: String(payload.footerText || '').trim().slice(0, 240),
    };
    db.prepare(
      `INSERT INTO system_settings (key, value_json, updated_at) VALUES ('branding', ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
    ).run(JSON.stringify(clean));
    res.json({ branding: clean });
    return;
  }

  if (key === 'homepage') {
    const heroImages = Array.isArray(payload.heroImages)
      ? payload.heroImages
          .map((item: Record<string, unknown>, idx: number) => ({
            id: String(item.id || `hero-${idx}`),
            url: sanitizeImageUrl(item.url),
            caption: String(item.caption || '').trim().slice(0, 140),
            order: idx,
          }))
          .filter((item: { url: string }) => Boolean(item.url))
      : [];

    const clean = {
      headline: String(payload.headline || '').trim().slice(0, 160),
      subtitle: String(payload.subtitle || '').trim().slice(0, 360),
      buttonText: String(payload.buttonText || 'Explore Properties').trim().slice(0, 50),
      buttonDestination: String(payload.buttonDestination || '/properties').startsWith('/')
        ? String(payload.buttonDestination)
        : '/properties',
      heroImages,
    };

    db.prepare(
      `INSERT INTO system_settings (key, value_json, updated_at) VALUES ('homepage', ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
    ).run(JSON.stringify(clean));
    res.json({ homepage: clean });
    return;
  }

  const cleanGeneral = {
    currency: String(payload.currency || 'USD').slice(0, 10),
    defaultLanguage: payload.defaultLanguage === 'en' ? 'en' : 'so',
    contactPhone: String(payload.contactPhone || '').trim().slice(0, 40),
    whatsappNumber: String(payload.whatsappNumber || '').trim().slice(0, 40),
    email: String(payload.email || '').trim().slice(0, 120),
    officeAddress: String(payload.officeAddress || '').trim().slice(0, 200),
    facebookUrl: sanitizeImageUrl(payload.facebookUrl),
    instagramUrl: sanitizeImageUrl(payload.instagramUrl),
    xUrl: sanitizeImageUrl(payload.xUrl),
  };

  db.prepare(
    `INSERT INTO system_settings (key, value_json, updated_at) VALUES ('general', ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`
  ).run(JSON.stringify(cleanGeneral));
  res.json({ general: cleanGeneral });
});

// Secure Cloud Storage Image Upload (Admin & Authenticated Agents/Users for property submissions)
const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/x-icon': '.ico',
  'image/vnd.microsoft.icon': '.ico',
};

apiRouter.post(
  '/upload',
  requireAuth,
  requirePasswordReady,
  (req: AuthenticatedRequest, res: Response) => {
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.toLowerCase() : '';
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';

    const ext = ALLOWED_IMAGE_MIMES[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Only PNG, JPEG, WEBP, or ICO images are supported.' });
      return;
    }

    const stripped = dataBase64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(stripped, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be non-empty and under 5 MB.' });
      return;
    }

    const safeName = `${crypto.randomUUID()}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, safeName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${safeName}` });
  }
);

// Admin Sessions Overview
apiRouter.get('/admin/sessions', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare(
      `SELECT s.id, s.user_id, s.user_agent, s.expires_at, s.created_at, s.token_hash,
              u.username, u.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       ORDER BY s.created_at DESC
       LIMIT 100`
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    sessions: rows.map((r) => ({
      id: Number(r.id),
      userId: Number(r.user_id),
      username: String(r.username),
      role: String(r.role),
      userAgent: String(r.user_agent),
      expiresAt: String(r.expires_at),
      createdAt: String(r.created_at),
      isCurrent: String(r.token_hash) === req.sessionTokenHash,
    })),
  });
});

apiRouter.delete('/admin/sessions/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  db.prepare(`DELETE FROM sessions WHERE id = ?`).run(id);
  res.json({ ok: true });
});
