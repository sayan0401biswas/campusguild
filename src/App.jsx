
import { useEffect, useState } from "react";
import emailjs from "@emailjs/browser";
import "./App.css";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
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

const panelStyle = {
  background: "#191919",
  border: "1px solid #383838",
  padding: "22px",
  borderRadius: "8px",
  marginTop: "18px",
};

const emptyOpportunityForm = {
  title: "",
  category: "Hackathon",
  description: "",
  deadline: "",
  link: "",
  published: true,
};

const isOpportunityExpired = (deadline) => {
  if (!deadline) return false;

  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  const todayString = `${year}-${month}-${day}`;

  return deadline < todayString;
};

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [busy, setBusy] = useState(false);
useEffect(() => {
  const savedEmail = localStorage.getItem("campusguild_saved_email");

  if (savedEmail) {
    setEmail(savedEmail);
    setRememberEmail(true);
  }
}, []);
  const [applications, setApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [profileForm, setProfileForm] = useState({
    name: "",
    college: "",
    year: "",
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");

  const [applicationForm, setApplicationForm] = useState({
    name: "",
    college: "",
    year: "",
    role: "",
    reason: "",
  });

  const [opportunities, setOpportunities] = useState([]);
  const [loadingOpportunities, setLoadingOpportunities] = useState(false);
  const [opportunityMessage, setOpportunityMessage] = useState("");
  const [editingOpportunityId, setEditingOpportunityId] = useState(null);
  const [savingOpportunity, setSavingOpportunity] = useState(false);

  const [opportunityForm, setOpportunityForm] = useState(
    emptyOpportunityForm
  );

  const isAdmin = user?.uid === ADMIN_UID;
  const hasApplied = !isAdmin && applications.length > 0;
  const studentApplication = applications[0];

  const studentName =
    profileForm.name ||
    studentApplication?.name ||
    user?.displayName ||
    user?.email;

  const currentStatus = studentApplication?.status || "Pending";

  const statusColor =
    currentStatus === "Approved"
      ? "#8de0a1"
      : currentStatus === "Rejected"
        ? "#ff7777"
        : "#e6c77a";

  const studentOpportunities = [
    {
      number: "01",
      title: "Competitions",
      description: "Discover hackathons, quizzes and student competitions.",
      resources: [
        {
          name: "Unstop",
          detail: "Competitions and hackathons",
          url: "https://unstop.com/",
        },
        {
          name: "Devpost",
          detail: "Hackathons and challenges",
          url: "https://devpost.com/",
        },
      ],
    },
    {
      number: "02",
      title: "Projects & Collaboration",
      description: "Find inspiration and collaborate on technology projects.",
      resources: [
        {
          name: "GitHub",
          detail: "Explore open-source projects",
          url: "https://github.com/explore",
        },
        {
          name: "GitHub Skills",
          detail: "Learn by building projects",
          url: "https://skills.github.com/",
        },
      ],
    },
    {
      number: "03",
      title: "Learning & Development",
      description: "Build skills with learning resources and courses.",
      resources: [
        {
          name: "SWAYAM",
          detail: "Online learning courses",
          url: "https://swayam.gov.in/",
        },
        {
          name: "freeCodeCamp",
          detail: "Free coding education",
          url: "https://www.freecodecamp.org/",
        },
        {
          name: "NPTEL",
          detail: "Technical learning resources",
          url: "https://nptel.ac.in/",
        },
      ],
    },
  ];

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

  // SECURE OPPORTUNITY LOADING
  const loadOpportunities = async () => {
    if (!user) return;

    setLoadingOpportunities(true);
    setOpportunityMessage("");

    try {
      const opportunitiesRef = collection(db, "opportunities");

      const opportunitiesQuery = isAdmin
        ? opportunitiesRef
        : query(
            opportunitiesRef,
            where("published", "==", true)
          );

      const snapshot = await getDocs(opportunitiesQuery);

      const allOpportunities = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      setOpportunities(allOpportunities);
    } catch (error) {
      console.error("Opportunity loading error:", error);
      setOpportunityMessage("Could not load opportunities. Please refresh.");
    } finally {
      setLoadingOpportunities(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setApplications([]);
      setOpportunities([]);
      setProfileForm({ name: "", college: "", year: "" });
      return;
    }

    if (user.uid === ADMIN_UID) {
      loadAdminApplications();
    } else {
      loadStudentApplications(user.uid);
    }

    loadOpportunities();
  }, [user]);

  useEffect(() => {
    if (!user || user.uid === ADMIN_UID) return;

    const loadProfile = async () => {
      try {
        const profileRef = doc(db, "profiles", user.uid);
        const profileSnapshot = await getDoc(profileRef);

        if (profileSnapshot.exists()) {
          const data = profileSnapshot.data();

          setProfileForm({
            name: data.name || user.displayName || "",
            college: data.college || "",
            year: data.year || "",
          });
        } else {
          setProfileForm({
            name: studentApplication?.name || user.displayName || "",
            college: studentApplication?.college || "",
            year: studentApplication?.year || "",
          });
        }
      } catch (error) {
        console.error("Profile loading error:", error);
        setProfileMessage("Could not load profile.");
      }
    };

    loadProfile();
  }, [user, studentApplication?.id]);

  const handleProfileSave = async (event) => {
    event.preventDefault();

    if (!user || isAdmin) return;

    if (
      !profileForm.name.trim() ||
      !profileForm.college.trim() ||
      !profileForm.year
    ) {
      setProfileMessage("Please complete all profile fields.");
      return;
    }

    setSavingProfile(true);
    setProfileMessage("");

    try {
      await setDoc(doc(db, "profiles", user.uid), {
        name: profileForm.name.trim(),
        college: profileForm.college.trim(),
        year: profileForm.year,
        updatedAt: serverTimestamp(),
      });

      await updateProfile(user, {
        displayName: profileForm.name.trim(),
      });

      setProfileMessage("Profile updated successfully!");
    } catch (error) {
      console.error("Profile update error:", error);
      setProfileMessage("Could not update profile. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAuth = async (event) => {
  event.preventDefault();
  setBusy(true);
  setAuthError("");
  setAuthMessage("");

  try {
    if (mode === "register") {
      if (!name.trim()) {
        throw new Error("Please enter your full name.");
      }

      if (password.length < 6) {
        throw new Error("Password must contain at least 6 characters.");
      }

      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await updateProfile(credential.user, {
        displayName: name.trim(),
      });

      try {
        await emailjs.send(
          "campusguild_gmail",
          "template_bvq6gqd",
          {
            to_email: credential.user.email,
            student_name: name.trim(),
          },
          "ynIDUlgSxhSkFOCas"
        );

        setAuthMessage(
          "Account created successfully. Welcome to CampusGuild! A welcome email has been sent to your Gmail."
        );
      } catch (emailError) {
        console.error("Welcome email error:", emailError);

        setAuthMessage(
          "Account created successfully. Welcome to CampusGuild! However, the welcome email could not be sent."
        );
      }

      setPassword("");
      setName("");
    } else {
      await signInWithEmailAndPassword(auth, email.trim(), password);

      if (rememberEmail) {
        localStorage.setItem("campusguild_saved_email", email.trim());
      } else {
        localStorage.removeItem("campusguild_saved_email");
      }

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
    setOpportunities([]);
    setProfileForm({ name: "", college: "", year: "" });
    setAuthMessage("");
    setAuthError("");
    setProfileMessage("");
    setOpportunityMessage("");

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
        status: "Pending",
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

  const handleOpportunitySubmit = async (event) => {
    event.preventDefault();

    if (!isAdmin) return;

    const title = opportunityForm.title.trim();
    const description = opportunityForm.description.trim();
    const link = opportunityForm.link.trim();

    if (!title || !description || !link) {
      setOpportunityMessage("Please fill all required fields.");
      return;
    }

    try {
      const parsedUrl = new URL(link);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Invalid URL");
      }
    } catch {
      setOpportunityMessage("Please enter a valid registration URL.");
      return;
    }

    setSavingOpportunity(true);
    setOpportunityMessage("");

    const opportunityData = {
      title,
      category: opportunityForm.category,
      description,
      deadline: opportunityForm.deadline,
      link,
      published: opportunityForm.published,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingOpportunityId) {
        await updateDoc(
          doc(db, "opportunities", editingOpportunityId),
          opportunityData
        );

        setOpportunityMessage("Opportunity updated successfully!");
      } else {
        await addDoc(collection(db, "opportunities"), {
          ...opportunityData,
          createdAt: serverTimestamp(),
          createdBy: user.uid,
        });

        setOpportunityMessage("Opportunity added successfully!");
      }

      setOpportunityForm(emptyOpportunityForm);
      setEditingOpportunityId(null);

      await loadOpportunities();
    } catch (error) {
      console.error("Opportunity save error:", error);
      setOpportunityMessage(
        "Could not save opportunity. Please check your Firebase rules."
      );
    } finally {
      setSavingOpportunity(false);
    }
  };

  const editOpportunity = (item) => {
    if (!isAdmin) return;

    setEditingOpportunityId(item.id);

    setOpportunityForm({
      title: item.title || "",
      category: item.category || "Hackathon",
      description: item.description || "",
      deadline: item.deadline || "",
      link: item.link || "",
      published: item.published === true,
    });

    setOpportunityMessage("Editing: " + item.title);

    document.getElementById("opportunity-manager")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const cancelOpportunityEdit = () => {
    setEditingOpportunityId(null);
    setOpportunityForm(emptyOpportunityForm);
    setOpportunityMessage("");
  };

  const toggleOpportunityPublish = async (item) => {
    if (!isAdmin) return;

    try {
      await updateDoc(doc(db, "opportunities", item.id), {
        published: !item.published,
        updatedAt: serverTimestamp(),
      });

      setOpportunityMessage(
        item.published
          ? "Opportunity unpublished."
          : "Opportunity published successfully!"
      );

      await loadOpportunities();
    } catch (error) {
      console.error("Publish error:", error);
      setOpportunityMessage("Could not change publishing status.");
    }
  };

  const deleteOpportunity = async (opportunityId) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      "Permanently delete this opportunity?"
    );

    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "opportunities", opportunityId));

      setOpportunities((previous) =>
        previous.filter((item) => item.id !== opportunityId)
      );

      if (editingOpportunityId === opportunityId) {
        cancelOpportunityEdit();
      }

      setOpportunityMessage("Opportunity deleted successfully.");
    } catch (error) {
      console.error("Opportunity delete error:", error);
      setOpportunityMessage("Could not delete opportunity.");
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
        <div className="about-watermark" aria-hidden="true">
  <span>TOGETHER</span>
</div>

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

      {/* FOUNDER — THE ORIGIN */}

      <section className="section founder-origin" id="founder">
        <div className="section-label">02 / THE ORIGIN</div>

        <div className="founder-layout">
          <div className="founder-number">01</div>

          <div className="founder-content">
            <span className="founder-kicker">
              THE MIND BEHIND THE MOVEMENT
            </span>

            <h2>
              EVERY MOVEMENT
              <br />
              STARTS WITH <span>ONE IDEA.</span>
            </h2>

            <div className="founder-line"></div>

            <h3>SAYAN BISWAS</h3>
            <p className="founder-role">
              FOUNDER & INITIATOR · CAMPUSGUILD
            </p>

            <p className="founder-message">
              I believe students shouldn't have to wait for opportunities
              to come their way. They should have the platform to create,
              connect and grow together.
            </p>

            <p className="founder-education">
              B.TECH CSE · MAKAUT, WEST BENGAL
            </p>

            <div className="founder-signature">
              BUILD TOGETHER. RISE TOGETHER.
            </div>
          </div>
        </div>
      </section>
      {/* THE FOUNDING THREE */}

<section className="section founder-origin" id="founder">
  <div className="section-label">02 / THE FOUNDING THREE</div>

  <div className="founder-heading">
    <span>THREE MINDS. ONE VISION.</span>
    <h2>
      THE PEOPLE
      <br />
      BEHIND <span>THE IDEA.</span>
    </h2>
    <p>
      Every meaningful movement begins with people who believe
      in building something bigger together.
    </p>
  </div>

  <div className="founding-team">
    <article className="founder-member founder-primary">
      <span className="member-number">01</span>
      <div className="member-monogram">SB</div>
      <span className="member-status">FOUNDER</span>
      <h3>SAYAN BISWAS</h3>
      <p>Founder & Initiator</p>
      <span className="member-college">MAKAUT · B.TECH CSE</span>
    </article>

    <article className="founder-member">
      <span className="member-number">02</span>
      <div className="member-monogram">AK</div>
      <span className="member-status">FOUNDING TEAM</span>
      <h3>ARITRI KAILA</h3>
      <p>Founding Core Team Member</p>
      <span className="member-college">MAKAUT . B.TECH CSE</span>
    </article>

    <article className="founder-member">
      <span className="member-number">03</span>
      <div className="member-monogram">PD</div>
      <span className="member-status">FOUNDING TEAM</span>
      <h3>POULAMI DUTTA</h3>
      <p>Founding Core Team Member</p>
      <span className="member-college">MAKAUT . B.TECH CSE </span>
    </article>
  </div>

  <div className="founder-closing">
    <span>NOT JUST A PLATFORM.</span>
    <strong>A MOVEMENT WE BUILD TOGETHER.</strong>
  </div>
</section>
{/* CAMPUSGUILD — THE JOURNEY */}

<section className="section journey" id="journey">
  <div className="section-label">03 / THE JOURNEY</div>

  <div className="journey-heading">
    <span>EVERY BIG IDEA HAS A BEGINNING.</span>
    <h2>
      FROM ONE IDEA
      <br />
      TO <span>A BIGGER VISION.</span>
    </h2>
    <p>
      Our journey is just beginning. Here's the roadmap we're working towards.
    </p>
  </div>

  <div className="journey-timeline">
    <article className="journey-step">
      <span className="journey-index">01</span>
      <div>
        <span className="journey-status">FOUNDATION</span>
        <h3>The Idea</h3>
        <p>Building the vision of a student-led network.</p>
      </div>
      <span className="journey-date">THE BEGINNING</span>
    </article>

    <article className="journey-step">
      <span className="journey-index">02</span>
      <div>
        <span className="journey-status">CURRENT FOCUS</span>
        <h3>Building the Core</h3>
        <p>Developing the platform and bringing together the founding team.</p>
      </div>
      <span className="journey-date">IN PROGRESS</span>
    </article>

    <article className="journey-step">
      <span className="journey-index">03</span>
      <div>
        <span className="journey-status">NEXT MILESTONE</span>
        <h3>Campus Connections</h3>
        <p>Working towards connecting more student communities.</p>
      </div>
      <span className="journey-date">UPCOMING</span>
    </article>

    <article className="journey-step">
      <span className="journey-index">04</span>
      <div>
        <span className="journey-status">LONG-TERM VISION</span>
        <h3>A Wider Network</h3>
        <p>Growing towards a collaborative student network across India.</p>
      </div>
      <span className="journey-date">FUTURE VISION</span>
    </article>
  </div>
</section>
      {/* CAMPUSGUILD — INDIA NETWORK VISION */}

<section className="section india-network" id="network">
  <div className="section-label">02 / OUR EXPANDING VISION</div>

  <div className="network-heading">
    <span>ONE IDEA. COUNTLESS CAMPUSES.</span>
    <h2>
      CONNECTING
      <br />
      <span>INDIA'S STUDENTS.</span>
    </h2>
    <p>
      Our vision is to build meaningful connections between
      students and campus communities across India.
    </p>
  </div>

  <div className="india-network-visual">
    <div className="india-glow"></div>
    <div className="india-orbit orbit-one"></div>
    <div className="india-orbit orbit-two"></div>

    <div className="india-map-text">INDIA</div>

    <div className="india-node node-one"></div>
    <div className="india-node node-two"></div>
    <div className="india-node node-three"></div>
    <div className="india-node node-four"></div>
    <div className="india-node node-five"></div>

    <div className="india-map-label">
      <span>NETWORK EXPANSION</span>
      <strong>THE VISION STARTS HERE.</strong>
      <small>BUILDING CONNECTIONS, ONE CAMPUS AT A TIME.</small>
    </div>
  </div>

  <div className="network-bottom">
    <span>01 / CONNECT</span>
    <span>02 / COLLABORATE</span>
    <span>03 / GROW TOGETHER</span>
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
              [
                "What is CampusGuild?",
                "An emerging student-led network connecting students through leadership and collaboration.",
              ],
              [
                "Who can join?",
                "College and university students interested in learning and building communities.",
              ],
              [
                "Is there a joining fee?",
                "CampusGuild follows a free-to-join approach.",
              ],
              [
                "How can I become a representative?",
                "Create a student account and submit your application.",
              ],
              [
                "Will members receive certificates?",
                "Certificates may be awarded for verified participation and completed responsibilities.",
              ],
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
          <div className="portal-auth-card">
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
              {mode === "login" && (
  <label
    style={{
      display: "flex",
      alignItems: "center",
      gap: "8px",
      marginBottom: "14px",
      color: "#aaa",
      fontSize: "13px",
      cursor: "pointer"
    }}
  >
    <input
      type="checkbox"
      checked={rememberEmail}
      onChange={(event) => setRememberEmail(event.target.checked)}
    />
    Remember my Gmail
  </label>
)}

              <div style={{ position: "relative", marginBottom: "12px" }}>
  <input
    style={{ ...inputStyle, marginBottom: 0, paddingRight: "75px" }}
    type={showPassword ? "text" : "password"}
    placeholder="Password (minimum 6 characters)"
    value={password}
    onChange={(event) => setPassword(event.target.value)}
    minLength={6}
    required
  />

  <button
    type="button"
    onClick={() => setShowPassword((value) => !value)}
    style={{
      position: "absolute",
      right: "12px",
      top: "50%",
      transform: "translateY(-50%)",
      background: "transparent",
      color: "#aaa",
      border: "none",
      cursor: "pointer",
      fontSize: "12px"
    }}
  >
    {showPassword ? "HIDE" : "SHOW"}
  </button>
</div>

              <button
                className="primary-button"
                type="submit"
                disabled={busy}
              >
                {busy
                  ? "PLEASE WAIT..."
                  : mode === "register"
                    ? "CREATE ACCOUNT ↗"
                    : "STUDENT LOGIN ↗"}
              </button>
            </form>

            <p style={{ marginTop: "20px" }}>
              {mode === "register" ? "Already registered?" : "New to CampusGuild?"}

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

            <div id="opportunity-manager" style={panelStyle}>
              <p style={{ color: "#aaa", letterSpacing: "2px" }}>
                ADMIN / OPPORTUNITY MANAGEMENT
              </p>

              <h2 style={{ margin: "15px 0" }}>
                {editingOpportunityId ? "EDIT OPPORTUNITY" : "ADD OPPORTUNITY"}
              </h2>

              <form onSubmit={handleOpportunitySubmit}>
                <label>Opportunity Title *</label>
                <input
                  style={inputStyle}
                  placeholder="Example: National AI Hackathon 2027"
                  value={opportunityForm.title}
                  onChange={(event) =>
                    setOpportunityForm({
                      ...opportunityForm,
                      title: event.target.value,
                    })
                  }
                  maxLength={150}
                  required
                />

                <label>Category *</label>
                <select
                  style={inputStyle}
                  value={opportunityForm.category}
                  onChange={(event) =>
                    setOpportunityForm({
                      ...opportunityForm,
                      category: event.target.value,
                    })
                  }
                  required
                >
                  <option>Hackathon</option>
                  <option>Internship</option>
                  <option>Competition</option>
                  <option>Scholarship</option>
                  <option>Workshop</option>
                  <option>Course</option>
                  <option>Campus Ambassador</option>
                  <option>Other</option>
                </select>

                <label>Description *</label>
                <textarea
                  style={inputStyle}
                  rows={4}
                  placeholder="Write opportunity details..."
                  value={opportunityForm.description}
                  onChange={(event) =>
                    setOpportunityForm({
                      ...opportunityForm,
                      description: event.target.value,
                    })
                  }
                  maxLength={2000}
                  required
                />

                <label>Application Deadline</label>
                <input
                  style={inputStyle}
                  type="date"
                  value={opportunityForm.deadline}
                  onChange={(event) =>
                    setOpportunityForm({
                      ...opportunityForm,
                      deadline: event.target.value,
                    })
                  }
                />

                <label>Registration / Official Link *</label>
                <input
                  style={inputStyle}
                  type="url"
                  placeholder="https://example.com"
                  value={opportunityForm.link}
                  onChange={(event) =>
                    setOpportunityForm({
                      ...opportunityForm,
                      link: event.target.value,
                    })
                  }
                  required
                />

                <label
                  style={{
                    display: "flex",
                    gap: "10px",
                    alignItems: "center",
                    margin: "15px 0",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={opportunityForm.published}
                    onChange={(event) =>
                      setOpportunityForm({
                        ...opportunityForm,
                        published: event.target.checked,
                      })
                    }
                  />
                  Publish immediately
                </label>

                <button
                  className="primary-button"
                  type="submit"
                  disabled={savingOpportunity}
                >
                  {savingOpportunity
                    ? "SAVING..."
                    : editingOpportunityId
                      ? "UPDATE OPPORTUNITY ↗"
                      : "ADD OPPORTUNITY ↗"}
                </button>

                {editingOpportunityId && (
                  <button
                    type="button"
                    style={buttonStyle}
                    onClick={cancelOpportunityEdit}
                  >
                    CANCEL EDIT
                  </button>
                )}
              </form>

              {opportunityMessage && (
                <p style={{ color: "#e6c77a", marginTop: "15px" }}>
                  {opportunityMessage}
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                  marginTop: "30px",
                }}
              >
                <h3>MANAGE OPPORTUNITIES ({opportunities.length})</h3>

                <button style={buttonStyle} onClick={loadOpportunities}>
                  REFRESH
                </button>
              </div>

              {loadingOpportunities && <p>Loading opportunities...</p>}

              {!loadingOpportunities && opportunities.length === 0 && (
                <p style={{ color: "#aaa", marginTop: "15px" }}>
                  No opportunities added yet.
                </p>
              )}

              {opportunities.map((item) => {
                const expired = isOpportunityExpired(item.deadline);

                return (
                  <article key={item.id} style={panelStyle}>
                    <p style={{ color: "#aaa" }}>{item.category}</p>
                    <h3 style={{ margin: "10px 0" }}>{item.title}</h3>
                    <p>{item.description}</p>

                    <p style={{ marginTop: "10px" }}>
                      Deadline: {item.deadline || "Not specified"}
                    </p>

                    <p>
                      Status:{" "}
                      <span
                        style={{
                          color: expired
                            ? "#ff7777"
                            : item.published
                              ? "#8de0a1"
                              : "#e6c77a",
                        }}
                      >
                        {expired
                          ? "EXPIRED"
                          : item.published
                            ? "OPEN / PUBLISHED"
                            : "DRAFT / HIDDEN"}
                      </span>
                    </p>

                    <div style={{ marginTop: "12px" }}>
                      <button
                        style={buttonStyle}
                        onClick={() => editOpportunity(item)}
                      >
                        EDIT
                      </button>

                      <button
                        style={buttonStyle}
                        onClick={() => toggleOpportunityPublish(item)}
                      >
                        {item.published ? "UNPUBLISH" : "PUBLISH"}
                      </button>

                      <button
                        style={{ ...buttonStyle, background: "#7a2020" }}
                        onClick={() => deleteOpportunity(item.id)}
                      >
                        DELETE
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div style={{ marginTop: "40px" }}>
              <h2>STUDENT APPLICATIONS</h2>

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

              <button
                style={buttonStyle}
                onClick={loadAdminApplications}
              >
                REFRESH APPLICATIONS
              </button>

              {loadingApplications && <p>Loading applications...</p>}

              {filteredApplications.map((app) => (
                <article key={app.id} style={panelStyle}>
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
          </div>
        ) : (
          <div style={{ maxWidth: "850px" }}>
            <h3>Welcome, {studentName}</h3>
            <p style={{ color: "#aaa" }}>
              Your CampusGuild student dashboard
            </p>

            <div style={panelStyle}>
              <p style={{ color: "#aaa", letterSpacing: "2px" }}>
                MY PROFILE
              </p>

              <h2 style={{ margin: "12px 0" }}>{studentName}</h2>
              <p>Email: {user.email}</p>
              <p>Account: Active</p>

              <form onSubmit={handleProfileSave} style={{ marginTop: "25px" }}>
                <label>Full Name</label>

                <input
                  style={inputStyle}
                  value={profileForm.name}
                  onChange={(event) =>
                    setProfileForm({
                      ...profileForm,
                      name: event.target.value,
                    })
                  }
                  maxLength={100}
                  required
                />

                <label>College / University</label>

                <input
                  style={inputStyle}
                  value={profileForm.college}
                  onChange={(event) =>
                    setProfileForm({
                      ...profileForm,
                      college: event.target.value,
                    })
                  }
                  maxLength={200}
                  required
                />

                <label>Academic Year</label>

                <select
                  style={inputStyle}
                  value={profileForm.year}
                  onChange={(event) =>
                    setProfileForm({
                      ...profileForm,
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

                <button
                  className="primary-button"
                  type="submit"
                  disabled={savingProfile}
                >
                  {savingProfile ? "SAVING..." : "SAVE PROFILE ↗"}
                </button>
              </form>

              {profileMessage && (
                <p
                  style={{
                    color: profileMessage.includes("successfully")
                      ? "#8de0a1"
                      : "#ff7777",
                    marginTop: "15px",
                  }}
                >
                  {profileMessage}
                </p>
              )}
            </div>

            <div style={panelStyle}>
              <p style={{ color: "#aaa", letterSpacing: "2px" }}>
                MY APPLICATION
              </p>

              {loadingApplications ? (
                <p>Checking your application...</p>
              ) : hasApplied ? (
                <>
                  <h3 style={{ margin: "15px 0" }}>
                    APPLICATION STATUS TRACKER
                  </h3>

                  <div
                    style={{
                      border: "1px solid #444",
                      borderRadius: "8px",
                      padding: "18px",
                      marginTop: "15px",
                    }}
                  >
                    <p>Applied Role: {studentApplication.role}</p>
                    <p>College: {studentApplication.college}</p>
                    <p>Academic Year: {studentApplication.year}</p>

                    <p style={{ marginTop: "18px" }}>Current Status</p>

                    <h2 style={{ color: statusColor, margin: "8px 0" }}>
                      {currentStatus.toUpperCase()}
                    </h2>

                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        margin: "22px 0",
                      }}
                    >
                      {["Pending", "Approved", "Rejected"].map((status) => (
                        <div
                          key={status}
                          style={{
                            flex: 1,
                            padding: "10px 5px",
                            textAlign: "center",
                            borderRadius: "5px",
                            border:
                              currentStatus === status
                                ? `1px solid ${statusColor}`
                                : "1px solid #444",
                            background:
                              currentStatus === status ? "#292929" : "transparent",
                          }}
                        >
                          <small>{status}</small>
                        </div>
                      ))}
                    </div>

                    <p style={{ color: "#aaa", fontSize: "14px" }}>
                      {currentStatus === "Pending" &&
                        "Your application has been received and is awaiting review."}

                      {currentStatus === "Approved" &&
                        "Congratulations! Your application has been approved."}

                      {currentStatus === "Rejected" &&
                        "Your application was not approved. You can contact the CampusGuild team for clarification."}
                    </p>
                  </div>

                  <button
                    style={buttonStyle}
                    onClick={() => loadStudentApplications(user.uid)}
                  >
                    REFRESH STATUS
                  </button>
                </>
              ) : (
                <>
                  <p style={{ margin: "15px 0" }}>
                    You haven't submitted an application yet.
                  </p>

                  <h3 style={{ margin: "25px 0 15px" }}>
                    APPLY TO CAMPUSGUILD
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

            <div style={{ marginTop: "40px" }}>
              <p style={{ color: "#aaa", letterSpacing: "2px" }}>
                CAMPUSGUILD / LIVE UPDATES
              </p>

              <h2 style={{ margin: "12px 0 20px" }}>
                LATEST OPPORTUNITIES
              </h2>

              <button
                style={buttonStyle}
                onClick={loadOpportunities}
              >
                REFRESH OPPORTUNITIES
              </button>

              {loadingOpportunities && <p>Loading opportunities...</p>}

              {!loadingOpportunities && opportunities.length === 0 && (
                <p style={{ color: "#aaa", marginTop: "15px" }}>
                  No published opportunities available right now. Check back soon!
                </p>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                  gap: "14px",
                }}
              >
                {opportunities.map((item) => {
                  const expired = isOpportunityExpired(item.deadline);

                  return (
                    <article key={item.id} style={panelStyle}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <p style={{ color: "#e6c77a", letterSpacing: "1px" }}>
                          {item.category}
                        </p>

                        <span
                          style={{
                            color: expired ? "#ff7777" : "#8de0a1",
                            border: `1px solid ${expired ? "#ff7777" : "#8de0a1"}`,
                            padding: "5px 9px",
                            fontSize: "10px",
                            letterSpacing: "1px",
                            borderRadius: "3px",
                          }}
                        >
                          {expired ? "EXPIRED" : "OPEN"}
                        </span>
                      </div>

                      <h3 style={{ margin: "12px 0" }}>{item.title}</h3>

                      <p style={{ color: "#aaa", fontSize: "14px" }}>
                        {item.description}
                      </p>

                      <p style={{ margin: "15px 0", fontSize: "13px" }}>
                        Deadline: {item.deadline || "Not specified"}
                      </p>

                      {expired ? (
                        <span
                          style={{
                            color: "#ff7777",
                            fontSize: "13px",
                            letterSpacing: "1px",
                          }}
                        >
                          APPLICATION CLOSED
                        </span>
                      ) : (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: "#e6c77a",
                            textDecoration: "none",
                            fontSize: "13px",
                            letterSpacing: "1px",
                          }}
                        >
                          APPLY / EXPLORE ↗
                        </a>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>

            <div style={{ marginTop: "40px" }}>
              <p style={{ color: "#aaa", letterSpacing: "2px" }}>
                MEMBER RESOURCES
              </p>

              <h3 style={{ margin: "12px 0 18px" }}>
                EXPLORE LEARNING & COMMUNITY
              </h3>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                  gap: "14px",
                }}
              >
                {studentOpportunities.map((item) => (
                  <article
                    key={item.number}
                    style={{ ...panelStyle, marginTop: 0 }}
                  >
                    <p style={{ color: "#aaa" }}>{item.number} / GUILD</p>

                    <h3 style={{ margin: "12px 0" }}>{item.title}</h3>

                    <p style={{ color: "#aaa", fontSize: "14px" }}>
                      {item.description}
                    </p>

                    <div style={{ marginTop: "20px" }}>
                      {item.resources.map((resource) => (
                        <div
                          key={resource.name}
                          style={{
                            borderTop: "1px solid #383838",
                            padding: "13px 0",
                          }}
                        >
                          <strong>{resource.name}</strong>

                          <p
                            style={{
                              color: "#aaa",
                              fontSize: "12px",
                              margin: "5px 0 10px",
                            }}
                          >
                            {resource.detail}
                          </p>

                          <a
                            href={resource.url}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              color: "#e6c77a",
                              textDecoration: "none",
                              fontSize: "12px",
                              letterSpacing: "1px",
                            }}
                          >
                            EXPLORE ↗
                          </a>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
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
        <div className="footer-network">
  <div className="network-visual">
    <span></span>
    <span></span>
    <span></span>
    <span></span>
    <span></span>
  </div>

  <div className="network-info">
    <span className="network-label">CAMPUSGUILD NETWORK</span>
    <strong>BUILDING CONNECTIONS.</strong>
    <small>AN EMERGING STUDENT-LED COMMUNITY</small>
  </div>

  <div className="network-indicator">
    <span></span>
    NETWORK IN DEVELOPMENT
  </div>
</div>

        {/* CAMPUSGUILD DIGITAL SIGNATURE */}

        <div className="brand-signature">
          <div className="signature-symbol">
            <span>C</span>
            <span>G</span>
          </div>

          <div className="signature-content">
            <span className="signature-label">THE CAMPUSGUILD IDENTITY</span>
            <strong>CAMPUSGUILD<span>.</span></strong>
            <small>CONNECT. COLLABORATE. CREATE.</small>
          </div>

          <div className="signature-year">
            EST. <span>2026</span>
          </div>
        </div>
        <span>© 2026 CAMPUSGUILD. ALL RIGHTS RESERVED.</span>
        <span>AN EMERGING STUDENT-LED NETWORK.</span>
      </footer>
    </main>
  );
}

export default App;
