
import { Router } from 'express';
import pool from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireAdmin);

// Application reports
router.get('/reports', async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = 10;
  const offset = (page - 1) * limit;
  const search = `%${String(req.query.search || '').trim()}%`;
  const courseId = req.query.courseId ? Number(req.query.courseId) : null;

  try {
    const [summary] = await pool.execute(
      `SELECT COUNT(*) AS totalApplications,
       SUM(CASE WHEN a.status = 'Submitted' THEN 1 ELSE 0 END) AS submittedApplications
       FROM applications a`
    );

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total FROM applications a
       JOIN students s ON s.id = a.student_id
       JOIN users u ON u.id = s.user_id
       WHERE (u.full_name LIKE ? OR u.email LIKE ? OR s.application_number LIKE ?)
       AND (? IS NULL OR a.course_id = ?)`,
      [search, search, search, courseId, courseId]
    );

    const [rows] = await pool.execute(
      `SELECT s.application_number AS applicationNumber,
       u.full_name AS fullName, u.email, s.mobile,
       c.course_name AS courseName, a.status,
       a.submitted_at AS submittedAt
       FROM applications a
       JOIN students s ON s.id = a.student_id
       JOIN users u ON u.id = s.user_id
       JOIN courses c ON c.id = a.course_id
       WHERE (u.full_name LIKE ? OR u.email LIKE ? OR s.application_number LIKE ?)
       AND (? IS NULL OR a.course_id = ?)
       ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
      [search, search, search, courseId, courseId, limit, offset]
    );

    res.json({
      summary: summary[0],
      total: Number(countRows[0].total),
      page,
      pageSize: limit,
      totalPages: Math.max(1, Math.ceil(Number(countRows[0].total) / limit)),
      applications: rows
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load reports.' });
  }
});

// View applicant details
router.get('/applications/:applicationNumber', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
        s.application_number AS applicationNumber,
        u.full_name AS fullName,
        u.email,
        s.date_of_birth AS dateOfBirth,
        s.father_name AS fatherName,
        s.mother_name AS motherName,
        s.gender,
        s.mobile,
        s.address,
        s.state,
        s.district,
        a.qualification,
        a.college_name AS collegeName,
        a.university_name AS universityName,
        a.branch,
        a.hall_ticket_number AS hallTicketNumber,
        a.passing_year AS passingYear,
        a.percentage_or_cgpa AS percentageOrCgpa,
        a.present_address AS presentAddress,
        a.permanent_address AS permanentAddress,
        c.course_code AS courseCode,
        c.course_name AS courseName,
        c.duration,
        a.status,
        a.submitted_at AS submittedAt
      FROM applications a
      JOIN students s ON s.id = a.student_id
      JOIN users u ON u.id = s.user_id
      JOIN courses c ON c.id = a.course_id
      WHERE s.application_number = ?
      LIMIT 1`,
      [req.params.applicationNumber]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load application details.' });
  }
});

// Get application status history
router.get('/applications/:applicationNumber/history', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
        h.old_status AS oldStatus,
        h.new_status AS newStatus,
        h.changed_at AS changedAt,
        u.full_name AS changedBy
       FROM application_status_history h
       JOIN applications a ON a.id = h.application_id
       JOIN students s ON s.id = a.student_id
       JOIN users u ON u.id = h.changed_by
       WHERE s.application_number = ?
       ORDER BY h.changed_at DESC, h.id DESC`,
      [req.params.applicationNumber]
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'Could not load application status history.'
    });
  }
});

// Update application verification status and record history
router.patch('/applications/:applicationNumber/status', async (req, res) => {
  const { status } = req.body;

  const allowedStatuses = [
    'Submitted',
    'Under Verification',
    'Approved',
    'Rejected'
  ];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      message: 'Invalid application status.'
    });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Find application and current status
    const [rows] = await connection.execute(
      `SELECT a.id, a.status
       FROM applications a
       JOIN students s ON s.id = a.student_id
       WHERE s.application_number = ?
       LIMIT 1
       FOR UPDATE`,
      [req.params.applicationNumber]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: 'Application not found.'
      });
    }

    const application = rows[0];
    const oldStatus = application.status;

    // Do not create duplicate history for unchanged status
    if (oldStatus === status) {
      await connection.rollback();
      return res.json({
        message: 'Application already has this status.',
        status,
        historyRecorded: false
      });
    }

    // Update application status
    await connection.execute(
      'UPDATE applications SET status = ? WHERE id = ?',
      [status, application.id]
    );

    // Record status change
    await connection.execute(
      `INSERT INTO application_status_history
       (application_id, old_status, new_status, changed_by)
       VALUES (?, ?, ?, ?)`,
      [application.id, oldStatus, status, req.user.id]
    );

    await connection.commit();

    res.json({
      message: 'Application status updated and history recorded successfully.',
      oldStatus,
      status,
      historyRecorded: true
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error(error);
    res.status(500).json({
      message: 'Could not update application status.'
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// Course management
router.get('/courses', async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, course_code AS courseCode, course_name AS courseName, duration, active FROM courses ORDER BY course_name'
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load courses.' });
  }
});

router.post('/courses', async (req, res) => {
  const { courseCode, courseName, duration } = req.body;

  if (!courseCode || !courseName) {
    return res.status(400).json({
      message: 'Course code and course name are required.'
    });
  }

  try {
    const [result] = await pool.execute(
      'INSERT INTO courses (course_code, course_name, duration) VALUES (?, ?, ?)',
      [courseCode, courseName, duration || '2 Years']
    );

    res.status(201).json({
      id: result.insertId,
      message: 'Course added.'
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({
      message: 'Course could not be added. Check whether the course code already exists.'
    });
  }
});

export default router;
