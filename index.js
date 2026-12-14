'use strict';
/**
 * AI Support Desk  (Graftcode PS11 - AI Agents & MCP)
 *
 * This is a PLAIN class. There is no MCP server code, no tool schemas and no
 * wrappers. Graftcode Gateway (gg) inspects the public static methods below and
 * publishes every one of them as an MCP tool that an AI agent can call.
 *
 * Rule of thumb for Graftcode MCP tools: arguments and return values are simple
 * value types (string / number / boolean). Structured results are therefore
 * returned as JSON strings, which LLMs read perfectly.
 */
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data', 'tickets.json');
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

// ---------- tiny persistence layer (JSON file) ----------
function load() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (_) {
    return { nextId: 1, tickets: [] };
  }
}
function save(db) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}
const now = () => new Date().toISOString();
const ok = (obj) => JSON.stringify({ ok: true, ...obj });
const fail = (msg) => JSON.stringify({ ok: false, error: msg });

function find(db, id) {
  return db.tickets.find((t) => t.id === Number(id));
}

class SupportDesk {
  /** Create a new support ticket. priority: low | medium | high | urgent. Returns the new ticket as JSON. */
  static CreateTicket(title, description, customerEmail, priority) {
    if (!title || !String(title).trim()) return fail('title is required');
    const p = String(priority || 'medium').toLowerCase();
    if (!PRIORITIES.includes(p)) return fail(`priority must be one of: ${PRIORITIES.join(', ')}`);
    const db = load();
    const ticket = {
      id: db.nextId++,
      title: String(title).trim(),
      description: String(description || ''),
      customerEmail: String(customerEmail || ''),
      priority: p,
      status: 'open',
      assignee: null,
      comments: [],
      createdAt: now(),
      updatedAt: now(),
    };
    db.tickets.push(ticket);
    save(db);
    return ok({ ticket });
  }

  /** Get one ticket by its numeric id, including comments. */
  static GetTicket(ticketId) {
    const t = find(load(), ticketId);
    return t ? ok({ ticket: t }) : fail(`ticket ${ticketId} not found`);
  }

  /** List tickets. status: open | in_progress | resolved | closed | all. Newest first. */
  static ListTickets(status) {
    const s = String(status || 'all').toLowerCase();
    if (s !== 'all' && !STATUSES.includes(s)) return fail(`status must be one of: all, ${STATUSES.join(', ')}`);
    const list = load()
      .tickets.filter((t) => s === 'all' || t.status === s)
      .map(({ id, title, priority, status, assignee, customerEmail }) => ({ id, title, priority, status, assignee, customerEmail }))
      .reverse();
    return ok({ count: list.length, tickets: list });
  }

  /** Full-text search over ticket titles, descriptions and comments. */
  static SearchTickets(keyword) {
    const k = String(keyword || '').toLowerCase().trim();
    if (!k) return fail('keyword is required');
    const hits = load()
      .tickets.filter((t) =>
        [t.title, t.description, t.customerEmail, ...t.comments.map((c) => c.text)].join(' ').toLowerCase().includes(k)
      )
      .map(({ id, title, priority, status }) => ({ id, title, priority, status }));
    return ok({ count: hits.length, tickets: hits });
  }

  /** Change ticket status. status: open | in_progress | resolved | closed. */
  static UpdateStatus(ticketId, status) {
    const s = String(status || '').toLowerCase();
    if (!STATUSES.includes(s)) return fail(`status must be one of: ${STATUSES.join(', ')}`);
    const db = load();
    const t = find(db, ticketId);
    if (!t) return fail(`ticket ${ticketId} not found`);
    t.status = s;
    t.updatedAt = now();
    save(db);
    return ok({ ticket: t });
  }

  /** Change ticket priority. priority: low | medium | high | urgent. */
  static SetPriority(ticketId, priority) {
    const p = String(priority || '').toLowerCase();
    if (!PRIORITIES.includes(p)) return fail(`priority must be one of: ${PRIORITIES.join(', ')}`);
    const db = load();
    const t = find(db, ticketId);
    if (!t) return fail(`ticket ${ticketId} not found`);
    t.priority = p;
    t.updatedAt = now();
    save(db);
    return ok({ ticket: t });
  }

  /** Assign a ticket to a support agent by name. Moves an open ticket to in_progress. */
  static AssignTicket(ticketId, agentName) {
    if (!agentName || !String(agentName).trim()) return fail('agentName is required');
    const db = load();
    const t = find(db, ticketId);
    if (!t) return fail(`ticket ${ticketId} not found`);
    t.assignee = String(agentName).trim();
    if (t.status === 'open') t.status = 'in_progress';
    t.updatedAt = now();
    save(db);
    return ok({ ticket: t });
  }

  /** Add a comment / internal note to a ticket. */
  static AddComment(ticketId, author, text) {
    if (!text || !String(text).trim()) return fail('text is required');
    const db = load();
    const t = find(db, ticketId);
    if (!t) return fail(`ticket ${ticketId} not found`);
    t.comments.push({ author: String(author || 'agent'), text: String(text).trim(), at: now() });
    t.updatedAt = now();
    save(db);
    return ok({ ticket: t });
  }

  /** Dashboard numbers: totals by status and priority, plus unassigned urgent/high tickets needing attention. */
  static GetStats() {
    const { tickets } = load();
    const by = (key, values) => Object.fromEntries(values.map((v) => [v, tickets.filter((t) => t[key] === v).length]));
    const needsAttention = tickets
      .filter((t) => !t.assignee && ['urgent', 'high'].includes(t.priority) && ['open', 'in_progress'].includes(t.status))
      .map(({ id, title, priority }) => ({ id, title, priority }));
    return ok({ total: tickets.length, byStatus: by('status', STATUSES), byPriority: by('priority', PRIORITIES), needsAttention });
  }

  /** Delete every ticket and load 6 realistic demo tickets (handy before a live demo). */
  static SeedDemoData() {
    save({ nextId: 1, tickets: [] });
    const demo = [
      ['Cannot log in after password reset', 'Reset email arrives but the link says expired.', 'riya@acme.com', 'high'],
      ['Invoice #4821 charged twice', 'Customer was billed twice for the March plan.', 'sam@globex.io', 'urgent'],
      ['Dark mode request', 'Would love a dark theme for the dashboard.', 'lee@initech.com', 'low'],
      ['CSV export is empty', 'Exporting the orders report gives a 0 KB file.', 'anna@umbrella.co', 'medium'],
      ['Server timeout on checkout', 'Checkout hangs for 30s+ during peak hours.', 'tom@hooli.com', 'urgent'],
      ['How to add team members?', 'Cannot find where to invite colleagues.', 'zoe@wayne.org', 'low'],
    ];
    demo.forEach((d) => SupportDesk.CreateTicket(...d));
    return ok({ seeded: demo.length });
  }
}

module.exports = { SupportDesk };
