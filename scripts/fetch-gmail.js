#!/usr/bin/env node
/**
 * fetch-gmail.js
 *
 * Pulls job-application emails from Akanksha's Gmail and regenerates
 * ../data.js. Designed to run inside a GitHub Action on a daily cron.
 *
 * Required env vars (set as GitHub repo secrets):
 *   GMAIL_CLIENT_ID
 *   GMAIL_CLIENT_SECRET
 *   GMAIL_REFRESH_TOKEN
 *
 * One-time OAuth bootstrap is documented in ../README.md.
 */

import { google } from 'googleapis';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '..', 'data.js');

const { GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN } = process.env;
if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET || !GMAIL_REFRESH_TOKEN) {
  console.error('Missing GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET / GMAIL_REFRESH_TOKEN');
  process.exit(1);
}

const auth = new google.auth.OAuth2(GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET);
auth.setCredentials({ refresh_token: GMAIL_REFRESH_TOKEN });
const gmail = google.gmail({ version: 'v1', auth });

// ---------- helpers ----------
const headerVal = (headers, name) => headers.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || '';

function decodeBody(payload) {
  if (!payload) return '';
  if (payload.body?.data) {
    return Buffer.from(payload.body.data, 'base64url').toString('utf8');
  }
  if (payload.parts) {
    return payload.parts.map(decodeBody).join('\n');
  }
  return '';
}

// Source classifier — derives ATS / platform from sender + body
function classifySource(sender, body) {
  const s = (sender || '').toLowerCase();
  const b = (body || '').toLowerCase();
  if (s.includes('greenhouse-mail.io')) return 'Greenhouse';
  if (s.includes('myworkday.com'))       return 'Workday';
  if (s.includes('ashbyhq.com'))         return 'AshbyHQ';
  if (s.includes('smartrecruiters.com')) return 'SmartRecruiters';
  if (s.includes('recruitee.com'))       return 'Recruitee';
  if (s.includes('successfactors'))      return 'SuccessFactors';
  if (s.includes('linkedin.com'))        return 'LinkedIn';
  if (s.includes('phenom'))              return 'Phenom';
  if (b.includes('greenhouse'))          return 'Greenhouse';
  if (b.includes('workday'))             return 'Workday';
  if (b.includes('linkedin easy apply')) return 'LinkedIn Easy Apply';
  return 'Direct';
}

// Category classifier — derives Product / Strategy & Ops / Program / Operations / Consulting
function classifyCategory(role) {
  const r = (role || '').toLowerCase();
  if (/\b(consultant|consulting)\b/.test(r))                                    return 'Consulting';
  if (/\b(program|tpm|technical program)\b/.test(r) && !/product/.test(r))      return 'Program';
  if (/\bproduct (operations|ops)\b/.test(r))                                   return 'Operations';
  if (/\bproduct\b/.test(r))                                                    return 'Product';
  if (/\bstrategy\b.*\b(ops|operations)\b|\b(s&o|strat-?ops)\b/.test(r))        return 'Strategy & Ops';
  if (/\b(strategy|strategic)\b/.test(r))                                       return 'Strategy & Ops';
  if (/\b(operations|inventory|warehouse|supply chain|procurement)\b/.test(r))  return 'Operations';
  return 'Operations';
}

const URL_RE = /https?:\/\/[^\s)>\]"']+/g;
function pickJobUrl(body) {
  if (!body) return null;
  const urls = body.match(URL_RE) || [];
  const isJob = u => /jobs\.|careers\.|greenhouse\.io|myworkdayjobs|ashbyhq|smartrecruiters|recruitee|workatastartup|linkedin\.com\/(comm\/)?jobs/.test(u);
  const job = urls.find(isJob);
  return job ? job.replace(/[)>\].,;]+$/, '') : null;
}

// "Self-note: Applied - SpaceX Product Operations Specialist (...)" -> { company, role }
function parseSelfNoteSubject(subject) {
  if (!subject) return null;
  const cleaned = subject
    .replace(/^Re:\s*/i, '')
    .replace(/^Fwd:\s*/i, '')
    .replace(/^Self[- ]?note\s*:?\s*/i, '')
    .replace(/^Submitted\s*:?\s*/i, '')
    .replace(/^Job applied\s*:?\s*/i, '')
    .trim();

  // "Applied - {Company} {Role}"  or  "{Company} — {Role}"  or  "{Company} - {Role}"
  let m = cleaned.match(/^Applied\s*[-—]\s*(.+)$/i);
  if (m) {
    const rest = m[1].trim();
    // Try to split by first known company-role separator
    const parts = rest.split(/\s[-—]\s/);
    if (parts.length >= 2) return { company: parts[0].trim(), role: parts.slice(1).join(' — ').trim() };
    // Fall back: take first 1-2 words as company
    const words = rest.split(/\s+/);
    return { company: words.slice(0, 2).join(' '), role: words.slice(2).join(' ') };
  }
  m = cleaned.match(/^(.+?)\s*[-—]\s*(.+)$/);
  if (m) return { company: m[1].trim(), role: m[2].trim() };

  return { company: cleaned, role: '' };
}

// ---------- fetcher ----------
async function listMessages(query, max = 200) {
  const ids = [];
  let pageToken;
  do {
    const res = await gmail.users.messages.list({
      userId: 'me', q: query, maxResults: 100, pageToken,
    });
    (res.data.messages || []).forEach(m => ids.push(m.id));
    pageToken = res.data.nextPageToken;
    if (ids.length >= max) break;
  } while (pageToken);
  return ids.slice(0, max);
}

async function getMessage(id) {
  const res = await gmail.users.messages.get({ userId: 'me', id, format: 'full' });
  return res.data;
}

async function main() {
  console.log('Fetching application self-notes…');
  const selfNoteIds = await listMessages(
    'from:me (subject:"Self-note" OR subject:"Self note" OR subject:"Job applied" OR subject:"Submitted") newer_than:90d'
  );
  console.log(`  ${selfNoteIds.length} self-notes found`);

  console.log('Fetching ATS confirmations…');
  const atsIds = await listMessages(
    '(from:greenhouse-mail.io OR from:myworkday.com OR from:ashbyhq.com OR from:smartrecruiters.com OR from:recruitee.com OR from:linkedin.com OR from:successfactors.eu OR from:tesla.com OR from:phenom) (subject:("Thank you" OR "applying" OR "application" OR "received")) newer_than:90d'
  );
  console.log(`  ${atsIds.length} ATS confirmations found`);

  console.log('Fetching rejections…');
  const rejectIds = await listMessages(
    '(subject:("not moving forward" OR "regret" OR "unfortunately" OR "no longer" OR "thank you for your")) newer_than:90d'
  );
  console.log(`  ${rejectIds.length} potential rejection candidates`);

  // Build map keyed by company|role|date
  const byKey = new Map();
  function upsert(rec) {
    const key = `${rec.company.toLowerCase()}|${(rec.role || '').toLowerCase()}|${rec.date}`;
    const existing = byKey.get(key) || {};
    byKey.set(key, { ...existing, ...rec, ...Object.fromEntries(Object.entries(existing).filter(([,v]) => v != null && v !== '')) });
  }

  for (const id of selfNoteIds) {
    const msg = await getMessage(id);
    const headers = msg.payload.headers;
    const subject = headerVal(headers, 'Subject');
    const dateStr = new Date(+msg.internalDate).toISOString().slice(0, 10);
    const body = decodeBody(msg.payload);

    const parsed = parseSelfNoteSubject(subject);
    if (!parsed || !parsed.company) continue;

    upsert({
      company: parsed.company,
      role: parsed.role || 'Listed Role',
      date: dateStr,
      source: classifySource('', body),
      status: 'applied',
      category: classifyCategory(parsed.role),
      job_url: pickJobUrl(body),
      location: null, salary: null, resume: null, notes: null,
    });
  }

  for (const id of atsIds) {
    const msg = await getMessage(id);
    const headers = msg.payload.headers;
    const subject = headerVal(headers, 'Subject') || '';
    const sender = headerVal(headers, 'From') || '';
    const dateStr = new Date(+msg.internalDate).toISOString().slice(0, 10);
    const body = decodeBody(msg.payload);

    // Extract company from "Thank you for applying to {Company}" or sender domain
    let company = null, role = null;
    const m = subject.match(/applying to\s+([^!]+?)(?:[-—]|$)/i);
    if (m) company = m[1].trim();
    if (!company) {
      const domain = (sender.match(/@([^>\s]+)/) || [])[1] || '';
      company = domain.split('.')[0].replace(/[-_]/g, ' ');
    }
    if (!company) continue;

    // Try to pull role from body — first non-empty line after the greeting often has it
    const lines = body.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const roleLine = lines.find(l => /\b(manager|specialist|analyst|engineer|associate|consultant|product|program|strategy|operations|coordinator|lead)\b/i.test(l) && l.length < 100);
    role = roleLine || 'Listed Role';

    upsert({
      company, role, date: dateStr,
      source: classifySource(sender, body),
      status: 'applied',
      category: classifyCategory(role),
      job_url: pickJobUrl(body),
      location: null, salary: null, resume: null, notes: null,
    });
  }

  for (const id of rejectIds) {
    const msg = await getMessage(id);
    const headers = msg.payload.headers;
    const subject = headerVal(headers, 'Subject') || '';
    const sender = headerVal(headers, 'From') || '';
    const dateStr = new Date(+msg.internalDate).toISOString().slice(0, 10);
    const body = decodeBody(msg.payload);

    const m = subject.match(/^(?:[^:]+:\s+)?([^:—-]+?)\s*[:—-]/);
    let company = m ? m[1].trim() : (sender.match(/@([^>\s]+)/) || [])[1]?.split('.')[0];
    if (!company) continue;
    if (!/regret|unfortunately|not moving forward|moved forward with other|no longer/i.test(body) &&
        !/regret|unfortunately|not moving forward/i.test(subject)) continue;

    // Find existing entry for company; mark it rejected
    for (const [key, rec] of byKey.entries()) {
      if (rec.company.toLowerCase().includes(company.toLowerCase()) || company.toLowerCase().includes(rec.company.toLowerCase())) {
        rec.status = 'rejected';
        rec.notes = (rec.notes ? rec.notes + ' · ' : '') + `Rejected ${dateStr}`;
        byKey.set(key, rec);
        break;
      }
    }
  }

  const apps = [...byKey.values()].sort((a, b) => b.date.localeCompare(a.date) || a.company.localeCompare(b.company));

  // Filter out junk
  const cleaned = apps.filter(a =>
    a.company && a.company.length > 1 &&
    !/security code|please confirm|password reset|verify your email/i.test(a.role + ' ' + a.company)
  );

  const out = `// Auto-generated by scripts/fetch-gmail.js. DO NOT EDIT BY HAND.
// Last refresh: ${new Date().toISOString()}
const APPLICATIONS = ${JSON.stringify(cleaned, null, 2)};
`;

  fs.writeFileSync(OUT_PATH, out);
  console.log(`Wrote ${cleaned.length} applications to ${OUT_PATH}`);
}

main().catch(err => { console.error(err); process.exit(1); });
