import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, '../edulink.db');
const db = new Database(dbPath);

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    user_type TEXT NOT NULL DEFAULT 'admin'
  );

  CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    level TEXT NOT NULL,
    grade TEXT NOT NULL,
    group_name TEXT NOT NULL DEFAULT 'A',
    enrollment TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'NUEVO',
    phone TEXT,
    email TEXT,
    birth_date TEXT,
    address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS academic_history (
    student_id TEXT PRIMARY KEY,
    last_school TEXT,
    report_card_url TEXT,
    FOREIGN KEY(student_id) REFERENCES students(id)
  );

  CREATE TABLE IF NOT EXISTS medical_records (
    student_id TEXT PRIMARY KEY,
    conditions TEXT,
    vaccine_complete INTEGER DEFAULT 0,
    FOREIGN KEY(student_id) REFERENCES students(id)
  );

  CREATE TABLE IF NOT EXISTS guardians (
    student_id TEXT PRIMARY KEY,
    name TEXT,
    relationship TEXT,
    phone TEXT,
    FOREIGN KEY(student_id) REFERENCES students(id)
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    status TEXT NOT NULL,
    time TEXT,
    subject TEXT DEFAULT 'General',
    FOREIGN KEY(student_id) REFERENCES students(id),
    UNIQUE(student_id, date, subject)
  );

  CREATE TABLE IF NOT EXISTS grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL,
    subject TEXT NOT NULL,
    grade REAL,
    period TEXT,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES students(id)
  );

  CREATE TABLE IF NOT EXISTS periods (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS finalized_grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject TEXT NOT NULL,
    period TEXT NOT NULL,
    UNIQUE(subject, period)
  );

  CREATE TABLE IF NOT EXISTS tuition_payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL,
    concept TEXT NOT NULL,
    month TEXT,
    amount REAL NOT NULL,
    due_date TEXT NOT NULL,
    status TEXT DEFAULT 'PENDIENTE',
    payment_date TEXT,
    payment_method TEXT,
    reference TEXT,
    FOREIGN KEY(student_id) REFERENCES students(id)
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT DEFAULT 'GENERAL',
    author_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY(author_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    FOREIGN KEY(sender_id) REFERENCES users(id),
    FOREIGN KEY(receiver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    link TEXT,
    is_read INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS teacher_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    level TEXT NOT NULL,
    grade TEXT NOT NULL,
    group_name TEXT NOT NULL,
    FOREIGN KEY(teacher_id) REFERENCES users(id)
  );
`);

export function initDb() {
  // Migrations for existing DB
  try { db.prepare('ALTER TABLE students ADD COLUMN group_name TEXT DEFAULT "A"').run(); } catch(e) {}
  try {
    const hasSubjectColumn = db.prepare("PRAGMA table_info(attendance)").all().some((col: any) => col.name === 'subject');
    if (!hasSubjectColumn) {
      db.exec(`
        CREATE TABLE attendance_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          student_id TEXT NOT NULL,
          date TEXT NOT NULL,
          status TEXT NOT NULL,
          time TEXT,
          subject TEXT DEFAULT 'General',
          FOREIGN KEY(student_id) REFERENCES students(id),
          UNIQUE(student_id, date, subject)
        );
        INSERT INTO attendance_new (id, student_id, date, status, time) SELECT id, student_id, date, status, time FROM attendance;
        DROP TABLE attendance;
        ALTER TABLE attendance_new RENAME TO attendance;
      `);
      console.log('✅ Migración de tabla attendance completada.');
    }
  } catch(e) { console.error('Error in attendance migration', e); }

  // Admin
  const adminEmail = 'admin@edulink.mx';
  const existingAdmin = db.prepare('SELECT * FROM users WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO users (name, email, password, user_type) VALUES (?, ?, ?, ?)').run(
      'Administrador Principal',
      adminEmail,
      hashedPassword,
      'admin'
    );
    console.log('✅ Usuario Administrador creado: admin@edulink.mx / admin123');
  }

  // Profesor
  const profEmail = 'profesor@edulink.mx';
  const existingProf = db.prepare('SELECT * FROM users WHERE email = ?').get(profEmail);
  if (!existingProf) {
    const hashedPassword = bcrypt.hashSync('profesor123', 10);
    db.prepare('INSERT INTO users (name, email, password, user_type) VALUES (?, ?, ?, ?)').run(
      'Prof. Manuel Gómez',
      profEmail,
      hashedPassword,
      'profesor'
    );
    console.log('✅ Usuario Profesor creado: profesor@edulink.mx / profesor123');
  }

  // Seed teacher assignments
  const profId = db.prepare('SELECT id FROM users WHERE email = ?').get(profEmail) as { id: number };
  if (profId) {
    const existingAssignments = db.prepare('SELECT COUNT(*) as count FROM teacher_assignments WHERE teacher_id = ?').get(profId.id) as { count: number };
    if (existingAssignments.count === 0) {
      db.prepare(`
        INSERT INTO teacher_assignments (teacher_id, subject, level, grade, group_name)
        VALUES (?, ?, ?, ?, ?)
      `).run(profId.id, 'Español', 'Primaria', '6º Grado', 'A');
      
      db.prepare(`
        INSERT INTO teacher_assignments (teacher_id, subject, level, grade, group_name)
        VALUES (?, ?, ?, ?, ?)
      `).run(profId.id, 'Matemáticas', 'Primaria', '6º Grado', 'A');
      console.log('✅ Asignaciones de profesor sembradas.');
    }
  }

  // Alumno
  const studentEmail = 'alumno@edulink.mx';
  const existingStudent = db.prepare('SELECT * FROM users WHERE email = ?').get(studentEmail);
  if (!existingStudent) {
    const hashedPassword = bcrypt.hashSync('alumno123', 10);
    db.prepare('INSERT INTO users (name, email, password, user_type) VALUES (?, ?, ?, ?)').run(
      'Sofía Rodríguez',
      studentEmail,
      hashedPassword,
      'alumno'
    );
    console.log('✅ Usuario Alumno creado: alumno@edulink.mx / alumno123');
  }

  // Padre
  const parentEmail = 'padre@edulink.mx';
  const existingParent = db.prepare('SELECT * FROM users WHERE email = ?').get(parentEmail);
  if (!existingParent) {
    const hashedPassword = bcrypt.hashSync('padre123', 10);
    db.prepare('INSERT INTO users (name, email, password, user_type) VALUES (?, ?, ?, ?)').run(
      'Sra. Clara Rodríguez',
      parentEmail,
      hashedPassword,
      'padre'
    );
    console.log('✅ Usuario Padre creado: padre@edulink.mx / padre123');
  }

  // Seed student Sofia Rodriguez in students table if not exists
  const existingSofia = db.prepare('SELECT * FROM students WHERE id = ?').get('STU-SOFIA');
  if (!existingSofia) {
    db.prepare(`
      INSERT INTO students (id, name, level, grade, enrollment, status, phone, email, birth_date, address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'STU-SOFIA',
      'Sofía Rodríguez',
      'Primaria',
      '6º Grado',
      '2026-0001',
      'ACTIVO',
      '555-0199',
      'alumno@edulink.mx',
      '2014-05-15',
      'Av. de la Reforma 222, CDMX'
    );

    // Insert mock academic history, medical record, and guardian
    db.prepare('INSERT INTO academic_history (student_id, last_school) VALUES (?, ?)').run('STU-SOFIA', 'Colegio de México');
    db.prepare('INSERT INTO medical_records (student_id, conditions, vaccine_complete) VALUES (?, ?, ?)').run('STU-SOFIA', 'Ninguna', 1);
    db.prepare('INSERT INTO guardians (student_id, name, relationship, phone) VALUES (?, ?, ?, ?)').run('STU-SOFIA', 'Sra. Clara Rodríguez', 'Madre', '555-0188');

    // Insert mock grades
    db.prepare("INSERT INTO grades (student_id, subject, grade, period) VALUES (?, ?, ?, ?)").run('STU-SOFIA', 'Matemáticas', 9.5, 'Q3');
    db.prepare("INSERT INTO grades (student_id, subject, grade, period) VALUES (?, ?, ?, ?)").run('STU-SOFIA', 'Español', 9.0, 'Q3');
    db.prepare("INSERT INTO grades (student_id, subject, grade, period) VALUES (?, ?, ?, ?)").run('STU-SOFIA', 'Ciencias', 8.8, 'Q3');

    // Insert mock attendance
    const todayStr = new Date().toISOString().split('T')[0];
    const prevDay1 = new Date(); prevDay1.setDate(prevDay1.getDate() - 1); const prevDay1Str = prevDay1.toISOString().split('T')[0];
    const prevDay2 = new Date(); prevDay2.setDate(prevDay2.getDate() - 2); const prevDay2Str = prevDay2.toISOString().split('T')[0];
    db.prepare("INSERT OR IGNORE INTO attendance (student_id, date, status, time) VALUES (?, ?, ?, ?)").run('STU-SOFIA', todayStr, 'PRESENTE', '08:00 AM');
    db.prepare("INSERT OR IGNORE INTO attendance (student_id, date, status, time) VALUES (?, ?, ?, ?)").run('STU-SOFIA', prevDay1Str, 'RETARDO', '08:15 AM');
    db.prepare("INSERT OR IGNORE INTO attendance (student_id, date, status, time) VALUES (?, ?, ?, ?)").run('STU-SOFIA', prevDay2Str, 'PRESENTE', '07:55 AM');

    console.log('✅ Alumna Sofía Rodríguez y registros académicos creados.');
  }

  // Seed tuition payments if table is empty
  const existingPayments = db.prepare('SELECT COUNT(*) as count FROM tuition_payments').get() as { count: number };
  if (existingPayments.count === 0) {
    const students = db.prepare('SELECT id, level FROM students').all() as { id: string, level: string }[];
    const months = [
      { name: 'Septiembre', due: '2025-09-10', status: 'PAGADO', method: 'TRANSFERENCIA' },
      { name: 'Octubre', due: '2025-10-10', status: 'PAGADO', method: 'TRANSFERENCIA' },
      { name: 'Noviembre', due: '2025-11-10', status: 'PAGADO', method: 'TARJETA' },
      { name: 'Diciembre', due: '2025-12-10', status: 'PAGADO', method: 'TRANSFERENCIA' },
      { name: 'Enero', due: '2026-01-10', status: 'PAGADO', method: 'EFECTIVO' },
      { name: 'Febrero', due: '2026-02-10', status: 'PAGADO', method: 'TRANSFERENCIA' },
      { name: 'Marzo', due: '2026-03-10', status: 'VENCIDO', method: null },
      { name: 'Abril', due: '2026-04-10', status: 'PENDIENTE', method: null },
      { name: 'Mayo', due: '2026-05-10', status: 'PENDIENTE', method: null },
      { name: 'Junio', due: '2026-06-10', status: 'PENDIENTE', method: null }
    ];

    for (const student of students) {
      let monthlyAmount = 2500;
      let enrollmentAmount = 3500;
      if (student.level === 'Secundaria') {
        monthlyAmount = 3000;
        enrollmentAmount = 4500;
      } else if (student.level === 'Preparatoria') {
        monthlyAmount = 3500;
        enrollmentAmount = 5500;
      }

      // Seed Inscripcion (Paid)
      db.prepare(`
        INSERT INTO tuition_payments (student_id, concept, month, amount, due_date, status, payment_date, payment_method, reference)
        VALUES (?, 'INSCRIPCION', NULL, ?, '2025-08-15', 'PAGADO', '2025-08-12', 'TRANSFERENCIA', 'REF-INIT')
      `).run(student.id, enrollmentAmount);

      // Seed monthly fees
      for (const m of months) {
        const payDate = m.status === 'PAGADO' ? m.due : null;
        const ref = m.status === 'PAGADO' ? 'REF-' + Math.floor(100000 + Math.random() * 900000) : null;
        db.prepare(`
          INSERT INTO tuition_payments (student_id, concept, month, amount, due_date, status, payment_date, payment_method, reference)
          VALUES (?, 'COLEGIATURA', ?, ?, ?, ?, ?, ?, ?)
        `).run(student.id, m.name, monthlyAmount, m.due, m.status, payDate, m.method, ref);
      }
    }
    console.log('✅ Semilla de pagos de colegiatura creada para alumnos existentes.');
  }

  // Seed announcements if empty
  const existingAnnouncements = db.prepare('SELECT COUNT(*) as count FROM announcements').get() as { count: number };
  if (existingAnnouncements.count === 0) {
    const adminUser = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@edulink.mx') as { id: number };
    if (adminUser) {
      db.prepare(`
        INSERT INTO announcements (title, content, category, author_id, created_at)
        VALUES (?, ?, 'URGENTE', ?, datetime('now', '-2 hours'))
      `).run('Cambio de Horario en Reunión de Padres', 'Las reuniones programadas para el miércoles se han movido al jueves por la tarde debido a ajustes del calendario escolar.', adminUser.id);

      db.prepare(`
        INSERT INTO announcements (title, content, category, author_id, created_at)
        VALUES (?, ?, 'ACADEMICO', ?, datetime('now', '-1 day'))
      `).run('Guías de Examen Q3 Publicadas', 'Se solicita a todos los jefes de departamento revisar los protocolos de evaluación actualizados y compartirlos con sus alumnos.', adminUser.id);
    }
    console.log('✅ Semilla de anuncios creada.');
  }

  // Seed messages if empty
  const existingMessages = db.prepare('SELECT COUNT(*) as count FROM messages').get() as { count: number };
  if (existingMessages.count === 0) {
    const adminUser = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@edulink.mx') as { id: number };
    const studentUser = db.prepare('SELECT id FROM users WHERE email = ?').get('alumno@edulink.mx') as { id: number };
    
    if (adminUser && studentUser) {
      db.prepare(`
        INSERT INTO messages (sender_id, receiver_id, content, created_at, is_read)
        VALUES (?, ?, ?, datetime('now', '-1 day'), 1)
      `).run(studentUser.id, adminUser.id, 'Buenas tardes, quisiera saber si las tareas de Matemáticas ya han sido calificadas. Quiero asegurarme de ir por buen camino para la evaluación final.');

      db.prepare(`
        INSERT INTO messages (sender_id, receiver_id, content, created_at, is_read)
        VALUES (?, ?, ?, datetime('now', '-23 hours'), 1)
      `).run(adminUser.id, studentUser.id, '¡Hola Sofía! Sí, el proceso de calificación está completo al 90%. Podrás ver tus resultados en la plataforma mañana por la mañana. ¡Vas muy bien hasta ahora!');
    }
    console.log('✅ Semilla de mensajes directos creada.');
  }

  // Seed notifications if empty
  const existingNotifications = db.prepare('SELECT COUNT(*) as count FROM notifications').get() as { count: number };
  if (existingNotifications.count === 0) {
    const adminUser = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@edulink.mx') as { id: number };
    if (adminUser) {
      db.prepare(`
        INSERT INTO notifications (user_id, type, title, content, link, is_read, created_at)
        VALUES (?, 'MENSAJE', 'Nuevo Mensaje', 'Buenas tardes, quisiera saber si las tareas de Matemáticas...', 'comunicacion', 0, datetime('now', '-10 minutes'))
      `).run(adminUser.id);

      db.prepare(`
        INSERT INTO notifications (user_id, type, title, content, link, is_read, created_at)
        VALUES (?, 'ANUNCIO', 'Nuevo Anuncio Publicado', 'Cambio de Horario en Reunión de Padres', 'dashboard', 0, datetime('now', '-2 hours'))
      `).run(adminUser.id);
    }
    console.log('✅ Semilla de notificaciones creada.');
  }
}

export default db;
