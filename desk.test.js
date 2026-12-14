'use strict';
const assert = require('assert');
const { SupportDesk: D } = require('../index.js');
const j = (s) => JSON.parse(s);

D.SeedDemoData();
assert.strictEqual(j(D.ListTickets('all')).count, 6, 'seed creates 6');

const c = j(D.CreateTicket('Test ticket', 'desc', 'a@b.com', 'high'));
assert.ok(c.ok && c.ticket.id === 7 && c.ticket.status === 'open');

assert.ok(!j(D.CreateTicket('', '', '', 'low')).ok, 'empty title rejected');
assert.ok(!j(D.CreateTicket('x', '', '', 'bogus')).ok, 'bad priority rejected');

assert.strictEqual(j(D.AssignTicket(7, 'Priya')).ticket.status, 'in_progress');
assert.ok(j(D.AddComment(7, 'Priya', 'Looking into it')).ticket.comments.length === 1);
assert.strictEqual(j(D.UpdateStatus(7, 'resolved')).ticket.status, 'resolved');
assert.strictEqual(j(D.SetPriority(7, 'low')).ticket.priority, 'low');
assert.ok(j(D.SearchTickets('invoice')).count >= 1);
assert.ok(!j(D.GetTicket(999)).ok);

const s = j(D.GetStats());
assert.strictEqual(s.total, 7);
assert.ok(s.needsAttention.length >= 2, 'urgent unassigned flagged');

D.SeedDemoData(); // leave clean demo state
console.log('All tests passed');
