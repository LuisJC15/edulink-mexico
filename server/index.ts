import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import db, { initDb } from './db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'edulink-secret-key-2026';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/report_cards/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Formato de archivo no permitido'));
    }
  }
});

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Initialize DB
initDb();

// Login Endpoint
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;

  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, user_type: user.user_type },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        user_type: user.user_type
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// Teacher Assignments
app.get('/api/teacher-assignments/:teacherId', (req, res) => {
  try {
    const assignments = db.prepare('SELECT * FROM teacher_assignments WHERE teacher_id = ?').all(req.params.teacherId);
    res.json(assignments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener asignaciones' });
  }
});

app.post('/api/teacher-assignments', (req, res) => {
  const { teacher_id, subject, level, grade } = req.body;
  if (!teacher_id || !subject || !level || !grade) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  try {
    const existing = db.prepare('SELECT 1 FROM teacher_assignments WHERE teacher_id = ? AND subject = ? AND level = ? AND grade = ?').get(teacher_id, subject, level, grade);
    if (existing) {
      return res.status(400).json({ error: 'Esta asignatura ya se encuentra asignada para este grado.' });
    }
    const info = db.prepare(`
      INSERT INTO teacher_assignments (teacher_id, subject, level, grade, group_name)
      VALUES (?, ?, ?, ?, 'A')
    `).run(teacher_id, subject, level, grade);
    res.json({ message: 'Asignación creada', id: info.lastInsertRowid });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al crear asignación' });
  }
});

app.delete('/api/teacher-assignments/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM teacher_assignments WHERE id = ?').run(req.params.id);
    res.json({ message: 'Asignación eliminada' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar asignación' });
  }
});

// Students Endpoints
app.get('/api/students', (req, res) => {
  const { level, grade, group_name } = req.query;
  try {
    let query = `
      SELECT s.*, 
             ah.last_school, ah.report_card_url,
             mr.conditions, mr.vaccine_complete,
             g.name as guardian_name, g.relationship as guardian_relationship, g.phone as guardian_phone
      FROM students s
      LEFT JOIN academic_history ah ON s.id = ah.student_id
      LEFT JOIN medical_records mr ON s.id = mr.student_id
      LEFT JOIN guardians g ON s.id = g.student_id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (level) { conditions.push('s.level = ?'); params.push(level); }
    if (grade) { conditions.push('s.grade = ?'); params.push(grade); }
    if (group_name) { conditions.push('s.group_name = ?'); params.push(group_name); }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY s.created_at DESC';

    const students = db.prepare(query).all(...params);
    res.json(students);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener alumnos' });
  }
});

app.post('/api/students', upload.single('reportCard'), (req, res) => {
  const {
    id, name, level, grade, enrollment, status, phone, email, birth_date, address,
    last_school, conditions, vaccine_complete,
    guardian_first_name, guardian_last_name, guardian_relationship, guardian_phone
  } = req.body;

  const reportCardUrl = req.file ? `/uploads/report_cards/${req.file.filename}` : null;
  const guardian_name = `${guardian_first_name || ''} ${guardian_last_name || ''}`.trim() || 'No registrado';

  const transaction = db.transaction(() => {
    // 1. Insert into students
    db.prepare(`
      INSERT INTO students (id, name, level, grade, enrollment, status, phone, email, birth_date, address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, level, grade, enrollment, status || 'ACTIVO', phone, email, birth_date, address);

    // 2. Insert into academic_history
    db.prepare(`
      INSERT INTO academic_history (student_id, last_school, report_card_url)
      VALUES (?, ?, ?)
    `).run(id, last_school, reportCardUrl);

    // 3. Insert into medical_records
    db.prepare(`
      INSERT INTO medical_records (student_id, conditions, vaccine_complete)
      VALUES (?, ?, ?)
    `).run(id, conditions, vaccine_complete === 'true' || vaccine_complete === true ? 1 : 0);

    // 4. Insert into guardians
    db.prepare(`
      INSERT INTO guardians (student_id, name, relationship, phone)
      VALUES (?, ?, ?, ?)
    `).run(id, guardian_name, guardian_relationship, guardian_phone);

    // 5. Create user row for the guardian if first/last name are provided
    if (guardian_first_name && guardian_last_name) {
      // Calculate first letter of name + first word of last name
      const firstLetter = guardian_first_name.trim().substring(0, 1).toLowerCase();
      const firstLastName = guardian_last_name.trim().split(' ')[0].toLowerCase();
      const normalizedPrefix = (firstLetter + firstLastName)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '');
      const guardianEmail = `${normalizedPrefix}@edulink.mx`;

      // Insert temporary row
      const tutorResult = db.prepare(`
        INSERT INTO users (name, email, password, user_type)
        VALUES (?, ?, ?, ?)
      `).run(guardian_name, guardianEmail, 'TEMP_PASSWORD', 'padre');

      // Password matches the generated ID: TUT-{id}
      const tutorId = `TUT-${tutorResult.lastInsertRowid}`;
      const hashedTutorPassword = bcrypt.hashSync(tutorId, 10);
      db.prepare(`
        UPDATE users
        SET password = ?
        WHERE id = ?
      `).run(hashedTutorPassword, tutorResult.lastInsertRowid);
    }

    // 6. Generate tuition payments for the new student
    let monthlyAmount = 2500;
    let enrollmentAmount = 3500;
    if (level === 'Secundaria') {
      monthlyAmount = 3000;
      enrollmentAmount = 4500;
    } else if (level === 'Preparatoria') {
      monthlyAmount = 3500;
      enrollmentAmount = 5500;
    }

    // Insert Inscripcion (PENDIENTE)
    const todayStr = new Date().toISOString().split('T')[0];
    db.prepare(`
      INSERT INTO tuition_payments (student_id, concept, month, amount, due_date, status)
      VALUES (?, 'INSCRIPCION', NULL, ?, ?, 'PENDIENTE')
    `).run(id, enrollmentAmount, todayStr);

    // Insert Colegiaturas (Septiembre - Junio, filtrando para generar solo desde el mes en curso)
    const today = new Date();
    const currentYear = today.getFullYear();
    const cycleStartYear = today.getMonth() < 7 ? currentYear - 1 : currentYear;

    const monthsList = [
      { name: 'Septiembre', due: `${cycleStartYear}-09-10` },
      { name: 'Octubre', due: `${cycleStartYear}-10-10` },
      { name: 'Noviembre', due: `${cycleStartYear}-11-10` },
      { name: 'Diciembre', due: `${cycleStartYear}-12-10` },
      { name: 'Enero', due: `${cycleStartYear + 1}-01-10` },
      { name: 'Febrero', due: `${cycleStartYear + 1}-02-10` },
      { name: 'Marzo', due: `${cycleStartYear + 1}-03-10` },
      { name: 'Abril', due: `${cycleStartYear + 1}-04-10` },
      { name: 'Mayo', due: `${cycleStartYear + 1}-05-10` },
      { name: 'Junio', due: `${cycleStartYear + 1}-06-10` }
    ];

    const firstDayOfCurrentMonthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;

    for (const m of monthsList) {
      if (m.due >= firstDayOfCurrentMonthStr) {
        db.prepare(`
          INSERT INTO tuition_payments (student_id, concept, month, amount, due_date, status)
          VALUES (?, 'COLEGIATURA', ?, ?, ?, 'PENDIENTE')
        `).run(id, m.name, monthlyAmount, m.due);
      }
    }
  });

  try {
    transaction();
    res.json({ message: 'Alumno registrado correctamente' });
  } catch (err: any) {
    console.error(err);
    if (err.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') {
      return res.status(400).json({ error: 'El ID de registro ya existe' });
    }
    res.status(500).json({ error: 'Error al registrar alumno' });
  }
});

app.put('/api/students/:id', upload.single('reportCard'), (req, res) => {
  const { id } = req.params;
  const {
    name, level, grade, status, phone, email, birth_date, address,
    last_school, conditions, vaccine_complete,
    guardian_first_name, guardian_last_name, guardian_relationship, guardian_phone
  } = req.body;

  const reportCardUrl = req.file ? `/uploads/report_cards/${req.file.filename}` : null;
  const guardian_name = guardian_first_name 
    ? `${guardian_first_name || ''} ${guardian_last_name || ''}`.trim()
    : req.body.guardian_name || 'No registrado';

  const transaction = db.transaction(() => {
    // 1. Update students
    db.prepare(`
      UPDATE students 
      SET name = ?, level = ?, grade = ?, status = ?, phone = ?, email = ?, birth_date = ?, address = ?
      WHERE id = ?
    `).run(name, level, grade, status, phone, email, birth_date, address, id);

    // 2. Update/Insert academic_history
    const academicExists = db.prepare('SELECT 1 FROM academic_history WHERE student_id = ?').get(id);
    if (academicExists) {
      if (reportCardUrl) {
        db.prepare(`UPDATE academic_history SET last_school = ?, report_card_url = ? WHERE student_id = ?`).run(last_school, reportCardUrl, id);
      } else {
        db.prepare(`UPDATE academic_history SET last_school = ? WHERE student_id = ?`).run(last_school, id);
      }
    } else {
      db.prepare(`INSERT INTO academic_history (student_id, last_school, report_card_url) VALUES (?, ?, ?)`).run(id, last_school, reportCardUrl);
    }

    // 3. Update/Insert medical_records
    const medicalExists = db.prepare('SELECT 1 FROM medical_records WHERE student_id = ?').get(id);
    if (medicalExists) {
      db.prepare(`UPDATE medical_records SET conditions = ?, vaccine_complete = ? WHERE student_id = ?`).run(conditions, vaccine_complete === 'true' || vaccine_complete === true ? 1 : 0, id);
    } else {
      db.prepare(`INSERT INTO medical_records (student_id, conditions, vaccine_complete) VALUES (?, ?, ?)`).run(id, conditions, vaccine_complete === 'true' || vaccine_complete === true ? 1 : 0);
    }

    // 4. Update/Insert guardians
    const guardianExists = db.prepare('SELECT 1 FROM guardians WHERE student_id = ?').get(id);
    if (guardianExists) {
      db.prepare(`UPDATE guardians SET name = ?, relationship = ?, phone = ? WHERE student_id = ?`).run(guardian_name, guardian_relationship, guardian_phone, id);
    } else {
      db.prepare(`INSERT INTO guardians (student_id, name, relationship, phone) VALUES (?, ?, ?, ?)`).run(id, guardian_name, guardian_relationship, guardian_phone);
    }
  });

  try {
    transaction();
    res.json({ message: 'Alumno actualizado correctamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar alumno' });
  }
});

// Attendance Endpoints
app.get('/api/attendance', (req, res) => {
  const { date, startDate, endDate, subject } = req.query;
  const subj = subject || 'General';
  try {
    let query = `
      SELECT s.id as student_id, s.name, s.level, s.grade, s.group_name, a.status, a.time, a.date, a.subject
      FROM students s
      LEFT JOIN attendance a ON s.id = a.student_id AND a.subject = ?
    `;
    let params = [subj];

    if (startDate && endDate) {
      query += ` AND a.date BETWEEN ? AND ? `;
      params.push(startDate, endDate);
    } else {
      query += ` AND a.date = ? `;
      params.push(date);
    }

    query += ` WHERE s.status = 'ACTIVO' `;
    
    const records = db.prepare(query).all(...params);
    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener asistencia' });
  }
});

app.post('/api/attendance', (req, res) => {
  const { student_id, date, status, time, subject, teacher_id } = req.body;
  const subj = subject || 'General';
  try {
    if (teacher_id && subj !== 'General') {
      const student = db.prepare('SELECT level, grade FROM students WHERE id = ?').get(student_id) as any;
      if (student) {
        const assignment = db.prepare('SELECT 1 FROM teacher_assignments WHERE teacher_id = ? AND subject = ? AND level = ? AND grade = ?').get(teacher_id, subj, student.level, student.grade);
        if (!assignment) {
          return res.status(403).json({ error: 'No tienes permiso para pasar lista en esta materia y grupo' });
        }
      }
    }

    db.prepare(`
      INSERT INTO attendance (student_id, date, status, time, subject)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(student_id, date, subject) DO UPDATE SET status = excluded.status, time = excluded.time
    `).run(student_id, date, status, time, subj);
    res.json({ message: 'Asistencia registrada' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al registrar asistencia' });
  }
});

// Grades Endpoints
app.get('/api/grades', (req, res) => {
  try {
    const grades = db.prepare(`
      SELECT g.*, s.name as student_name 
      FROM grades g
      JOIN students s ON g.student_id = s.id
      ORDER BY g.date DESC
    `).all();
    res.json(grades);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener calificaciones' });
  }
});

app.post('/api/grades', (req, res) => {
  const { student_id, subject, grade, period, teacher_id } = req.body;
  try {
    if (teacher_id) {
      const student = db.prepare('SELECT level, grade FROM students WHERE id = ?').get(student_id) as any;
      if (student) {
        const assignment = db.prepare('SELECT 1 FROM teacher_assignments WHERE teacher_id = ? AND subject = ? AND level = ? AND grade = ?').get(teacher_id, subject, student.level, student.grade);
        if (!assignment) {
          return res.status(403).json({ error: 'No tienes permiso para calificar esta materia y grupo' });
        }
      }
    }

    db.prepare(`
      INSERT INTO grades (student_id, subject, grade, period)
      VALUES (?, ?, ?, ?)
    `).run(student_id, subject, grade, period);
    res.json({ message: 'Calificación registrada' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al registrar calificación' });
  }
});

// Finalized Grades Endpoints
app.get('/api/grades/finalized', (req, res) => {
  const { subject, period } = req.query;
  try {
    const record = db.prepare(`
      SELECT * FROM finalized_grades 
      WHERE subject = ? AND period = ?
    `).get(subject, period);
    res.json({ finalized: !!record });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener estado de finalización' });
  }
});

app.post('/api/grades/finalized', (req, res) => {
  const { subject, period } = req.body;
  try {
    db.prepare(`
      INSERT OR IGNORE INTO finalized_grades (subject, period)
      VALUES (?, ?)
    `).run(subject, period);
    res.json({ message: 'Calificaciones finalizadas correctamente', finalized: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al finalizar calificaciones' });
  }
});

// Users list endpoint (for admin review)
app.get('/api/users', (req, res) => {
  const { user_type } = req.query;
  try {
    let stmt;
    if (user_type) {
      stmt = db.prepare('SELECT id, name, email, user_type FROM users WHERE user_type = ? ORDER BY name ASC');
      res.json(stmt.all(user_type));
    } else {
      stmt = db.prepare('SELECT id, name, email, user_type FROM users ORDER BY name ASC');
      res.json(stmt.all());
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
});

app.post('/api/teachers', (req, res) => {
  const { firstName, lastName, email } = req.body;
  try {
    const fullName = `${firstName} ${lastName}`;
    
    const result = db.prepare(`
      INSERT INTO users (name, email, password, user_type)
      VALUES (?, ?, ?, ?)
    `).run(fullName, email, 'TEMP_PASSWORD', 'profesor');

    const generatedId = `USR-${result.lastInsertRowid}`;
    
    const hashedPassword = bcrypt.hashSync(generatedId, 10);
    db.prepare(`
      UPDATE users
      SET password = ?
      WHERE id = ?
    `).run(hashedPassword, result.lastInsertRowid);

    res.json({ message: 'Docente registrado correctamente', id: generatedId });
  } catch (err: any) {
    console.error(err);
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'El correo electrónico institucional ya está registrado' });
    }
    res.status(500).json({ error: 'Error al registrar docente' });
  }
});

// Periods Endpoints
app.get('/api/periods', (req, res) => {
  try {
    const periods = db.prepare('SELECT * FROM periods ORDER BY start_date ASC').all();
    res.json(periods);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener periodos' });
  }
});

app.post('/api/periods', (req, res) => {
  const { id, name, start_date, end_date } = req.body;
  try {
    db.prepare(`
      INSERT INTO periods (id, name, start_date, end_date)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET name = excluded.name, start_date = excluded.start_date, end_date = excluded.end_date
    `).run(id, name, start_date, end_date);
    res.json({ message: 'Periodo guardado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al guardar periodo' });
  }
});

// Register Endpoint (for future use or internal admin)
app.post('/api/register', (req, res) => {
  const { name, email, password, user_type } = req.body;

  try {
    const hashedPassword = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (name, email, password, user_type) VALUES (?, ?, ?, ?)').run(
      name,
      email,
      hashedPassword,
      user_type || 'staff'
    );
    res.json({ id: result.lastInsertRowid, message: 'Usuario registrado correctamente' });
  } catch (err: any) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'El correo ya está registrado' });
    }
    res.status(500).json({ error: 'Error al registrar usuario' });
  }
});

// Finances Endpoints
app.get('/api/finances', (req, res) => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];

    // 1. Get all active students
    const activeStudents = db.prepare(`
      SELECT id, name, level, grade 
      FROM students 
      WHERE status = 'ACTIVO' 
      ORDER BY name ASC
    `).all() as any[];

    // 2. Fetch payments for all active students
    const records = activeStudents.map(student => {
      const payments = db.prepare(`
        SELECT id, concept, month, amount, due_date, status, payment_date, payment_method, reference
        FROM tuition_payments
        WHERE student_id = ?
        ORDER BY due_date ASC
      `).all(student.id) as any[];

      const mappedPayments = payments.map(p => {
        if (p.status !== 'PAGADO' && p.due_date < todayStr) {
          return { ...p, status: 'VENCIDO' };
        }
        return p;
      });

      return {
        ...student,
        payments: mappedPayments
      };
    });

    // 3. Calculate overall metrics dynamically for active students
    const metricsResult = db.prepare(`
      SELECT 
        SUM(CASE WHEN p.status = 'PAGADO' THEN p.amount ELSE 0 END) as totalPaid,
        SUM(CASE WHEN p.status != 'PAGADO' AND p.due_date >= ? THEN p.amount ELSE 0 END) as totalPending,
        SUM(CASE WHEN p.status != 'PAGADO' AND p.due_date < ? THEN p.amount ELSE 0 END) as totalOverdue,
        COUNT(CASE WHEN p.status != 'PAGADO' AND p.due_date < ? THEN 1 END) as overdueCount
      FROM tuition_payments p
      JOIN students s ON p.student_id = s.id
      WHERE s.status = 'ACTIVO'
    `).get(todayStr, todayStr, todayStr) as any;

    res.json({
      metrics: {
        totalPaid: metricsResult?.totalPaid || 0,
        totalPending: (metricsResult?.totalPending || 0) + (metricsResult?.totalOverdue || 0),
        overdueCount: metricsResult?.overdueCount || 0
      },
      records
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener datos financieros' });
  }
});

app.post('/api/finances/pay', (req, res) => {
  const { paymentId, paymentMethod, reference } = req.body;
  if (!paymentId || !paymentMethod) {
    return res.status(400).json({ error: 'ID de pago y método de pago requeridos' });
  }

  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const result = db.prepare(`
      UPDATE tuition_payments
      SET status = 'PAGADO', payment_date = ?, payment_method = ?, reference = ?
      WHERE id = ?
    `).run(todayStr, paymentMethod, reference || null, paymentId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Registro de pago no encontrado' });
    }

    res.json({ message: 'Pago registrado exitosamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al registrar el pago' });
  }
});

// Announcements Endpoints
app.get('/api/announcements', (req, res) => {
  try {
    const list = db.prepare(`
      SELECT a.id, a.title, a.content, a.category, a.created_at, u.name as author_name
      FROM announcements a
      JOIN users u ON a.author_id = u.id
      ORDER BY a.created_at DESC
    `).all() as any[];
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener anuncios' });
  }
});

app.post('/api/announcements', (req, res) => {
  const { title, content, category, authorId } = req.body;
  if (!title || !content || !category || !authorId) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  try {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO announcements (title, content, category, author_id, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(title, content, category, authorId, now);

    // Create notifications for all other users
    const otherUsers = db.prepare('SELECT id FROM users WHERE id != ?').all(authorId) as { id: number }[];
    const notifStmt = db.prepare(`
      INSERT INTO notifications (user_id, type, title, content, link, is_read, created_at)
      VALUES (?, 'ANUNCIO', 'Nuevo Anuncio Publicado', ?, 'dashboard', 0, ?)
    `);
    for (const u of otherUsers) {
      notifStmt.run(u.id, title, now);
    }

    res.json({ message: 'Anuncio publicado correctamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al publicar anuncio' });
  }
});

// Messages Endpoints
app.get('/api/messages/contacts', (req, res) => {
  const { userId, userType } = req.query;
  if (!userId) {
    return res.status(400).json({ error: 'ID de usuario requerido' });
  }
  try {
    let query = '';
    let params: any[] = [];

    if (userType === 'admin') {
      // Admins can chat with any user
      query = `SELECT id, name, email, user_type FROM users WHERE id != ? ORDER BY name ASC`;
      params = [userId];
    } else {
      // Teachers, Students and parents can only chat with admins and teachers
      query = `SELECT id, name, email, user_type FROM users WHERE id != ? AND user_type IN ('admin', 'profesor') ORDER BY name ASC`;
      params = [userId];
    }

    const rawContacts = db.prepare(query).all(...params) as any[];

    const contactsList = rawContacts.map(c => {
      // Get last message between current user and this contact
      const lastMsg = db.prepare(`
        SELECT content, created_at, sender_id 
        FROM messages 
        WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
        ORDER BY created_at DESC LIMIT 1
      `).get(userId, c.id, c.id, userId) as any;

      // Count unread messages sent by this contact to the current user
      const unread = db.prepare(`
        SELECT COUNT(*) as count 
        FROM messages 
        WHERE sender_id = ? AND receiver_id = ? AND is_read = 0
      `).get(c.id, userId) as { count: number };

      // Format role display in Spanish
      let roleText = 'Usuario';
      if (c.user_type === 'admin') roleText = 'ADMINISTRADOR';
      else if (c.user_type === 'profesor') roleText = 'DOCENTE';
      else if (c.user_type === 'alumno') roleText = 'ESTUDIANTE';
      else if (c.user_type === 'padre') roleText = 'TUTOR';

      return {
        id: c.id,
        name: c.name,
        email: c.email,
        role: roleText,
        lastMsg: lastMsg ? lastMsg.content : 'Sin mensajes aún',
        time: lastMsg ? new Date(lastMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
        lastMsgCreatedAt: lastMsg ? new Date(lastMsg.created_at).getTime() : 0,
        unread: unread?.count || 0,
        online: true // Mock online status
      };
    });

    contactsList.sort((a, b) => {
      if (b.lastMsgCreatedAt !== a.lastMsgCreatedAt) {
        return b.lastMsgCreatedAt - a.lastMsgCreatedAt;
      }
      return a.name.localeCompare(b.name);
    });

    res.json(contactsList);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener contactos' });
  }
});

app.get('/api/messages/:contactId', (req, res) => {
  const { contactId } = req.params;
  const { userId } = req.query;
  if (!userId || !contactId) {
    return res.status(400).json({ error: 'Faltan parámetros requeridos' });
  }
  try {
    // Mark messages from contact as read
    db.prepare(`
      UPDATE messages 
      SET is_read = 1 
      WHERE sender_id = ? AND receiver_id = ? AND is_read = 0
    `).run(contactId, userId);

    // Fetch conversation history
    const thread = db.prepare(`
      SELECT id, sender_id, receiver_id, content, created_at, is_read
      FROM messages
      WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
      ORDER BY created_at ASC
    `).all(userId, contactId, contactId, userId) as any[];

    res.json(thread);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener mensajes' });
  }
});

app.post('/api/messages', (req, res) => {
  const { senderId, receiverId, content } = req.body;
  if (!senderId || !receiverId || !content) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  try {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO messages (sender_id, receiver_id, content, created_at, is_read)
      VALUES (?, ?, ?, ?, 0)
    `).run(senderId, receiverId, content, now);

    // Create notification for receiver
    const senderName = db.prepare('SELECT name FROM users WHERE id = ?').get(senderId) as { name: string };
    db.prepare(`
      INSERT INTO notifications (user_id, type, title, content, link, is_read, created_at)
      VALUES (?, 'MENSAJE', ?, ?, 'comunicacion', 0, ?)
    `).run(receiverId, `Mensaje de ${senderName?.name || 'Usuario'}`, content, now);

    res.json({ message: 'Mensaje enviado correctamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al enviar mensaje' });
  }
});

// Notifications Endpoints
app.get('/api/notifications', (req, res) => {
  const { userId } = req.query;
  if (!userId) {
    return res.status(400).json({ error: 'ID de usuario requerido' });
  }
  try {
    const list = db.prepare(`
      SELECT id, type, title, content, link, is_read, created_at
      FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC LIMIT 20
    `).all(userId) as any[];
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener notificaciones' });
  }
});

app.post('/api/notifications/read', (req, res) => {
  const { notificationId, userId, all } = req.body;
  try {
    if (all && userId) {
      db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`).run(userId);
    } else if (notificationId) {
      db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ?`).run(notificationId);
    } else {
      return res.status(400).json({ error: 'Parámetros inválidos' });
    }
    res.json({ message: 'Estatus de lectura actualizado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar notificaciones' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
});
