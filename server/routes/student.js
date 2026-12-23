
import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

// Get student profile
router.get('/profile', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT u.full_name AS fullName, u.email,
       s.application_number AS applicationNumber,
       s.date_of_birth AS dateOfBirth,
       s.father_name AS fatherName,
       s.mother_name AS motherName,
       s.gender, s.mobile, s.address, s.state, s.district
       FROM users u
       JOIN students s ON s.user_id = u.id
       WHERE u.id = ?`,
      [req.user.id]
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'Student profile not found.' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load profile.' });
  }
});

// Update student personal details
router.put('/profile', async (req, res) => {
  const {
    dateOfBirth,
    fatherName,
    motherName,
    gender,
    mobile,
    address,
    state,
    district
  } = req.body;

  const allowedGenders = ['Male', 'Female', 'Other', 'Prefer not to say'];

  if (gender && !allowedGenders.includes(gender)) {
    return res.status(400).json({ message: 'Please select a valid gender.' });
  }

  try {
    const [result] = await pool.execute(
      `UPDATE students
       SET date_of_birth = ?,
           father_name = ?,
           mother_name = ?,
           gender = ?,
           mobile = ?,
           address = ?,
           state = ?,
           district = ?
       WHERE user_id = ?`,
      [
        dateOfBirth || null,
        fatherName?.trim() || null,
        motherName?.trim() || null,
        gender || null,
        mobile?.trim() || null,
        address?.trim() || null,
        state?.trim() || null,
        district?.trim() || null,
        req.user.id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Student profile not found.' });
    }

    res.json({ message: 'Personal details updated successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not update personal details.' });
  }
});

// Get available M.Tech courses
router.get('/courses', async (_req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, course_code AS courseCode,
       course_name AS courseName, duration
       FROM courses
       WHERE active = TRUE
       ORDER BY course_name`
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load courses.' });
  }
});

// Submit M.Tech application
router.post('/application', async (req, res) => {
  const {
    courseId,
    qualification,
    collegeName,
    universityName,
    branch,
    hallTicketNumber,
    passingYear,
    percentageOrCgpa,
    presentAddress,
    permanentAddress
  } = req.body;

  if (!courseId) {
    return res.status(400).json({ message: 'Please select an M.Tech course.' });
  }

  try {
    const [students] = await pool.execute(
      'SELECT id FROM students WHERE user_id = ?',
      [req.user.id]
    );

    if (!students.length) {
      return res.status(404).json({ message: 'Student profile not found.' });
    }

    const [course] = await pool.execute(
      'SELECT id FROM courses WHERE id = ? AND active = TRUE',
      [courseId]
    );

    if (!course.length) {
      return res.status(400).json({ message: 'Selected course is not available.' });
    }

    const [existing] = await pool.execute(
      'SELECT id FROM applications WHERE student_id = ?',
      [students[0].id]
    );

    if (existing.length) {
      return res.status(409).json({
        message: 'An application already exists. Contact admin for corrections.'
      });
    }

    await pool.execute(
      `INSERT INTO applications
       (student_id, course_id, qualification, college_name,
        university_name, branch, hall_ticket_number, passing_year,
        percentage_or_cgpa, present_address, permanent_address,
        status, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', NOW())`,
      [
        students[0].id,
        courseId,
        qualification || null,
        collegeName || null,
        universityName || null,
        branch || null,
        hallTicketNumber || null,
        passingYear || null,
        percentageOrCgpa || null,
        presentAddress || null,
        permanentAddress || null
      ]
    );

    res.status(201).json({
      message: 'M.Tech application submitted successfully.'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Application submission failed.' });
  }
});

// Get student's application and current status
router.get('/my-application', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT a.id, a.qualification,
       a.college_name AS collegeName,
       a.university_name AS universityName,
       a.branch,
       a.hall_ticket_number AS hallTicketNumber,
       a.passing_year AS passingYear,
       a.percentage_or_cgpa AS percentageOrCgpa,
       a.status,
       a.submitted_at AS submittedAt,
       c.course_name AS courseName
       FROM applications a
       JOIN students s ON s.id = a.student_id
       JOIN courses c ON c.id = a.course_id
       WHERE s.user_id = ?
       ORDER BY a.id DESC
       LIMIT 1`,
      [req.user.id]
    );

    res.json(rows[0] || null);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Could not load application.' });
  }
});

export default router;
