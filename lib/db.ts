import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as seed from "./seed-data";
import * as cn from "./courses/communaute-numerique";
import * as uiux from "./courses/design-ui-ux";
import * as research from "./courses/outils-methodologiques-recherche";

// En production, placez la base hors du dossier déployé (DICAMPUS_DB_PATH) : un redéploiement ne doit pas l'effacer.
const DB_PATH = process.env.DICAMPUS_DB_PATH || path.join(process.cwd(), "data", "dicampus.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS domains (
  id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  description TEXT NOT NULL, icon TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS partners (
  id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, short TEXT NOT NULL, name TEXT NOT NULL,
  kind TEXT NOT NULL, description TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS instructors (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, title TEXT NOT NULL,
  partner_id INTEGER NOT NULL REFERENCES partners(id)
);
CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL,
  subtitle TEXT NOT NULL, description TEXT NOT NULL,
  domain_id INTEGER NOT NULL REFERENCES domains(id),
  partner_id INTEGER NOT NULL REFERENCES partners(id),
  instructor_id INTEGER NOT NULL REFERENCES instructors(id),
  level TEXT NOT NULL, hours INTEGER NOT NULL, hue INTEGER NOT NULL,
  outcomes TEXT NOT NULL, skills TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS modules (
  id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL REFERENCES courses(id),
  position INTEGER NOT NULL, title TEXT NOT NULL, summary TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY, module_id INTEGER NOT NULL REFERENCES modules(id),
  position INTEGER NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL,
  minutes INTEGER NOT NULL, content TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS specializations (
  id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL,
  description TEXT NOT NULL,
  partner_id INTEGER NOT NULL REFERENCES partners(id),
  domain_id INTEGER NOT NULL REFERENCES domains(id)
);
CREATE TABLE IF NOT EXISTS specialization_courses (
  specialization_id INTEGER NOT NULL REFERENCES specializations(id),
  course_id INTEGER NOT NULL REFERENCES courses(id),
  position INTEGER NOT NULL,
  PRIMARY KEY (specialization_id, course_id)
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL, weekly_goal INTEGER NOT NULL DEFAULT 3,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS enrollments (
  user_id INTEGER NOT NULL REFERENCES users(id),
  course_id INTEGER NOT NULL REFERENCES courses(id),
  enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT, certificate_code TEXT UNIQUE,
  PRIMARY KEY (user_id, course_id)
);
CREATE TABLE IF NOT EXISTS progress (
  user_id INTEGER NOT NULL REFERENCES users(id),
  item_id INTEGER NOT NULL REFERENCES items(id),
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, item_id)
);
CREATE TABLE IF NOT EXISTS saved (
  user_id INTEGER NOT NULL REFERENCES users(id),
  course_id INTEGER NOT NULL REFERENCES courses(id),
  saved_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, course_id)
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  course_id INTEGER NOT NULL REFERENCES courses(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, course_id)
);
CREATE TABLE IF NOT EXISTS teacher_requests (
  id INTEGER PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id),
  partner_id INTEGER NOT NULL REFERENCES partners(id),
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'refused')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT
);
CREATE TABLE IF NOT EXISTS exams (
  id INTEGER PRIMARY KEY,
  course_id INTEGER UNIQUE NOT NULL REFERENCES courses(id),
  title TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  penalty_minutes INTEGER NOT NULL,
  max_switches INTEGER NOT NULL,
  questions TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS exam_attempts (
  id INTEGER PRIMARY KEY,
  exam_id INTEGER NOT NULL REFERENCES exams(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  started_at TEXT NOT NULL,
  deadline_at TEXT NOT NULL,
  finished_at TEXT,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'expired', 'terminated')),
  switches INTEGER NOT NULL DEFAULT 0,
  layout TEXT NOT NULL,
  answers TEXT NOT NULL DEFAULT '{}',
  correct INTEGER,
  total INTEGER,
  score REAL,
  events TEXT NOT NULL DEFAULT '[]',
  UNIQUE (exam_id, user_id)
);
CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY,
  item_id INTEGER NOT NULL REFERENCES items(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  text TEXT NOT NULL,
  link TEXT,
  submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
  grade REAL,
  feedback TEXT,
  graded_at TEXT,
  UNIQUE (item_id, user_id)
);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

// Colonnes ajoutées après la première version : ajoutées aux bases existantes sans perte de données.
const ADDED_COLUMNS: [table: string, column: string, definition: string][] = [
  ["users", "role", "TEXT NOT NULL DEFAULT 'student'"],
  ["courses", "owner_id", "INTEGER REFERENCES users(id)"],
  ["courses", "status", "TEXT NOT NULL DEFAULT 'published'"],
  ["courses", "created_at", "TEXT"],
  ["instructors", "user_id", "INTEGER REFERENCES users(id)"],
  ["items", "video_url", "TEXT"],
  ["exams", "is_open", "INTEGER NOT NULL DEFAULT 1"],
  ["exams", "written_questions", "TEXT NOT NULL DEFAULT '[]'"],
  // Profil demandé à l'inscription (vide pour les comptes créés avant).
  ["users", "first_name", "TEXT"],
  ["users", "last_name", "TEXT"],
  ["users", "university", "TEXT"],
  ["users", "program", "TEXT"],
  ["users", "study_level", "TEXT"],
  // Note de TP verrouillée par l'enseignant : seule une note verrouillée est finale et visible de l'élève.
  ["submissions", "locked_at", "TEXT"],
];

function migrate(db: DatabaseSync) {
  for (const [table, column, definition] of ADDED_COLUMNS) {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (columns.some((c) => c.name === column)) continue;
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    // Les notes données avant le verrouillage étaient déjà visibles : elles restent finales.
    if (column === "locked_at") db.exec("UPDATE submissions SET locked_at = graded_at WHERE grade IS NOT NULL");
  }
}

export type QuizQuestion = { question: string; options: string[]; answer: number; explanation?: string };

// Chaque module donne une vidéo, une lecture et un quiz construits à partir de ses points clés.
// Les mauvaises réponses du quiz sont des points clés d'autres cours.
function buildItems(courseIndex: number, moduleIndex: number, mod: seed.SeedModule) {
  const otherPoints = seed.courses
    .filter((_, i) => i !== courseIndex)
    .flatMap((c) => c.modules.flatMap((m) => m.points));

  const video = {
    kind: "video",
    title: `${mod.title} : présentation`,
    minutes: 8,
    content: [
      `Dans cette vidéo, nous abordons « ${mod.title.toLowerCase()} ». ${mod.summary}`,
      ...mod.points.map((p) => `${p}.`),
      "Prenez quelques notes : la lecture suivante reprend ces idées en détail.",
    ].join("\n\n"),
  };

  const reading = {
    kind: "reading",
    title: `À retenir : ${mod.title.toLowerCase()}`,
    minutes: 10,
    content: [
      `${mod.summary} Voici les trois idées essentielles de ce module.`,
      ...mod.points.map((p, i) => `**${i + 1}.** ${p}.`),
      "Pour aller plus loin, essayez d'expliquer chacune de ces idées avec vos propres mots avant de passer au quiz.",
    ].join("\n\n"),
  };

  const questions: QuizQuestion[] = mod.points.map((point, i) => {
    const seedIndex = (courseIndex * 31 + moduleIndex * 7 + i * 13) % otherPoints.length;
    const distractors = [otherPoints[seedIndex], otherPoints[(seedIndex + 17) % otherPoints.length]];
    const answer = (courseIndex + moduleIndex + i) % 3;
    const options = [...distractors];
    options.splice(answer, 0, point);
    return { question: `Laquelle de ces affirmations a été présentée dans le module « ${mod.title} » ?`, options, answer };
  });

  const quiz = { kind: "quiz", title: `Quiz : ${mod.title.toLowerCase()}`, minutes: 5, content: JSON.stringify(questions) };

  return [video, reading, quiz];
}

function seedDatabase(db: DatabaseSync) {
  const count = db.prepare("SELECT COUNT(*) AS n FROM courses").get() as { n: number };
  if (count.n > 0) return;

  db.exec("SAVEPOINT seed");
  try {
    const domainIds = new Map<string, number | bigint>();
    const insertDomain = db.prepare("INSERT INTO domains (slug, name, description, icon) VALUES (?, ?, ?, ?)");
    for (const d of seed.domains) domainIds.set(d.slug, insertDomain.run(d.slug, d.name, d.description, d.icon).lastInsertRowid);

    const partnerIds = new Map<string, number | bigint>();
    const insertPartner = db.prepare("INSERT INTO partners (slug, short, name, kind, description) VALUES (?, ?, ?, ?, ?)");
    for (const p of seed.partners) partnerIds.set(p.slug, insertPartner.run(p.slug, p.short, p.name, p.kind, p.description).lastInsertRowid);

    const instructorIds = new Map<string, number | bigint>();
    const insertInstructor = db.prepare("INSERT INTO instructors (name, title, partner_id) VALUES (?, ?, ?)");
    for (const i of seed.instructors) instructorIds.set(i.name, insertInstructor.run(i.name, i.title, partnerIds.get(i.partner)!).lastInsertRowid);

    const courseIds = new Map<string, number | bigint>();
    const insertCourse = db.prepare(
      `INSERT INTO courses (slug, title, subtitle, description, domain_id, partner_id, instructor_id, level, hours, hue, outcomes, skills)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const insertModule = db.prepare("INSERT INTO modules (course_id, position, title, summary) VALUES (?, ?, ?, ?)");
    const insertItem = db.prepare("INSERT INTO items (module_id, position, kind, title, minutes, content) VALUES (?, ?, ?, ?, ?, ?)");

    seed.courses.forEach((c, ci) => {
      const courseId = insertCourse.run(
        c.slug, c.title, c.subtitle, c.description,
        domainIds.get(c.domain)!, partnerIds.get(c.partner)!, instructorIds.get(c.instructor)!,
        c.level, c.hours, c.hue, JSON.stringify(c.outcomes), JSON.stringify(c.skills),
      ).lastInsertRowid;
      courseIds.set(c.slug, courseId);
      c.modules.forEach((m, mi) => {
        const moduleId = insertModule.run(courseId, mi + 1, m.title, m.summary).lastInsertRowid;
        buildItems(ci, mi, m).forEach((item, ii) => insertItem.run(moduleId, ii + 1, item.kind, item.title, item.minutes, item.content));
      });
    });

    const insertSpec = db.prepare("INSERT INTO specializations (slug, title, description, partner_id, domain_id) VALUES (?, ?, ?, ?, ?)");
    const insertSpecCourse = db.prepare("INSERT INTO specialization_courses (specialization_id, course_id, position) VALUES (?, ?, ?)");
    for (const s of seed.specializations) {
      const specId = insertSpec.run(s.slug, s.title, s.description, partnerIds.get(s.partner)!, domainIds.get(s.domain)!).lastInsertRowid;
      s.courses.forEach((slug, i) => insertSpecCourse.run(specId, courseIds.get(slug)!, i + 1));
    }
    db.exec("RELEASE seed");
  } catch (err) {
    db.exec("ROLLBACK TO seed; RELEASE seed");
    throw err;
  }
}

// Ajouté après coup : inséré dans les bases existantes s'il n'y est pas encore.
function seedCommunauteNumerique(db: DatabaseSync) {
  seedPublishedCourse(db, cn.COURSE, cn.buildModules, (courseId) => {
    seedExam(db, courseId, cn.EXAM);
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('communaute-numerique', ?)").run(String(cn.CONTENT_VERSION));
  });
}

function seedPublishedCourse(
  db: DatabaseSync,
  c: Omit<seed.SeedCourse, "modules" | "level"> & { level: string },
  buildModules: () => { title: string; summary: string; items: { kind: string; title: string; minutes: number; content: string }[] }[],
  afterInsert?: (courseId: number | bigint) => void,
) {
  if (db.prepare("SELECT 1 FROM courses WHERE slug = ?").get(c.slug)) return;
  const id = (table: string, slug: string) => (db.prepare(`SELECT id FROM ${table} WHERE slug = ?`).get(slug) as { id: number }).id;
  const instructor = db.prepare("SELECT id FROM instructors WHERE name = ?").get(c.instructor) as { id: number };
  db.exec("SAVEPOINT seed");
  try {
    const courseId = db.prepare(
      `INSERT INTO courses (slug, title, subtitle, description, domain_id, partner_id, instructor_id, level, hours, hue, outcomes, skills, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', datetime('now'))`,
    ).run(
      c.slug, c.title, c.subtitle, c.description, id("domains", c.domain), id("partners", c.partner), instructor.id,
      c.level, c.hours, c.hue, JSON.stringify(c.outcomes), JSON.stringify(c.skills),
    ).lastInsertRowid;
    const insertModule = db.prepare("INSERT INTO modules (course_id, position, title, summary) VALUES (?, ?, ?, ?)");
    const insertItem = db.prepare("INSERT INTO items (module_id, position, kind, title, minutes, content) VALUES (?, ?, ?, ?, ?, ?)");
    buildModules().forEach((m, mi) => {
      const moduleId = insertModule.run(courseId, mi + 1, m.title, m.summary).lastInsertRowid;
      m.items.forEach((it, ii) => insertItem.run(moduleId, ii + 1, it.kind, it.title, it.minutes, it.content));
    });
    afterInsert?.(courseId);
    db.exec("RELEASE seed");
  } catch (err) {
    db.exec("ROLLBACK TO seed; RELEASE seed");
    throw err;
  }
}

function seedExam(db: DatabaseSync, courseId: number | bigint, exam: typeof cn.EXAM & { written?: { question: string; section: string; context?: string }[] }) {
  db.prepare(
    `INSERT INTO exams (course_id, title, duration_minutes, penalty_minutes, max_switches, questions, written_questions)
     VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(course_id) DO NOTHING`,
  ).run(courseId, exam.title, exam.durationMinutes, exam.penaltyMinutes, exam.maxSwitches, JSON.stringify(exam.questions), JSON.stringify(exam.written ?? []));
}

function seedResearchExam(db: DatabaseSync) {
  seedPublishedCourse(db, research.COURSE, () => [], (courseId) => seedExam(db, courseId, research.EXAM));
  const course = db.prepare("SELECT id FROM courses WHERE slug = ?").get(research.COURSE.slug) as { id: number };
  seedExam(db, course.id, research.EXAM);
}

// Exécuté dans la transaction d'ouverture, avec les autres migrations du catalogue.
function seedDesignUiUx(db: DatabaseSync) {
  const versionKey = "principes-design-ui-ux-master";
  if (db.prepare("SELECT 1 FROM meta WHERE key = ?").get(versionKey)) return;
  const course = db.prepare("SELECT id FROM courses WHERE slug = ?").get(uiux.COURSE.slug) as { id: number } | undefined;
  const finish = (courseId: number | bigint) => {
    seedExam(db, courseId, uiux.EXAM);
    db.prepare("INSERT INTO meta (key, value) VALUES (?, '1')").run(versionKey);
  };
  if (!course) {
    seedPublishedCourse(db, uiux.COURSE, uiux.buildModules, finish);
    return;
  }

  const c = uiux.COURSE;
  db.prepare("UPDATE courses SET subtitle = ?, description = ?, level = ?, hours = ?, outcomes = ?, skills = ? WHERE id = ?")
    .run(c.subtitle, c.description, c.level, c.hours, JSON.stringify(c.outcomes), JSON.stringify(c.skills), course.id);

  const modules = uiux.buildModules();
  const findSupport = db.prepare(
    `SELECT modules.id AS module_id, items.id AS item_id
     FROM modules JOIN items ON items.module_id = modules.id
     WHERE modules.course_id = ? AND items.kind = 'reading' AND items.content = ?
     ORDER BY modules.position, items.position LIMIT 1`,
  );
  const insertModule = db.prepare("INSERT INTO modules (course_id, position, title, summary) VALUES (?, ?, ?, ?)");
  const insertItem = db.prepare("INSERT INTO items (module_id, position, kind, title, minutes, content) VALUES (?, ?, ?, ?, ?, ?)");
  db.prepare("UPDATE modules SET position = position + ? WHERE course_id = ?").run(modules.length, course.id);
  modules.forEach((module, index) => {
    const legacy = module.support
      ? findSupport.get(course.id, module.support) as { module_id: number; item_id: number } | undefined
      : undefined;
    const moduleId = legacy?.module_id ?? insertModule.run(course.id, index + 1, module.title, module.summary).lastInsertRowid;
    if (legacy) {
      db.prepare("UPDATE modules SET position = ?, title = ?, summary = ? WHERE id = ?")
        .run(index + 1, module.title, module.summary, moduleId);
      db.prepare("UPDATE items SET position = position + ? WHERE module_id = ?").run(module.items.length, moduleId);
    }
    module.items.forEach((item, position) => {
      if (legacy && item.content === module.support) {
        db.prepare("UPDATE items SET position = ?, title = ?, minutes = ? WHERE id = ?")
          .run(position + 1, item.title, item.minutes, legacy.item_id);
      } else {
        insertItem.run(moduleId, position + 1, item.kind, item.title, item.minutes, item.content);
      }
    });
  });
  finish(course.id);
}

// Quand le contenu du cours change (CONTENT_VERSION), la base existante est mise à jour :
// les éléments sont retrouvés par titre (progression conservée), les nouveaux sont insérés,
// et les éléments ajoutés par l'enseignant restent en fin de séance.
function syncCommunauteNumerique(db: DatabaseSync) {
  const stored = db.prepare("SELECT value FROM meta WHERE key = 'communaute-numerique'").get() as { value: string } | undefined;
  if (Number(stored?.value ?? 1) >= cn.CONTENT_VERSION) return;
  const course = db.prepare("SELECT id FROM courses WHERE slug = ?").get(cn.COURSE.slug) as { id: number } | undefined;
  if (!course) return;
  db.exec("SAVEPOINT seed");
  try {
    const c = cn.COURSE;
    db.prepare("UPDATE courses SET subtitle = ?, description = ?, level = ?, outcomes = ?, skills = ? WHERE id = ?")
      .run(c.subtitle, c.description, c.level, JSON.stringify(c.outcomes), JSON.stringify(c.skills), course.id);
    const modules = db.prepare("SELECT id FROM modules WHERE course_id = ? ORDER BY position").all(course.id) as { id: number }[];
    const insertItem = db.prepare("INSERT INTO items (module_id, position, kind, title, minutes, content) VALUES (?, ?, ?, ?, ?, ?)");
    const updateItem = db.prepare("UPDATE items SET position = ?, kind = ?, minutes = ?, content = ? WHERE id = ?");
    cn.buildModules().forEach((m, mi) => {
      const moduleId = modules[mi]?.id ?? Number(
        db.prepare("INSERT INTO modules (course_id, position, title, summary) VALUES (?, ?, ?, ?)").run(course.id, mi + 1, m.title, m.summary).lastInsertRowid,
      );
      const existing = db.prepare("SELECT id, title FROM items WHERE module_id = ? ORDER BY position").all(moduleId) as { id: number; title: string }[];
      const used = new Set<number>();
      m.items.forEach((it, ii) => {
        const match = existing.find((e) => e.title === it.title && !used.has(e.id));
        if (match) {
          used.add(match.id);
          updateItem.run(ii + 1, it.kind, it.minutes, it.content, match.id);
        } else {
          insertItem.run(moduleId, ii + 1, it.kind, it.title, it.minutes, it.content);
        }
      });
      existing.filter((e) => !used.has(e.id)).forEach((e, k) => db.prepare("UPDATE items SET position = ? WHERE id = ?").run(m.items.length + k + 1, e.id));
    });
    db.prepare("UPDATE exams SET questions = ? WHERE course_id = ?").run(JSON.stringify(cn.EXAM.questions), course.id);
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('communaute-numerique', ?)").run(String(cn.CONTENT_VERSION));
    db.exec("RELEASE seed");
  } catch (err) {
    db.exec("ROLLBACK TO seed; RELEASE seed");
    throw err;
  }
}

function open() {
  mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  // Plusieurs processus peuvent ouvrir la base en même temps (build, serveur) : on attend le verrou au lieu d'échouer.
  db.exec("PRAGMA busy_timeout = 15000");
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");
  // Schéma, migrations et remplissage dans une seule transaction exclusive : un seul processus initialise la base.
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(SCHEMA);
    migrate(db);
    seedDatabase(db);
    seedCommunauteNumerique(db);
    syncCommunauteNumerique(db);
    seedDesignUiUx(db);
    seedResearchExam(db);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    db.close();
    throw err;
  }
  return db;
}

const globalForDb = globalThis as unknown as { dicampusDb?: DatabaseSync };

/** La base est ouverte à la première requête, pas au chargement du code (le build charge chaque page sans l'exécuter). */
function getDb() {
  globalForDb.dicampusDb ??= open();
  return globalForDb.dicampusDb;
}

// node:sqlite renvoie des objets sans prototype, que React refuse de transmettre aux composants client.
export function one<T>(sql: string, ...params: (string | number | null)[]): T | undefined {
  const row = getDb().prepare(sql).get(...params);
  return row ? ({ ...row } as T) : undefined;
}

export function all<T>(sql: string, ...params: (string | number | null)[]): T[] {
  return getDb().prepare(sql).all(...params).map((row) => ({ ...row }) as T);
}

export function run(sql: string, ...params: (string | number | null)[]) {
  return getDb().prepare(sql).run(...params);
}
