
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { sendRegistrationEmail } from '../email.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  const {
    fullName,
    email,
    password,
    dateOfBirth,
    fatherName,
    motherName,
    gender,
    mobile,
    address,
    state,
    district
  } = req.body;

  if (!fullName || !email || !password) {
    return res.status(400).json({
      message: 'Name, email and password are required.'
    });
  }

  if (password.length < 8) {
    return res.status(400).json({
      message: 'Password must contain at least 8 characters.'
    });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [existing] = await connection.execute(
      'SELECT id FROM users WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (existing.length) {
      await connection.rollback();
      return res.status(409).json({
        message: 'This email is already registered.'
      });
    }

    const hash = await bcrypt.hash(password, 12);

    const [userResult] = await connection.execute(
      'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, "student")',
      [fullName.trim(), email.toLowerCase().trim(), hash]
    );

    const applicationNumber =
      `MTECH${new Date().getFullYear()}${String(userResult.insertId).padStart(6, '0')}`;

    await connection.execute(
      `INSERT INTO students
       (user_id, application_number, date_of_birth, father_name,
        mother_name, gender, mobile, address, state, district)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userResult.insertId,
        applicationNumber,
        dateOfBirth || null,
        fatherName || null,
        motherName || null,
        gender || null,
        mobile || null,
        address || null,
        state || null,
        district || null
      ]
    );

    await connection.commit();

    let emailSent = false;

    try {
      emailSent = await sendRegistrationEmail(
        email,
        fullName,
        applicationNumber
      );
    } catch (mailError) {
      console.error('Registration email failed:', mailError.message);
    }

    res.status(201).json({
      message: 'Registration successful.',
      applicationNumber,
      emailSent
    });

  } catch (error) {
    await connection.rollback();
    console.error(error);

    res.status(500).json({
      message: 'Registration failed. Check server/database configuration.'
    });

  } finally {
    connection.release();
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: 'Email and password are required.'
    });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, full_name, email, password_hash, role, must_change_password FROM users WHERE email = ?',
      [email.toLowerCase().trim()]
    );

    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    const user = rows[0];

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role
      },
      mustChangePassword: Boolean(user.must_change_password)
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Login failed.' });
  }
});

router.post('/change-password', authenticate, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword || newPassword.length < 8) {
    return res.status(400).json({
      message: 'Enter current password and a new password of at least 8 characters.'
    });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT password_hash FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!rows.length || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
      return res.status(400).json({
        message: 'Current password is incorrect.'
      });
    }

    const hash = await bcrypt.hash(newPassword, 12);

    await pool.execute(
      'UPDATE users SET password_hash = ?, must_change_password = FALSE WHERE id = ?',
      [hash, req.user.id]
    );

    res.json({ message: 'Password changed successfully.' });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'Could not change password.'
    });
  }
});

export default router;
