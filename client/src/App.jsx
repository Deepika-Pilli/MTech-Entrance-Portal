
import { useEffect, useState } from 'react';
import { request, token } from './api';

const blankRegister = {
  fullName: '', email: '', password: '', dateOfBirth: '',
  fatherName: '', motherName: '', gender: '', mobile: '',
  address: '', state: '', district: ''
};

export default function App() {
  const [page, setPage] = useState(token() ? 'dashboard' : 'home');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('mtech_user') || 'null');
    } catch {
      return null;
    }
  });

  const [profile, setProfile] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    dateOfBirth: '', fatherName: '', motherName: '', gender: '',
    mobile: '', address: '', state: '', district: ''
  });

  const [courses, setCourses] = useState([]);
  const [application, setApplication] = useState(null);
  const [reports, setReports] = useState(null);
  const [reportPage, setReportPage] = useState(1);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [statusHistory, setStatusHistory] = useState([]);
  const [search, setSearch] = useState('');

  const [register, setRegister] = useState(blankRegister);
  const [login, setLogin] = useState({ email: '', password: '' });

  const [appForm, setAppForm] = useState({
    courseId: '', qualification: 'B.Tech', collegeName: '',
    universityName: '', branch: '', hallTicketNumber: '',
    passingYear: '', percentageOrCgpa: '',
    presentAddress: '', permanentAddress: ''
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '', newPassword: ''
  });

  const [courseForm, setCourseForm] = useState({
    courseCode: '', courseName: '', duration: '2 Years'
  });

  function flash(text, isError = false) {
    setMessage(isError ? '' : text);
    setError(isError ? text : '');
  }

  function logout() {
    localStorage.removeItem('mtech_token');
    localStorage.removeItem('mtech_user');
    setUser(null);
    setProfile(null);
    setSelectedApplication(null);
    setStatusHistory([]);
    setPage('home');
    flash('You have logged out.');
  }

  async function loadDashboard() {
    try {
      const p = await request('/student/profile');
      const c = await request('/student/courses');
      const a = await request('/student/my-application');

      setProfile(p);
      setCourses(c);
      setApplication(a);
      setPage('dashboard');
    } catch (e) {
      flash(e.message, true);
    }
  }

  function startEditingProfile() {
    setProfileForm({
      dateOfBirth: profile?.dateOfBirth
        ? String(profile.dateOfBirth).slice(0, 10)
        : '',
      fatherName: profile?.fatherName || '',
      motherName: profile?.motherName || '',
      gender: profile?.gender || '',
      mobile: profile?.mobile || '',
      address: profile?.address || '',
      state: profile?.state || '',
      district: profile?.district || ''
    });
    setIsEditingProfile(true);
    flash('');
  }

  async function savePersonalDetails(e) {
    e.preventDefault();
    flash('');

    try {
      const result = await request('/student/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm)
      });

      setIsEditingProfile(false);
      await loadDashboard();
      flash(result.message || 'Personal details updated successfully.');
    } catch (e) {
      flash(e.message, true);
    }
  }

  useEffect(() => {
  if (token() && user?.role === 'student') {
    loadDashboard();
  }

  if (token() && user?.role === 'admin') {
    setPage('reports');
    loadReports(1);
  }
}, []);

  async function submitRegistration(e) {
    e.preventDefault();
    flash('');

    try {
      const result = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(register)
      });

      flash(`Registration successful. Your Application Number is ${result.applicationNumber}. You can now log in.`);
      setRegister(blankRegister);
      setPage('login');
    } catch (e) {
      flash(e.message, true);
    }
  }

  async function submitLogin(e) {
    e.preventDefault();
    flash('');

    try {
      const result = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(login)
      });

      localStorage.setItem('mtech_token', result.token);
      localStorage.setItem('mtech_user', JSON.stringify(result.user));

      setUser(result.user);
      setLogin({ email: '', password: '' });

      if (result.user.role === 'admin') {
        setPage('reports');
        await loadReports();
      } else {
        await loadDashboard();
      }
    } catch (e) {
      flash(e.message, true);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    flash('');

    try {
      const result = await request('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(passwordForm)
      });

      setPasswordForm({ currentPassword: '', newPassword: '' });
      flash(result.message);
    } catch (e) {
      flash(e.message, true);
    }
  }

  async function submitApplication(e) {
    e.preventDefault();
    flash('');

    try {
      const result = await request('/student/application', {
        method: 'POST',
        body: JSON.stringify(appForm)
      });

      flash(result.message);
      await loadDashboard();
    } catch (e) {
      flash(e.message, true);
    }
  }

  async function loadReports(pageNumber = reportPage) {
    try {
      const data = await request(
        `/admin/reports?page=${pageNumber}&search=${encodeURIComponent(search)}`
      );

      setReports(data);
      setReportPage(pageNumber);
    } catch (e) {
      flash(e.message, true);
    }
  }

  // View applicant details and status history
  async function viewApplication(applicationNumber) {
    try {
      const encodedNumber = encodeURIComponent(applicationNumber);

      const [data, history] = await Promise.all([
        request(`/admin/applications/${encodedNumber}`),
        request(`/admin/applications/${encodedNumber}/history`)
      ]);

      setSelectedApplication(data);
      setStatusHistory(history);
      setPage('applicationDetails');
    } catch (e) {
      flash(e.message, true);
    }
  }

  // Update application status
  async function updateApplicationStatus() {
    if (!selectedApplication) return;

    try {
      const result = await request(
        `/admin/applications/${encodeURIComponent(selectedApplication.applicationNumber)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: selectedApplication.status })
        }
      );

      flash(result.message);
      await loadReports();
      await viewApplication(selectedApplication.applicationNumber);
    } catch (e) {
      flash(e.message, true);
    }
  }

  async function addCourse(e) {
    e.preventDefault();
    flash('');

    try {
      await request('/admin/courses', {
        method: 'POST',
        body: JSON.stringify(courseForm)
      });

      setCourseForm({
        courseCode: '', courseName: '', duration: '2 Years'
      });

      flash('Course added successfully.');
    } catch (e) {
      flash(e.message, true);
    }
  }

  const isAdmin = user?.role === 'admin';

  return (
    <div className="shell">
      <header className="topbar">
        <button className="brand" onClick={() => setPage('home')}>
          M.Tech Entrance Portal
        </button>

        <nav>
          {!token() ? (
            <>
              <button onClick={() => setPage('register')}>
                New Registration
              </button>
              <button className="primary small" onClick={() => setPage('login')}>
                Login
              </button>
            </>
          ) : (
            <>
              <button onClick={() => isAdmin ? setPage('reports') : loadDashboard()}>
                {isAdmin ? 'Reports' : 'Dashboard'}
              </button>
              <button onClick={() => setPage('password')}>
                Change Password
              </button>
              <button onClick={logout}>Logout</button>
            </>
          )}
        </nav>
      </header>

      <main>
        {(message || error) && (
          <div className={error ? 'alert error' : 'alert'}>
            {error || message}
          </div>
        )}

        {page === 'home' && (
          <section className="hero card">
            <p className="eyebrow">ONLINE ADMISSIONS PORTAL</p>
            <h1>M.Tech Entrance Examination</h1>
            <p>
              Welcome to the M.Tech admission portal. Register your account,
              complete your application and track your submission status
              through one convenient platform.
            </p>

            <div className="actions">
              <button className="primary" onClick={() => setPage('register')}>
                New Registration
              </button>
              <button onClick={() => setPage('login')}>
                Applicant Login
              </button>
            </div>
          </section>
        )}

        {page === 'register' && (
          <section className="card form-card">
            <p className="eyebrow">APPLICANT ACCOUNT</p>
            <h2>Student Registration</h2>
            <p className="muted">
              Create your account to begin the M.Tech application process.
            </p>

            <form onSubmit={submitRegistration} className="form-grid">
              <Field label="Full name *" value={register.fullName}
                onChange={v => setRegister({ ...register, fullName: v })}
                required />

              <Field label="Email *" type="email" value={register.email}
                onChange={v => setRegister({ ...register, email: v })}
                required />

              <Field label="Password (minimum 8 characters) *"
                type="password" value={register.password}
                onChange={v => setRegister({ ...register, password: v })}
                required />

              <Field label="Date of birth" type="date"
                value={register.dateOfBirth}
                onChange={v => setRegister({ ...register, dateOfBirth: v })} />

              <Field label="Father's name" value={register.fatherName}
                onChange={v => setRegister({ ...register, fatherName: v })} />

              <Field label="Mother's name" value={register.motherName}
                onChange={v => setRegister({ ...register, motherName: v })} />

              <label>
                Gender
                <select value={register.gender}
                  onChange={e => setRegister({ ...register, gender: e.target.value })}>
                  <option value="">Select gender</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </label>

              <Field label="Mobile number" value={register.mobile}
                onChange={v => setRegister({ ...register, mobile: v })} />

              <Field label="State" value={register.state}
                onChange={v => setRegister({ ...register, state: v })} />

              <Field label="District" value={register.district}
                onChange={v => setRegister({ ...register, district: v })} />

              <label className="full">
                Address
                <textarea value={register.address}
                  onChange={e => setRegister({
                    ...register, address: e.target.value
                  })} />
              </label>

              <button className="primary full" type="submit">
                Submit Registration
              </button>
            </form>
          </section>
        )}

        {page === 'login' && (
          <section className="card form-card narrow">
            <p className="eyebrow">SECURE ACCESS</p>
            <h2>Applicant Login</h2>
            <p className="muted">
              Sign in using your registered email and password.
            </p>

            <form onSubmit={submitLogin}>
              <Field label="Email" type="email" value={login.email}
                onChange={v => setLogin({ ...login, email: v })}
                required />

              <Field label="Password" type="password" value={login.password}
                onChange={v => setLogin({ ...login, password: v })}
                required />

              <button className="primary full" type="submit">
                Login
              </button>
            </form>
          </section>
        )}

        {page === 'dashboard' && (
          <>
            <section className="card dashboard-welcome">
              <div className="between dashboard-heading">
                <div>
                  <p className="eyebrow">STUDENT DASHBOARD</p>
                  <h2>Welcome, {profile?.fullName || user?.fullName}</h2>
                  <p className="muted">
                    Manage your M.Tech entrance application from here.
                  </p>
                </div>
                <span className="dashboard-tag">Applicant Portal</span>
              </div>

              <div className="application-reference">
                <div>
                  <span>APPLICATION NUMBER</span>
                  <strong>
                    {profile?.applicationNumber || 'Loading...'}
                  </strong>
                </div>
                <div className="reference-icon">M</div>
              </div>
            </section>

            <section className="card">
              <div className="between">
                <div className="section-heading">
                  <p className="eyebrow">ACCOUNT INFORMATION</p>
                  <h2>Personal Details</h2>
                  <p className="muted">
                    View and update the personal details in your registration.
                  </p>
                </div>
                {!isEditingProfile && (
                  <button type="button" onClick={startEditingProfile}>
                    Edit Details
                  </button>
                )}
              </div>

              {isEditingProfile ? (
                <form onSubmit={savePersonalDetails} className="form-grid">
                  <Field
                    label="Date of birth"
                    type="date"
                    value={profileForm.dateOfBirth}
                    onChange={v => setProfileForm({ ...profileForm, dateOfBirth: v })}
                  />
                  <Field
                    label="Father's name"
                    value={profileForm.fatherName}
                    onChange={v => setProfileForm({ ...profileForm, fatherName: v })}
                  />
                  <Field
                    label="Mother's name"
                    value={profileForm.motherName}
                    onChange={v => setProfileForm({ ...profileForm, motherName: v })}
                  />
                  <label>
                    Gender
                    <select
                      value={profileForm.gender}
                      onChange={e => setProfileForm({ ...profileForm, gender: e.target.value })}
                    >
                      <option value="">Select gender</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </label>
                  <Field
                    label="Mobile number"
                    value={profileForm.mobile}
                    onChange={v => setProfileForm({ ...profileForm, mobile: v })}
                  />
                  <Field
                    label="State"
                    value={profileForm.state}
                    onChange={v => setProfileForm({ ...profileForm, state: v })}
                  />
                  <Field
                    label="District"
                    value={profileForm.district}
                    onChange={v => setProfileForm({ ...profileForm, district: v })}
                  />
                  <label className="full">
                    Address
                    <textarea
                      value={profileForm.address}
                      onChange={e => setProfileForm({ ...profileForm, address: e.target.value })}
                    />
                  </label>
                  <div className="actions full">
                    <button className="primary" type="submit">Save Changes</button>
                    <button type="button" onClick={() => setIsEditingProfile(false)}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="info-grid">
                  <Info label="Full name" value={profile?.fullName} />
                  <Info label="Email address" value={profile?.email} />
                  <Info label="Mobile number" value={profile?.mobile} />
                  <Info
                    label="Date of birth"
                    value={profile?.dateOfBirth
                      ? String(profile.dateOfBirth).slice(0, 10)
                      : '—'}
                  />
                  <Info label="Father's name" value={profile?.fatherName} />
                  <Info label="Mother's name" value={profile?.motherName} />
                  <Info label="Gender" value={profile?.gender} />
                  <Info label="State" value={profile?.state} />
                  <Info label="District" value={profile?.district} />
                  <Info label="Address" value={profile?.address} />
                </div>
              )}
            </section>

            <section className="card">
              <div className="section-heading">
                <p className="eyebrow">APPLICATION PROGRESS</p>
                <h2>Admission Process</h2>
              </div>

              <div className="progress-steps">
                <div className="progress-step completed">
                  <span className="step-number">1</span>
                  <div>
                    <strong>Registration</strong>
                    <small>Account created</small>
                  </div>
                </div>

                <div className="progress-line"></div>

                <div className={`progress-step ${application ? 'completed' : 'current'}`}>
                  <span className="step-number">2</span>
                  <div>
                    <strong>Application</strong>
                    <small>{application ? 'Details submitted' : 'Complete details'}</small>
                  </div>
                </div>

                <div className="progress-line"></div>

                <div className={`progress-step ${application ? 'completed' : ''}`}>
                  <span className="step-number">3</span>
                  <div>
                    <strong>Submission</strong>
                    <small>{application ? 'Submitted' : 'Awaiting submission'}</small>
                  </div>
                </div>
              </div>
            </section>

            {!application ? (
              <section className="card form-card">
                <p className="eyebrow">M.TECH ADMISSION</p>
                <h2>Entrance Application Form</h2>
                <p className="muted">
                  Complete your academic and course information to submit
                  your application.
                </p>

                <form onSubmit={submitApplication} className="form-grid">
                  <label className="full form-section-label">
                    Academic and Course Details
                  </label>

                  <label className="full">
                    M.Tech course *
                    <select required value={appForm.courseId}
                      onChange={e => setAppForm({
                        ...appForm, courseId: e.target.value
                      })}>
                      <option value="">Select course</option>
                      {courses.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.courseName}
                        </option>
                      ))}
                    </select>
                  </label>

                  <Field label="Qualification" value={appForm.qualification}
                    onChange={v => setAppForm({ ...appForm, qualification: v })} />

                  <Field label="B.Tech college name" value={appForm.collegeName}
                    onChange={v => setAppForm({ ...appForm, collegeName: v })} />

                  <Field label="University name" value={appForm.universityName}
                    onChange={v => setAppForm({ ...appForm, universityName: v })} />

                  <Field label="B.Tech branch" value={appForm.branch}
                    onChange={v => setAppForm({ ...appForm, branch: v })} />

                  <Field label="Hall ticket number" value={appForm.hallTicketNumber}
                    onChange={v => setAppForm({ ...appForm, hallTicketNumber: v })} />

                  <Field label="Year of passing" value={appForm.passingYear}
                    onChange={v => setAppForm({ ...appForm, passingYear: v })} />

                  <Field label="Percentage / CGPA" value={appForm.percentageOrCgpa}
                    onChange={v => setAppForm({
                      ...appForm, percentageOrCgpa: v
                    })} />

                  <label className="full form-section-label">
                    Address Details
                  </label>

                  <label>
                    Present address
                    <textarea value={appForm.presentAddress}
                      onChange={e => setAppForm({
                        ...appForm, presentAddress: e.target.value
                      })} />
                  </label>

                  <label>
                    Permanent address
                    <textarea value={appForm.permanentAddress}
                      onChange={e => setAppForm({
                        ...appForm, permanentAddress: e.target.value
                      })} />
                  </label>

                  <button className="primary full" type="submit">
                    Submit M.Tech Application
                  </button>
                </form>
              </section>
            ) : (
              <section className="card submitted-card">
                <div className="between">
                  <div>
                    <p className="eyebrow">APPLICATION CONFIRMATION</p>
                    <h2>
                      {application.status === 'Approved'
                        ? 'Application Approved'
                        : application.status === 'Rejected'
                          ? 'Application Rejected'
                          : application.status === 'Under Verification'
                            ? 'Application Under Verification'
                            : 'Application Submitted'}
                    </h2>
                  </div>
                  <span className="status">{application.status}</span>
                </div>

                <div className="submitted-course">
                  <span>SELECTED M.TECH PROGRAMME</span>
                  <strong>{application.courseName}</strong>
                </div>

                <p className="muted">
                  {application.status === 'Approved'
                    ? 'Your application has been approved.'
                    : application.status === 'Rejected'
                      ? 'Your application has been rejected. Please contact the admission office.'
                      : application.status === 'Under Verification'
                        ? 'Your application is currently under verification. Please check for updates.'
                        : 'Your application has been submitted and is awaiting verification.'}
                </p>
              </section>
            )}
          </>
        )}

        {page === 'password' && (
          <section className="card form-card narrow">
            <p className="eyebrow">ACCOUNT SECURITY</p>
            <h2>Change Password</h2>

            <form onSubmit={changePassword}>
              <Field label="Current password" type="password"
                value={passwordForm.currentPassword}
                onChange={v => setPasswordForm({
                  ...passwordForm, currentPassword: v
                })}
                required />

              <Field label="New password (minimum 8 characters)"
                type="password" value={passwordForm.newPassword}
                onChange={v => setPasswordForm({
                  ...passwordForm, newPassword: v
                })}
                required />

              <button className="primary full" type="submit">
                Update Password
              </button>
            </form>
          </section>
        )}

        {page === 'reports' && isAdmin && (
          <section className="card">
            <div className="between">
              <div>
                <p className="eyebrow">ADMIN MODULE</p>
                <h2>Application Reports</h2>
              </div>
              <button onClick={() => loadReports(1)}>Refresh</button>
            </div>

            <div className="stats">
              <div>
                <strong>{reports?.summary?.totalApplications ?? 0}</strong>
                <span>Total applications</span>
              </div>
              <div>
                <strong>{reports?.summary?.submittedApplications ?? 0}</strong>
                <span>Submitted</span>
              </div>
            </div>

            <div className="search-row">
              <input
                placeholder="Search name, email or application number"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <button className="primary" onClick={() => loadReports(1)}>
                Search
              </button>
            </div>

            <div className="records">
              {reports?.applications?.map(a => (
                <article
                  className="record clickable-record"
                  key={a.applicationNumber}
                  onClick={() => viewApplication(a.applicationNumber)}
                >
                  <div>
                    <b>{a.fullName}</b>
                    <small>{a.applicationNumber} · {a.email}</small>
                    <small>{a.courseName} · {a.mobile || 'No mobile'}</small>
                  </div>
                  <span className="status">{a.status}</span>
                </article>
              ))}
            </div>

            <div className="between pagination">
              <span>
                Page {reports?.page || 1} of {reports?.totalPages || 1}
                {' · '}{reports?.total || 0} records
              </span>
              <div>
                <button disabled={!reports || reportPage <= 1}
                  onClick={() => loadReports(reportPage - 1)}>
                  Previous
                </button>
                {' '}
                <button disabled={!reports || reportPage >= reports.totalPages}
                  onClick={() => loadReports(reportPage + 1)}>
                  Next
                </button>
              </div>
            </div>
          </section>
        )}

        {page === 'applicationDetails' && isAdmin && (
          <section className="card">
            <div className="between">
              <div>
                <p className="eyebrow">ADMIN MODULE</p>
                <h2>Application Details</h2>
                <p className="muted">Complete information submitted by the applicant.</p>
              </div>
              <button onClick={() => setPage('reports')}>Back to Reports</button>
            </div>

            {!selectedApplication ? (
              <p className="muted">Loading application details...</p>
            ) : (
              <div className="info-grid">
                {Object.entries(selectedApplication).map(([key, value]) => (
                  <Info
                    key={key}
                    label={key
                      .replace(/([A-Z])/g, ' $1')
                      .replace(/^./, character => character.toUpperCase())}
                    value={
                      value === null || value === undefined || value === ''
                        ? '—'
                        : ['dateOfBirth', 'submittedAt'].includes(key)
                          ? new Date(value).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              timeZone: 'Asia/Kolkata'
                            })
                          : typeof value === 'object'
                            ? JSON.stringify(value)
                            : String(value)
                    }
                  />
                ))}
              </div>
            )}

            {selectedApplication && (
              <div className="status-update-panel">
                <h3>Application Verification</h3>
                <label>
                  Update application status
                  <select
                    value={selectedApplication.status || 'Submitted'}
                    onChange={e =>
                      setSelectedApplication({
                        ...selectedApplication,
                        status: e.target.value
                      })
                    }
                  >
                    <option value="Submitted">Submitted</option>
                    <option value="Under Verification">Under Verification</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </label>
                <button
                  className="primary"
                  type="button"
                  onClick={updateApplicationStatus}
                >
                  Update Status
                </button>
              </div>
            )}

            {/* Application Status History */}
            <div className="status-history-panel">
              <h3>Application Status History</h3>

              {statusHistory.length === 0 ? (
                <p className="muted">
                  No status changes recorded yet.
                </p>
              ) : (
                <div className="records">
                  {statusHistory.map((item, index) => (
                    <article className="record" key={index}>
                      <div>
                        <b>
                          {item.oldStatus || 'Initial'} → {item.newStatus}
                        </b>

                        <small>
                          Updated by: {item.changedBy}
                        </small>

                        <small>
                          {new Date(item.changedAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                            timeZone: 'Asia/Kolkata'
                          })}
                        </small>
                      </div>

                      <span className="status">{item.newStatus}</span>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {page === 'courses' && isAdmin && (
          <section className="card form-card">
            <p className="eyebrow">COURSE MANAGEMENT</p>
            <h2>Add M.Tech Course</h2>

            <form onSubmit={addCourse}>
              <Field label="Course code" value={courseForm.courseCode}
                onChange={v => setCourseForm({
                  ...courseForm, courseCode: v
                })}
                required />

              <Field label="Course name" value={courseForm.courseName}
                onChange={v => setCourseForm({
                  ...courseForm, courseName: v
                })}
                required />

              <Field label="Duration" value={courseForm.duration}
                onChange={v => setCourseForm({
                  ...courseForm, duration: v
                })} />

              <button className="primary full">Add Course</button>
            </form>
          </section>
        )}

        {isAdmin && token() && (
          <div className="admin-shortcuts">
            <button onClick={() => setPage('reports')}>Reports</button>
            <button onClick={() => setPage('courses')}>Course Management</button>
          </div>
        )}
      </main>

      <footer>
        M.Tech Entrance Examination Portal · Local Development Build
      </footer>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', required = false }) {
  return (
    <label>
      {label}
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        required={required}
      />
    </label>
  );
}

function Info({ label, value }) {
  return (
    <div className="info">
      <span>{label}</span>
      <b>{value || '—'}</b>
    </div>
  );
}
