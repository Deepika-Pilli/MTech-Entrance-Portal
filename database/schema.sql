CREATE DATABASE IF NOT EXISTS mtech_entrance_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mtech_entrance_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student','admin') NOT NULL DEFAULT 'student',
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS students (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  application_number VARCHAR(30) NOT NULL UNIQUE,
  date_of_birth DATE NULL,
  father_name VARCHAR(120) NULL,
  mother_name VARCHAR(120) NULL,
  gender VARCHAR(30) NULL,
  mobile VARCHAR(20) NULL,
  address TEXT NULL,
  state VARCHAR(80) NULL,
  district VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS courses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_code VARCHAR(20) NOT NULL UNIQUE,
  course_name VARCHAR(150) NOT NULL,
  duration VARCHAR(30) NOT NULL DEFAULT '2 Years',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS applications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id BIGINT UNSIGNED NOT NULL,
  course_id BIGINT UNSIGNED NOT NULL,
  qualification VARCHAR(100) NULL,
  college_name VARCHAR(150) NULL,
  university_name VARCHAR(150) NULL,
  branch VARCHAR(100) NULL,
  hall_ticket_number VARCHAR(60) NULL,
  passing_year VARCHAR(10) NULL,
  percentage_or_cgpa VARCHAR(20) NULL,
  present_address TEXT NULL,
  permanent_address TEXT NULL,
  status ENUM('Draft','Submitted','Under Verification','Approved','Rejected') NOT NULL DEFAULT 'Draft',
  submitted_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_app_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_app_course FOREIGN KEY (course_id) REFERENCES courses(id),
  INDEX idx_app_status (status),
  INDEX idx_app_student (student_id)
);

INSERT IGNORE INTO courses (course_code, course_name, duration) VALUES
('MTECH-CSE','M.Tech Computer Science and Engineering','2 Years'),
('MTECH-CIVIL','M.Tech Civil Engineering','2 Years'),
('MTECH-ECE','M.Tech Electronics and Communication Engineering','2 Years'),
('MTECH-MECH','M.Tech Mechanical Engineering','2 Years'),
('MTECH-EEE','M.Tech Electrical and Electronics Engineering','2 Years');
