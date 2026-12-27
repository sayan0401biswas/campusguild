
import { useEffect, useState } from "react";
import "./App.css";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import { auth, db } from "./firebase";

const ADMIN_UID = "tGADYRCuKubiipjHhNS9Lzq7y1S2";

const buttonStyle = {
  padding: "11px 17px",
  border: "1px solid #555",
  background: "#191919",
  color: "#fff",
  cursor: "pointer",
  borderRadius: "4px",
  margin: "5px",
};

const inputStyle = {
  width: "100%",
  padding: "14px",
  background: "#191919",
  color: "#fff",
  border: "1px solid #444",
  borderRadius: "4px",
  marginBottom: "12px",
};

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const [applications, setApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [applicationForm, setApplicationForm] = useState({
    name: "",
    college: "",
    year: "",
    role: "",
    reason: "",
  });

  const isAdmin = user?.uid === ADMIN_UID;
  const hasApplied = !isAdmin && applications.length > 0;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loadStudentApplications = async (uid) => {
    if (!uid || uid === ADMIN_UID) return;

    setLoadingApplications(true);
    setDashboardError("");

    try {
      const studentQuery = query(
        collection(db, "applications"),
        where("uid", "==", uid)
      );

      const snapshot = await getDocs(studentQuery);

      setApplications(
        snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );
    } catch (err) {
      console.error("Student application error:", err);
      setDashboardError("Could not load your application status.");
    } finally {
      setLoadingApplications(false);
    }
  };

  const loadAdminApplications = async () => {
    if (!isAdmin) return;

    setLoadingApplications(true);
    setDashboardError("");

    try {
      const snapshot = await getDocs(collection(db, "applications"));

      setApplications(
        snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );
    } catch (err) {
      console.error("Admin loading error:", err);
      setDashboardError("Could not load applications.");
    } finally {
      setLoadingApplications(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setApplications([]);
      return;
    }

    if (user.uid === ADMIN_UID) {
      loadAdminApplications();
    } else {
      loadStudentApplications(user.uid);
    }
  }, [user]);

  const handleAuth = async (event) => {
    event.preventDefault();
    setBusy(true);
    setAuthError("");
    setAuthMessage("");

    try {
      if (mode === "register") {
        if (password.length < 6) {
          throw new Error("Password must contain at least 6 characters.");
        }

        await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        setAuthMessage("Account created successfully. You can now apply.");
        setPassword("");
      } else {
        await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        setPassword("");
      }
    } catch (err) {
      console.error("Authentication error:", err);
      setAuthError(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setApplications([]);
    setAuthMessage("");
    setAuthError("");
    window.location.hash = "home";
  };

  const handleApplicationSubmit = async (event) => {
    event.preventDefault();

    if (!user || isAdmin) {
      setDashboardError("Please sign in with a student account first.");
      return;
    }

    setBusy(true);
    setDashboardError("");
    setAuthMessage("");

    try {
      const existingQuery = query(
        collection(db, "applications"),
        where("uid", "==", user.uid)
      );

      const existingSnapshot = await getDocs(existingQuery);

      if (!existingSnapshot.empty) {
        setAuthMessage(
          "You have already submitted an application. Multiple applications are not allowed."
        );
        await loadStudentApplications(user.uid);
        return;
      }

      const application = {
        uid: user.uid,
        name: applicationForm.name.trim(),
        email: user.email,
        college: applicationForm.college.trim(),
        year: applicationForm.year,
        role: applicationForm.role,
        reason: applicationForm.reason.trim(),
      };

      await addDoc(collection(db, "applications"), application);

      setAuthMessage("Your application has been submitted successfully!");

      setApplicationForm({
        name: "",
        college: "",
        year: "",
        role: "",
        reason: "",
      });

      await loadStudentApplications(user.uid);
    } catch (err) {
      console.error("Application submission error:", err);
      setDashboardError(
        "Application could not be submitted. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async (applicationId, status) => {
    if (!isAdmin) return;

    setDashboardError("");

    try {
      await updateDoc(doc(db, "applications", applicationId), {
        status,
      });

      setApplications((previous) =>
        previous.map((item) =>
          item.id === applicationId ? { ...item, status } : item
        )
      );
    } catch (err) {
      console.error("Status update error:", err);
      setDashboardError("Could not update application status.");
    }
  };

  // DELETE APPLICATION - ADMIN ONLY
  const deleteApplication = async (applicationId) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this application?"
    );

    if (!confirmed) return;

    setDashboardError("");

    try {
      await deleteDoc(doc(db, "applications", applicationId));

      setApplications((previous) =>
        previous.filter((app) => app.id !== applicationId)
      );

      setAuthMessage("Application deleted successfully.");
    } catch (err) {
      console.error("Delete error:", err);
      setDashboardError("Could not delete application.");
    }
  };

  const filteredApplications = applications.filter((app) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (app.name || "").toLowerCase().includes(search) ||
      (app.email || "").toLowerCase().includes(search) ||
      (app.college || "").toLowerCase().includes(search);

    const status = app.status || "Pending";

    const matchesStatus =
      statusFilter === "All" || statusFilter === status;

    return matchesSearch && matchesStatus;
  });

  const pending = applications.filter(
    (app) => !app.status || app.status === "Pending"
  ).length;

  const approved = applications.filter(
    (app) => app.status === "Approved"
  ).length;

  const rejected = applications.filter(
    (app) => app.status === "Rejected"
  ).length;

  return (
    <main>
      <nav className="navbar">
        <a href="#home" className="logo">
          CAMPUS<span>GUILD.</span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#programs">Programs</a>
          <a href="#opportunities">Opportunities</a>
          <a href="#faq">FAQs</a>
        </div>

        <a href="#portal" className="nav-button">
          {user ? "MY PORTAL ↗" : "STUDENT LOGIN ↗"}
        </a>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <div className="eyebrow">
            <span className="dot"></span>
            THE FUTURE IS STUDENT-POWERED
          </div>

          <h1>
            THINK BIGGER.
            <br />
            GO <span>BEYOND.</span>
            <br />
            BUILD TOGETHER.
          </h1>

          <p>
            More than a student network. A space to discover opportunities,
            develop leadership and connect with ambitious minds across India.
          </p>

          <div className="hero-actions">
            <a href="#portal" className="primary-button">
              EXPLORE THE GUILD ↗
            </a>
            <a href="#about" className="secondary-button">
              DISCOVER OUR STORY ↓
            </a>
          </div>

          <div className="hero-note">
            INDEPENDENT STUDENT-LED NETWORK
          </div>
        </div>

        <div className="hero-side">
          <div className="circle-art">
            <span>CG.</span>
          </div>
          <p>CONNECT / CREATE / CONTRIBUTE</p>
        </div>

        <div className="hero-bottom">
          <span>STUDENT COMMUNITY</span>
          <span>LEADERSHIP & OPPORTUNITIES</span>
          <span>INDIA / 2026</span>
        </div>
      </section>

      <section className="intro-strip">
        <span>NOT JUST A MEMBER.</span>
        <span>NOT JUST A REPRESENTATIVE.</span>
        <strong>BE PART OF THE GUILD.</strong>
      </section>

      <section className="section about" id="about">
        <div className="section-label">01 / ABOUT CAMPUSGUILD</div>

        <div className="about-grid">
          <h2>
            A NEW WAY
            <br />
            TO <span>CONNECT.</span>
          </h2>

          <div>
            <p>
              CampusGuild is an emerging student-led initiative built around
              one belief: students can create opportunities instead of waiting
              for them.
            </p>

            <p>
              We aim to connect campuses, encourage collaboration and help
              students turn their ideas into meaningful experiences.
            </p>

            <a href="#programs" className="text-link">
              EXPLORE OUR PROGRAMS ↗
            </a>
          </div>
        </div>
      </section>

      <section className="section vision">
        <div className="section-label">02 / OUR VISION</div>

        <h2>
          ONE NETWORK.
          <br />
          <span>ENDLESS POSSIBILITIES.</span>
        </h2>

        <p>
          Bringing together students, ideas and opportunities to build a
          stronger campus ecosystem.
        </p>

        <div className="vision-grid">
          {[
            ["01", "CONNECT", "Bring students and campus communities closer."],
            ["02", "COLLABORATE", "Turn shared ideas into meaningful initiatives."],
            ["03", "CREATE", "Build experiences, projects and new possibilities."],
          ].map(([number, title, description]) => (
            <div key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section programs" id="programs">
        <div className="section-label">03 / BECOME PART OF SOMETHING</div>

        <div className="section-heading">
          <h2>
            FIND YOUR
            <br />
            <span>PLACE IN THE GUILD.</span>
          </h2>

          <p>
            Different ways to contribute, collaborate and grow with the
            CampusGuild community.
          </p>
        </div>

        <div className="program-grid">
          {[
            ["01", "Campus Representative", "LEADERSHIP"],
            ["02", "Community Builder", "COMMUNITY"],
            ["03", "Student Collaborator", "COLLABORATION"],
          ].map(([number, title, tag]) => (
            <article className="program-card" key={number}>
              <div className="program-top">
                <span>{number}</span>
                <span className="program-tag">{tag}</span>
              </div>

              <h3>{title}</h3>
              <p>Contribute, collaborate and grow with CampusGuild.</p>
              <a href="#portal">LEARN MORE ↗</a>
            </article>
          ))}
        </div>
      </section>

      <section className="section opportunities" id="opportunities">
        <div className="section-label">04 / EXPLORE OPPORTUNITIES</div>

        <h2>
          YOUR NEXT
          <br />
          <span>CHAPTER STARTS HERE.</span>
        </h2>

        <div className="opportunity-grid">
          {["Competitions", "Projects", "Networking"].map((title, index) => (
            <article className="opportunity-card" key={title}>
              <span>0{index + 1} / OPPORTUNITY</span>
              <h3>{title}</h3>
              <p>Discover new opportunities and build your experience.</p>
              <a href="#portal">EXPLORE ↗</a>
            </article>
          ))}
        </div>
      </section>

      <section className="section leadership">
        <div className="section-label">05 / THE GUILD NETWORK</div>

        <h2>
          LEAD FROM
          <br />
          <span>WHERE YOU ARE.</span>
        </h2>

        <p>
          A proposed leadership structure designed to connect student
          communities across different campuses.
        </p>

        <div className="leadership-list">
          {[
            ["01", "National Core Team", "Strategy & coordination"],
            ["02", "State Leads", "Regional coordination"],
            ["03", "Campus Leads", "College-level leadership"],
            ["04", "Campus Representatives", "Community building"],
          ].map(([number, title, description]) => (
            <div key={number}>
              <span>{number}</span>
              <strong>{title}</strong>
              <small>{description}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="section faq" id="faq">
        <div className="section-label">06 / GOT QUESTIONS?</div>

        <div className="faq-grid">
          <h2>
            FREQUENTLY
            <br />
            <span>ASKED QUESTIONS.</span>
          </h2>

          <div className="faq-list">
            {[
              ["What is CampusGuild?", "An emerging student-led network connecting students through leadership and collaboration."],
              ["Who can join?", "College and university students interested in learning and building communities."],
              ["Is there a joining fee?", "CampusGuild follows a free-to-join approach."],
              ["How can I become a representative?", "Create a student account and submit your application."],
              ["Will members receive certificates?", "Certificates may be awarded for verified participation and completed responsibilities."],
            ].map(([question, answer]) => (
              <details className="faq-item" key={question}>
                <summary>
                  {question}
                  <span>+</span>
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section
        className="section"
        id="portal"
        style={{
          background: "#101010",
          color: "#fff",
          padding: "80px 7%",
          minHeight: "500px",
        }}
      >
        <div className="section-label">07 / CAMPUSGUILD MEMBER PORTAL</div>

        <h2 style={{ marginBottom: "25px" }}>
          YOUR <span>GUILD PORTAL.</span>
        </h2>

        {authLoading ? (
          <p>Checking your account...</p>
        ) : !user ? (
          <div style={{ maxWidth: "480px" }}>
            <h3 style={{ marginBottom: "20px" }}>
              {mode === "register" ? "Create Student Account" : "Student Login"}
            </h3>

            <form onSubmit={handleAuth}>
              {mode === "register" && (
                <input
                  style={inputStyle}
                  type="text"
                  placeholder="Full Name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              )}

              <input
                style={inputStyle}
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <input
                style={inputStyle}
                type="password"
                placeholder="Password (minimum 6 characters)"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={6}
                required
              />

              <button className="primary-button" type="submit" disabled={busy}>
                {busy
                  ? "PLEASE WAIT..."
                  : mode === "register"
                    ? "CREATE ACCOUNT ↗"
                    : "STUDENT LOGIN ↗"}
              </button>
            </form>

            <p style={{ marginTop: "20px" }}>
              {mode === "register"
                ? "Already registered?"
                : "New to CampusGuild?"}

              <button
                style={buttonStyle}
                onClick={() => {
                  setMode(mode === "register" ? "login" : "register");
                  setAuthError("");
                  setAuthMessage("");
                }}
              >
                {mode === "register" ? "LOGIN" : "CREATE ACCOUNT"}
              </button>
            </p>

            {authError && (
              <p style={{ color: "#ff7777", marginTop: "15px" }}>
                {authError}
              </p>
            )}

            {authMessage && (
              <p style={{ color: "#8de0a1", marginTop: "15px" }}>
                {authMessage}
              </p>
            )}
          </div>
        ) : isAdmin ? (
          <div>
            <h3>Welcome, Admin.</h3>
            <p>{user.email}</p>

            <div
              style={{
                display: "flex",
                gap: "12px",
                flexWrap: "wrap",
                margin: "25px 0",
              }}
            >
              {[
                ["TOTAL", applications.length],
                ["PENDING", pending],
                ["APPROVED", approved],
                ["REJECTED", rejected],
              ].map(([label, value]) => (
                <div
                  key={label}
                  style={{
                    background: "#191919",
                    border: "1px solid #383838",
                    padding: "22px",
                    borderRadius: "8px",
                    flex: "1",
                    minWidth: "130px",
                  }}
                >
                  <p>{label}</p>
                  <h2>{value}</h2>
                </div>
              ))}
            </div>

            <input
              style={inputStyle}
              type="search"
              placeholder="Search name, email or college..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <select
              style={inputStyle}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Applications</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <button style={buttonStyle} onClick={loadAdminApplications}>
              REFRESH APPLICATIONS
            </button>

            {loadingApplications && <p>Loading applications...</p>}

            {filteredApplications.map((app) => (
              <article
                key={app.id}
                style={{
                  border: "1px solid #444",
                  padding: "22px",
                  marginTop: "18px",
                  borderRadius: "8px",
                  overflowWrap: "anywhere",
                }}
              >
                <h3>{app.name}</h3>
                <p>Email: {app.email}</p>
                <p>College: {app.college}</p>
                <p>Year: {app.year}</p>
                <p>Role: {app.role}</p>
                <p>Reason: {app.reason}</p>
                <p>Status: {app.status || "Pending"}</p>

                <button
                  style={buttonStyle}
                  onClick={() => updateStatus(app.id, "Approved")}
                >
                  APPROVE
                </button>

                <button
                  style={buttonStyle}
                  onClick={() => updateStatus(app.id, "Rejected")}
                >
                  REJECT
                </button>

                <button
                  style={buttonStyle}
                  onClick={() => updateStatus(app.id, "Pending")}
                >
                  RESET
                </button>

                <button
                  style={{ ...buttonStyle, background: "#7a2020" }}
                  onClick={() => deleteApplication(app.id)}
                >
                  DELETE APPLICATION
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div style={{ maxWidth: "650px" }}>
            <h3>Welcome, {user.email}</h3>
            <p>Your student account is active.</p>

            {loadingApplications ? (
              <p>Checking your application...</p>
            ) : hasApplied ? (
              <>
                <h3 style={{ margin: "30px 0 15px" }}>
                  MY APPLICATION STATUS
                </h3>

                <p>
                  You have already submitted an application. You cannot submit
                  another application using this account.
                </p>

                {applications.map((app) => (
                  <article
                    key={app.id}
                    style={{
                      border: "1px solid #444",
                      padding: "22px",
                      marginTop: "15px",
                      borderRadius: "8px",
                    }}
                  >
                    <h3>{app.role}</h3>
                    <p>College: {app.college}</p>
                    <p>Application status:</p>
                    <h3>{app.status || "Pending"}</h3>
                  </article>
                ))}

                <button
                  style={buttonStyle}
                  onClick={() => loadStudentApplications(user.uid)}
                >
                  REFRESH STATUS
                </button>
              </>
            ) : (
              <>
                <h3 style={{ margin: "30px 0 15px" }}>
                  MY APPLICATION
                </h3>

                <form onSubmit={handleApplicationSubmit}>
                  <input
                    style={inputStyle}
                    placeholder="Full Name"
                    value={applicationForm.name}
                    onChange={(event) =>
                      setApplicationForm({
                        ...applicationForm,
                        name: event.target.value,
                      })
                    }
                    maxLength={100}
                    required
                  />

                  <input
                    style={inputStyle}
                    placeholder="College / University"
                    value={applicationForm.college}
                    onChange={(event) =>
                      setApplicationForm({
                        ...applicationForm,
                        college: event.target.value,
                      })
                    }
                    maxLength={200}
                    required
                  />

                  <select
                    style={inputStyle}
                    value={applicationForm.year}
                    onChange={(event) =>
                      setApplicationForm({
                        ...applicationForm,
                        year: event.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Select Your Year</option>
                    <option>1st Year</option>
                    <option>2nd Year</option>
                    <option>3rd Year</option>
                    <option>4th Year</option>
                    <option>Other</option>
                  </select>

                  <select
                    style={inputStyle}
                    value={applicationForm.role}
                    onChange={(event) =>
                      setApplicationForm({
                        ...applicationForm,
                        role: event.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Choose Your Role</option>
                    <option>Campus Representative</option>
                    <option>Community Builder</option>
                    <option>Student Collaborator</option>
                  </select>

                  <textarea
                    style={inputStyle}
                    rows={5}
                    placeholder="Why do you want to join CampusGuild?"
                    value={applicationForm.reason}
                    onChange={(event) =>
                      setApplicationForm({
                        ...applicationForm,
                        reason: event.target.value,
                      })
                    }
                    maxLength={2000}
                    required
                  />

                  <button
                    className="primary-button"
                    type="submit"
                    disabled={busy}
                  >
                    {busy ? "SUBMITTING..." : "SUBMIT APPLICATION ↗"}
                  </button>
                </form>
              </>
            )}
          </div>
        )}

        {dashboardError && (
          <p style={{ color: "#ff7777", marginTop: "20px" }}>
            {dashboardError}
          </p>
        )}

        {authMessage && user && (
          <p style={{ color: "#8de0a1", marginTop: "20px" }}>
            {authMessage}
          </p>
        )}

        {user && (
          <button
            style={{ ...buttonStyle, marginTop: "30px" }}
            onClick={handleLogout}
          >
            LOGOUT
          </button>
        )}
      </section>

      <footer className="footer">
        <div className="footer-main">
          <div>
            <a href="#home" className="logo">
              CAMPUS<span>GUILD.</span>
            </a>
            <p>BUILD TOGETHER. RISE TOGETHER.</p>
          </div>

          <div className="footer-links">
            <a href="#about">About</a>
            <a href="#programs">Programs</a>
            <a href="#opportunities">Opportunities</a>
            <a href="#faq">FAQs</a>
            <a href="#portal">Student Portal</a>
          </div>
        </div>

        <span>© 2026 CAMPUSGUILD. ALL RIGHTS RESERVED.</span>
        <span>AN EMERGING STUDENT-LED NETWORK.</span>
      </footer>
    </main>
  );
}

export default App;
