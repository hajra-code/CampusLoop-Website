import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  useNavigate,
  useParams,
  useLocation,
  Navigate,
} from "react-router-dom";
import { supabase } from "./supabase";
import "./App.css";

// These details are only presentation fallbacks. The actual society and event
// records are loaded from Supabase.
const societyPresentation = {
  stem: { icon: "🔬", members: 240 },
  literary: { icon: "📚", members: 180 },
  media: { icon: "📸", members: 150 },
  sports: { icon: "🏆", members: 210 },
};

const navItems = [
  ["/dashboard", "Dashboard", "⌂"],
  ["/societies", "Explore Societies", "◈"],
  ["/events", "Events", "▣"],
  ["/memberships", "My Memberships", "♡"],
  ["/notifications", "Notifications", "♧"],
  ["/profile", "My Profile", "○"],
];

function formatDate(value) {
  if (!value) return "Date not announced";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(value) {
  if (!value) return "Time not announced";

  // Supabase may return a SQL time (10:00:00), a 24-hour time
  // (10:00), or a value already written with AM/PM (10:00 AM).
  const time = String(value).trim();
  if (!time) return "Time not announced";

  // If the database already stores a readable AM/PM value, keep it as-is.
  if (/\b(am|pm)\b/i.test(time)) return time;

  const match = time.match(/^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/);
  if (!match) return time;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return time;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

async function loadSocieties() {
  const { data, error } = await supabase
    .from("societies")
    .select("id, name, category, description")
    .order("name");

  if (error) throw error;

  return (data || []).map((society) => ({
    ...society,
    icon: societyPresentation[society.id]?.icon || "🏛️",
    members: societyPresentation[society.id]?.members || 0,
  }));
}

async function loadEvents() {
  const [{ data: eventRows, error: eventError }, { data: societyRows, error: societyError }] =
    await Promise.all([
      supabase
        .from("events")
        .select("id, title, society_id, event_date, event_time, venue, description")
        .order("event_date"),
      supabase.from("societies").select("id, name"),
    ]);

  if (eventError) throw eventError;
  if (societyError) throw societyError;

  const societyNames = Object.fromEntries(
    (societyRows || []).map((society) => [society.id, society.name])
  );

  return (eventRows || []).map((event) => ({
    ...event,
    society: societyNames[event.society_id] || "Campus Society",
    date: formatDate(event.event_date),
    time: formatTime(event.event_time),
    place: event.venue || "Venue to be announced",
    icon:
      event.society_id === "stem" ? "💡" :
      event.society_id === "literary" ? "📖" :
      event.society_id === "media" ? "📷" : "🎉",
  }));
}

function Layout({ children, profile, user, onSignOut, theme, setTheme }) {
  const location = useLocation();
  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || "Student";
  const initial = displayName.charAt(0).toUpperCase() || "S";

  return (
    <div className={`app-shell theme-${theme}`}>
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-icon">C</span> CampusLoop
        </Link>
        <p className="menu-label">MENU</p>
        <nav className="side-nav">
          {navItems.map(([path, label, icon]) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
            >
              <span>{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button
            className="theme-toggle sidebar-theme-toggle"
            type="button"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="Toggle colour theme"
          >
            {theme === "light" ? "🌙 Dark mode" : "☀️ Light mode"}
          </button>
          <div className="help-card">
            <strong>Need help?</strong>
            <p>Connect with your campus community.</p>
            <Link to="/profile">View profile →</Link>
          </div>
          <button className="nav-link full-width logout-button" onClick={onSignOut}>
            ↩ Log out
          </button>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-heading">
            <span className="topbar-small">STUDENT COMMUNITY PLATFORM</span>
            <strong>Welcome to CampusLoop</strong>
          </div>
          <div className="topbar-actions">
            <Link to="/profile" className="user-chip">
              <span className="avatar">{initial}</span>
              <span>{displayName}</span>
            </Link>
          </div>
        </header>
        <main key={location.pathname} className="page-content page-enter">{children}</main>
        <footer className="footer">
          © 2026 CampusLoop · Connecting students, societies and ideas.
        </footer>
      </div>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function Home() {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <Link to="/" className="brand">
          <span className="brand-icon">C</span> CampusLoop
        </Link>
        <div className="landing-links">
          <a href="#features">Features</a>
          <a href="#community">Community</a>
        </div>
        <div className="landing-actions">
          <Link to="/login" className="text-link">Log in</Link>
          <Link to="/signup" className="button button-primary">Get Started</Link>
        </div>
      </nav>
      <section className="hero">
        <div className="hero-copy">
          <span className="pill">YOUR CAMPUS. YOUR COMMUNITY.</span>
          <h1>Find your people.<br /><span>Discover your passion.</span></h1>
          <p>
            One place to explore university societies, discover exciting events
            and make your campus experience unforgettable.
          </p>
          <div className="hero-actions">
            <Link to="/signup" className="button button-primary">Join CampusLoop →</Link>
            <Link to="/login" className="button button-light">Log in</Link>
          </div>
          <div className="hero-note">✦ Discover · Connect · Participate</div>
        </div>
        <div className="hero-art">
          <div className="art-circle circle-one"></div>
          <div className="art-circle circle-two"></div>
          <div className="hero-card">
            <span className="hero-card-icon">🎓</span>
            <p className="eyebrow">CAMPUS LIFE STARTS HERE</p>
            <h2>Make every<br />moment count.</h2>
            <div className="art-tags">
              <span>Societies</span><span>Events</span><span>People</span>
            </div>
          </div>
          <div className="floating-card">✨ Find your community</div>
        </div>
      </section>
      <section className="landing-stats" id="community">
        <div><strong>12+</strong><span>Campus communities</span></div>
        <div><strong>50+</strong><span>Student activities</span></div>
        <div><strong>1 place</strong><span>To stay connected</span></div>
      </section>
      <section className="features-section" id="features">
        <p className="eyebrow">ALL IN ONE PLACE</p>
        <h2>Make the most of your campus life</h2>
        <div className="feature-grid">
          <Feature icon="🔎" title="Discover societies" text="Find communities that match your interests and ambitions." />
          <Feature icon="📅" title="Explore events" text="Stay updated with activities, workshops and campus events." />
          <Feature icon="🤝" title="Get connected" text="Join societies and become part of something meaningful." />
        </div>
      </section>
      <section className="landing-cta">
        <h2>Your campus journey starts here.</h2>
        <p>Discover opportunities and connect with your university community.</p>
        <Link to="/signup" className="button button-white">Create your account →</Link>
      </section>
      <footer className="landing-footer">© 2026 CampusLoop. Made for student communities.</footer>
    </div>
  );
}

function Feature({ icon, title, text }) {
  return (
    <div className="feature-card">
      <span className="feature-icon">{icon}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}

function Login({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setMessage("");
    setBusy(true);
    const { error } = await onLogin(email, password);
    setBusy(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    navigate("/dashboard");
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Link to="/" className="brand"><span className="brand-icon">C</span> CampusLoop</Link>
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Log in to your account</h1>
        <p className="muted">Continue exploring your campus community.</p>
        <form onSubmit={submit}>
          <label>Email address</label>
          <input type="email" placeholder="student@university.edu" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label>Password</label>
          <input type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className="button button-primary full-width" disabled={busy}>
            {busy ? "Logging in..." : "Log in"}
          </button>
          {message && <p className="form-message">{message}</p>}
        </form>
        <p className="auth-switch"><Link to="/forgot-password">Forgot password?</Link></p>
        <p className="auth-switch">Don't have an account? <Link to="/signup">Sign up</Link></p>
        <p className="demo-note">Use the email address and password you registered with.</p>
      </div>
    </div>
  );
}


function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    setBusy(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error: requestError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );
      if (requestError) throw requestError;
      setMessage("If an account exists for this email, a password reset link will be sent. Check your inbox and spam folder.");
    } catch (err) {
      setError(err.message || "Unable to request a password reset. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Link to="/" className="brand"><span className="brand-icon">C</span> CampusLoop</Link>
        <p className="eyebrow">ACCOUNT RECOVERY</p>
        <h1>Forgot your password?</h1>
        <p className="muted">Enter the email address associated with your CampusLoop account. We'll send a reset link if an account exists.</p>
        <form onSubmit={submit}>
          <label>Email address</label>
          <input type="email" placeholder="student@university.edu" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button className="button button-primary full-width" disabled={busy}>
            {busy ? "Sending link..." : "Send reset link"}
          </button>
          {message && <p className="inline-success">{message}</p>}
          {error && <p className="form-message">{error}</p>}
        </form>
        <p className="auth-switch"><Link to="/login">← Back to log in</Link></p>
      </div>
    </div>
  );
}

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function checkRecoverySession() {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setReady(Boolean(data.session));
      setChecking(false);
    }
    checkRecoverySession();
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || session) setReady(Boolean(session));
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    if (password.length < 6) {
      setError("Your password must contain at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage("Your password has been updated. You can now log in with your new password.");
      await supabase.auth.signOut();
      setTimeout(() => navigate("/login", { replace: true }), 1200);
    } catch (err) {
      setError(err.message || "Unable to update your password. Request a new reset link and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Link to="/" className="brand"><span className="brand-icon">C</span> CampusLoop</Link>
        <p className="eyebrow">SECURE YOUR ACCOUNT</p>
        <h1>Set a new password</h1>
        {checking ? <p className="muted">Checking your reset link...</p> : !ready ? (
          <>
            <p className="form-message">This reset link is invalid, expired, or has already been used. Please request a new one.</p>
            <Link to="/forgot-password" className="button button-primary full-width">Request another reset link</Link>
          </>
        ) : (
          <form onSubmit={submit}>
            <p className="muted">Choose a new password for your CampusLoop account.</p>
            <label>New password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength="6" autoComplete="new-password" required />
            <label>Confirm new password</label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} minLength="6" autoComplete="new-password" required />
            <button className="button button-primary full-width" disabled={busy}>{busy ? "Updating password..." : "Update password"}</button>
            {message && <p className="inline-success">{message}</p>}
            {error && <p className="form-message">{error}</p>}
          </form>
        )}
      </div>
    </div>
  );
}

function Signup({ onSignup }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setMessage("");
    setBusy(true);
    const { data, error } = await onSignup(name, email, password);
    setBusy(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    if (data.session) {
      navigate("/dashboard");
    } else {
      setMessage("Account created! Please check your email and confirm your account, then log in.");
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <Link to="/" className="brand"><span className="brand-icon">C</span> CampusLoop</Link>
        <p className="eyebrow">JOIN THE COMMUNITY</p>
        <h1>Create your account</h1>
        <p className="muted">Get connected with campus life.</p>
        <form onSubmit={submit}>
          <label>Full name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" required />
          <label>University email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@university.edu" required />
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" minLength="6" required />
          <button className="button button-primary full-width" disabled={busy}>
            {busy ? "Creating account..." : "Create account"}
          </button>
          {message && <p className="form-message">{message}</p>}
        </form>
        <p className="auth-switch">Already a member? <Link to="/login">Log in</Link></p>
        <p className="demo-note">Your account is securely managed by Supabase Authentication.</p>
      </div>
    </div>
  );
}

function Stat({ number, label, icon }) {
  return <div className="stat-card"><span>{icon}</span><strong>{number}</strong><p>{label}</p></div>;
}

function SocietyCard({ society }) {
  return (
    <div className="society-card">
      <div className="society-icon">{society.icon}</div>
      <span className="category">{society.category}</span>
      <h3>{society.name}</h3>
      <p>{society.description}</p>
      <div className="card-bottom">
        <span>👥 {society.members || "—"} members</span>
        <Link to={`/societies/${society.id}`}>View details →</Link>
      </div>
    </div>
  );
}

function Dashboard({ profile }) {
  const firstName = profile?.full_name?.trim().split(" ")[0] || "Student";
  const [societies, setSocieties] = useState([]);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([loadSocieties(), loadEvents()])
      .then(([societyData, eventData]) => {
        if (!active) return;
        setSocieties(societyData);
        setEvents(eventData);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <>
      <PageHeading
        eyebrow="YOUR CAMPUS AT A GLANCE"
        title="Dashboard"
        description="Discover what's happening in your university community."
        action={<Link to="/societies" className="button button-primary">Explore societies →</Link>}
      />
      <div className="welcome-banner">
        <div>
          <p className="eyebrow">HELLO, {firstName.toUpperCase()} 👋</p>
          <h2>Your campus journey begins here.</h2>
          <p>Find a community, attend an event and make new connections.</p>
          <Link to="/events" className="button button-white">Browse upcoming events</Link>
        </div>
        <span className="welcome-emoji">🎓</span>
      </div>
      <div className="stat-grid">
        <Stat number={String(societies.length).padStart(2, "0")} label="Societies" icon="◈" />
        <Stat number={String(events.length).padStart(2, "0")} label="Upcoming events" icon="▣" />
        <Stat number="02" label="Ways to get involved" icon="♡" />
      </div>
      {error && <p className="form-message">Could not load dashboard data: {error}</p>}
      <div className="section-title">
        <div><p className="eyebrow">DISCOVER</p><h2>Featured societies</h2></div>
        <Link to="/societies" className="text-link">View all →</Link>
      </div>
      {loading ? <p className="muted">Loading societies...</p> :
        <div className="society-grid">{societies.slice(0, 3).map((s) => <SocietyCard key={s.id} society={s} />)}</div>}
      <div className="section-title">
        <div><p className="eyebrow">SAVE THE DATE</p><h2>Upcoming events</h2></div>
        <Link to="/events" className="text-link">View all →</Link>
      </div>
      {loading ? <p className="muted">Loading events...</p> :
        <div className="event-list">{events.slice(0, 2).map((event) => <EventCard key={event.id} event={event} />)}</div>}
    </>
  );
}

function Societies() {
  const [societies, setSocieties] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    loadSocieties()
      .then((data) => active && setSocieties(data))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const categories = ["All", ...new Set(societies.map((s) => s.category).filter(Boolean))];
  const filtered = societies.filter((s) =>
    (s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.category || "").toLowerCase().includes(search.toLowerCase())) &&
    (category === "All" || s.category === category)
  );

  return (
    <>
      <PageHeading eyebrow="FIND YOUR COMMUNITY" title="Explore societies" description="Discover student communities that match your interests." />
      <div className="filter-bar">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search societies..." />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      {loading ? <p className="muted">Loading societies...</p> : error ? <p className="form-message">Could not load societies: {error}</p> : (
        <>
          <p className="results-count">{filtered.length} societies found</p>
          <div className="society-grid">{filtered.map((s) => <SocietyCard key={s.id} society={s} />)}</div>
          {filtered.length === 0 && <div className="empty-state">No societies found. Try another search.</div>}
        </>
      )}
    </>
  );
}

function SocietyDetails() {
  const { id } = useParams();
  const [society, setSociety] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    supabase.from("societies").select("id, name, category, description").eq("id", id).maybeSingle()
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) setError(queryError.message);
        else if (data) setSociety({ ...data, icon: societyPresentation[data.id]?.icon || "🏛️", members: societyPresentation[data.id]?.members || 0 });
        else setError("This society could not be found.");
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  if (loading) return <p className="muted">Loading society...</p>;
  if (error) return <div className="empty-state">{error}<p><Link to="/societies">← Back to societies</Link></p></div>;

  return (
    <>
      <PageHeading eyebrow="SOCIETY PROFILE" title={society.name} description={society.category} />
      <div className="detail-card">
        <div className="detail-icon">{society.icon}</div>
        <span className="pill">{society.category}</span>
        <h2>About this society</h2>
        <p>{society.description}</p>
        <div className="detail-stats">
          <div><strong>{society.members || "—"}</strong><span>Members (display estimate)</span></div>
          <div><strong>Active</strong><span>Community status</span></div>
        </div>
        <Link to={`/join/${society.id}`} className="button button-primary">Request to join →</Link>
      </div>
      <Link to="/societies" className="text-link back-link">← Back to societies</Link>
    </>
  );
}

function JoinSociety({ user }) {
  const { id } = useParams();
  const [society, setSociety] = useState(null);
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    supabase.from("societies").select("id, name, category").eq("id", id).maybeSingle()
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) setError(queryError.message);
        else if (data) setSociety({ ...data, icon: societyPresentation[data.id]?.icon || "🏛️" });
        else setError("This society could not be found.");
      });
    return () => { active = false; };
  }, [id]);

  async function submit(e) {
    e.preventDefault();
    if (!user?.id || !society) return;
    setBusy(true);
    setMessage("");
    const { error: insertError } = await supabase.from("membership_requests").insert({
      student_id: user.id,
      society_id: society.id,
      reason: reason.trim(),
    });
    setBusy(false);
    if (insertError) {
      setMessage(
        insertError.code === "23505"
          ? "You have already submitted a request for this society."
          : insertError.message
      );
      return;
    }
    setSent(true);
  }

  return (
    <>
      <PageHeading eyebrow="BECOME A MEMBER" title="Join a society" description={society ? `Send a membership request to ${society.name}.` : "Submit a membership request."} />
      {error && <p className="form-message">{error}</p>}
      {society && <div className="form-card">
        <div className="join-summary">
          <span className="society-icon">{society.icon}</span>
          <div><strong>{society.name}</strong><p>{society.category}</p></div>
        </div>
        {sent ? (
          <div className="success-state">
            <span>✓</span><h2>Request submitted!</h2>
            <p>Your membership request has been saved. Its current status is Pending.</p>
            <Link to="/memberships" className="button button-primary">View my memberships</Link>
          </div>
        ) : (
          <form onSubmit={submit}>
            <label>Why would you like to join?</label>
            <textarea required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Tell the society a little about your interests..." rows="5" />
            <button className="button button-primary" disabled={busy}>
              {busy ? "Submitting..." : "Submit membership request"}
            </button>
            {message && <p className="form-message">{message}</p>}
          </form>
        )}
      </div>}
    </>
  );
}

function EventCard({ event }) {
  return (
    <div className="event-card">
      <div className="event-icon">{event.icon}</div>
      <div className="event-info">
        <span className="category">{event.society}</span>
        <h3>{event.title}</h3>
        <p>📅 {event.date} &nbsp; · &nbsp; 🕒 {event.time}</p>
        <p>📍 {event.place}</p>
      </div>
      <Link to={`/events/${event.id}`} className="button button-outline">View event</Link>
    </div>
  );
}

function Events() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    loadEvents()
      .then((data) => active && setEvents(data))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const categories = ["All", ...new Set(events.map((event) => event.society).filter(Boolean))];
  const filtered = events.filter((event) =>
    (event.title.toLowerCase().includes(search.toLowerCase()) ||
      event.society.toLowerCase().includes(search.toLowerCase()) ||
      event.place.toLowerCase().includes(search.toLowerCase())) &&
    (category === "All" || event.society === category)
  );

  return (
    <>
      <PageHeading eyebrow="WHAT'S HAPPENING" title="Campus events" description="Find workshops, meetups and activities happening around campus." />
      <div className="filter-bar">
        <input aria-label="Search events" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search events, societies or venues..." />
        <select aria-label="Filter events by society" value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      {loading ? <p className="muted">Loading events...</p> :
        error ? <p className="form-message">Could not load events: {error}</p> :
        filtered.length ? <><p className="results-count">{filtered.length} events found</p><div className="event-list">{filtered.map((event) => <EventCard key={event.id} event={event} />)}</div></> :
        <div className="empty-state">No events match your search. Try another keyword or filter.</div>}
    </>
  );
}

function EventDetails({ user }) {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registered, setRegistered] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const [eventResult, societyResult, registrationResult] = await Promise.all([
        supabase.from("events").select("id, title, society_id, event_date, event_time, venue, description").eq("id", id).maybeSingle(),
        supabase.from("societies").select("id, name"),
        supabase.from("event_registrations").select("id").eq("event_id", id).eq("student_id", user.id).maybeSingle(),
      ]);
      if (!active) return;
      if (eventResult.error || societyResult.error || registrationResult.error) {
        setError(eventResult.error?.message || societyResult.error?.message || registrationResult.error?.message);
      } else if (!eventResult.data) {
        setError("This event could not be found.");
      } else {
        const row = eventResult.data;
        const societyName = (societyResult.data || []).find((s) => s.id === row.society_id)?.name || "Campus Society";
        setEvent({
          ...row,
          society: societyName,
          date: formatDate(row.event_date),
          time: formatTime(row.event_time),
          place: row.venue || "Venue to be announced",
          icon: row.society_id === "stem" ? "💡" : row.society_id === "literary" ? "📖" : row.society_id === "media" ? "📷" : "🎉",
        });
        setRegistered(Boolean(registrationResult.data));
      }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [id, user.id]);

  async function register() {
    setBusy(true);
    setMessage("");
    const { error: insertError } = await supabase.from("event_registrations").insert({
      student_id: user.id,
      event_id: event.id,
    });
    setBusy(false);
    if (insertError) {
      setMessage(insertError.code === "23505" ? "You are already registered for this event." : insertError.message);
      if (insertError.code === "23505") setRegistered(true);
      return;
    }
    setRegistered(true);
  }

  if (loading) return <p className="muted">Loading event...</p>;
  if (error) return <div className="empty-state">{error}<p><Link to="/events">← Back to events</Link></p></div>;

  return (
    <>
      <PageHeading eyebrow="EVENT INFORMATION" title={event.title} description={`Organised by ${event.society}`} />
      <div className="detail-card">
        <div className="detail-icon">{event.icon}</div>
        <h2>About this event</h2>
        <p>{event.description}</p>
        <div className="event-meta">
          <p>📅 <strong>Date:</strong> {event.date}</p>
          <p>🕒 <strong>Time:</strong> {event.time}</p>
          <p>📍 <strong>Venue:</strong> {event.place}</p>
        </div>
        {registered ? <div className="inline-success">✓ You are registered for this event.</div> :
          <button className="button button-primary" onClick={register} disabled={busy}>{busy ? "Registering..." : "Register for event →"}</button>}
        {message && <p className="form-message">{message}</p>}
      </div>
      <Link to="/events" className="text-link back-link">← Back to events</Link>
    </>
  );
}

function Memberships({ user }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const [requestResult, societyResult] = await Promise.all([
        supabase.from("membership_requests").select("id, society_id, reason, status, created_at").eq("student_id", user.id).order("created_at", { ascending: false }),
        supabase.from("societies").select("id, name, category"),
      ]);
      if (!active) return;
      if (requestResult.error || societyResult.error) {
        setError(requestResult.error?.message || societyResult.error?.message);
      } else {
        const societyMap = Object.fromEntries((societyResult.data || []).map((s) => [s.id, s]));
        setRequests((requestResult.data || []).map((request) => ({
          ...request,
          society: societyMap[request.society_id],
        })));
      }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [user.id]);

  return (
    <>
      <PageHeading eyebrow="YOUR COMMUNITIES" title="My memberships" description="Keep track of your society membership requests and statuses." />
      {loading ? <p className="muted">Loading your membership requests...</p> :
        error ? <p className="form-message">Could not load memberships: {error}</p> :
        requests.length ? requests.map((request) => (
          <div className="membership-card" key={request.id}>
            <div className="society-icon">{societyPresentation[request.society_id]?.icon || "🏛️"}</div>
            <div>
              <h3>{request.society?.name || "Society"}</h3>
              <p>Membership request · {request.reason}</p>
            </div>
            <span className="status-badge">{request.status || "Pending"}</span>
          </div>
        )) : <div className="empty-state">You have not requested to join any societies yet.<p><Link to="/societies">Explore societies →</Link></p></div>}
      <div className="empty-hint">Want to join another community? <Link to="/societies">Explore societies →</Link></div>
    </>
  );
}

function Notifications({ user }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function refreshNotifications() {
    const { data, error: queryError } = await supabase
      .from("notifications")
      .select("id, title, message, is_read, created_at")
      .eq("student_id", user.id)
      .order("created_at", { ascending: false });
    if (queryError) setError(queryError.message);
    else setNotifications(data || []);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error: queryError } = await supabase
        .from("notifications")
        .select("id, title, message, is_read, created_at")
        .eq("student_id", user.id)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (queryError) setError(queryError.message);
      else setNotifications(data || []);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [user.id]);

  async function markAllRead() {
    const unreadIds = notifications.filter((item) => !item.is_read).map((item) => item.id);
    if (!unreadIds.length) return;
    setBusy(true);
    const { error: updateError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .in("id", unreadIds)
      .eq("student_id", user.id);
    if (updateError) setError(updateError.message);
    else await refreshNotifications();
    setBusy(false);
  }

  async function markOneRead(notification) {
    if (notification.is_read) return;
    const { error: updateError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notification.id)
      .eq("student_id", user.id);
    if (updateError) setError(updateError.message);
    else setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, is_read: true } : item));
  }

  return (
    <>
      <PageHeading
        eyebrow="STAY UPDATED"
        title="Notifications"
        description="Important updates from your campus community."
        action={<button className="button button-outline" onClick={markAllRead} disabled={busy || !notifications.some((n) => !n.is_read)}>{busy ? "Updating..." : "Mark all as read"}</button>}
      />
      {loading ? <p className="muted">Loading notifications...</p> :
        error ? <p className="form-message">Could not load notifications: {error}</p> :
        notifications.length ? (
          <div className="notification-list">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={notification.is_read ? "notification read" : "notification"}
                onClick={() => markOneRead(notification)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") markOneRead(notification); }}
              >
                <span className="notification-icon">🔔</span>
                <div>
                  <strong>{notification.title}</strong>
                  <p>{notification.message}</p>
                  <small>{new Date(notification.created_at).toLocaleString()}</small>
                </div>
                {!notification.is_read && <span className="unread-dot"></span>}
              </div>
            ))}
          </div>
        ) : <div className="empty-state">You don't have any notifications yet.</div>}
    </>
  );
}


function Profile({ profile, user, onSave, onSignOut }) {
  const [name, setName] = useState(profile?.full_name || "");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setName(profile?.full_name || "");
  }, [profile]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setSaved("");
    setError("");

    const result = await onSave(name);
    setBusy(false);

    if (result.error) setError(result.error.message);
    else setSaved("Profile updated successfully.");
  }

  const initial = (name || "S").charAt(0).toUpperCase();

  return (
    <>
      <PageHeading
        eyebrow="YOUR ACCOUNT"
        title="My profile"
        description="Manage your student profile information."
      />

      <div className="profile-card">
        <div className="profile-top">
          <span className="profile-avatar">{initial}</span>
          <div>
            <h2>{name || "Student"}</h2>
            <p>CampusLoop Student</p>
          </div>
        </div>

        <form onSubmit={submit}>
          <label>Full name</label>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved("");
            }}
            required
          />

          <label>Email address</label>
          <input type="email" value={user?.email || ""} readOnly />

          <button className="button button-primary" disabled={busy}>
            {busy ? "Saving..." : "Save changes"}
          </button>

          {saved && <span className="inline-success">✓ {saved}</span>}
          {error && <p className="form-message">{error}</p>}
        </form>

        <div className="profile-logout-section">
          <h3>Account actions</h3>
          <p>Finished using CampusLoop? You can safely log out of your account.</p>
          <button
            type="button"
            className="button button-outline"
            onClick={onSignOut}
          >
            ↩ Log out
          </button>
        </div>
      </div>
    </>
  );
}

function NotFound() {
  return (
    <div className="empty-state">
      <h1>Page not found</h1>
      <p>The page you're looking for doesn't exist.</p>
      <Link to="/dashboard" className="button button-primary">Go to dashboard</Link>
    </div>
  );
}

function ProtectedLayout({ children, profile, user, onSignOut, theme, setTheme }) {
  return <Layout profile={profile} user={user} onSignOut={onSignOut} theme={theme} setTheme={setTheme}>{children}</Layout>;
}

function AppRoutes({ session, profile, authLoading, onLogin, onSignup, onSignOut, onSaveProfile, theme, setTheme }) {
  const navigate = useNavigate();
  if (authLoading) {
    return <div className="auth-wrap"><div className="auth-card"><p className="muted">Loading CampusLoop...</p></div></div>;
  }

  async function handleWebsiteLogout() {
  const result = await onSignOut();

  if (!result?.error) {
    navigate("/", { replace: true });
  }
}

const protectedPage = element => session
  ? <ProtectedLayout
      profile={profile}
      user={session?.user}
      onSignOut={handleWebsiteLogout}
      theme={theme}
      setTheme={setTheme}
    >
      {element}
    </ProtectedLayout>
  : <Navigate to="/login" replace />;

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={session ? <Navigate to="/dashboard" replace /> : <Login onLogin={onLogin} />} />
      <Route path="/signup" element={session ? <Navigate to="/dashboard" replace /> : <Signup onSignup={onSignup} />} />
      <Route path="/forgot-password" element={session ? <Navigate to="/dashboard" replace /> : <ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/dashboard" element={protectedPage(<Dashboard profile={profile} />)} />
      <Route path="/societies" element={protectedPage(<Societies />)} />
      <Route path="/societies/:id" element={protectedPage(<SocietyDetails />)} />
      <Route path="/join/:id" element={protectedPage(<JoinSociety user={session?.user} />)} />
      <Route path="/events" element={protectedPage(<Events />)} />
      <Route path="/events/:id" element={protectedPage(<EventDetails user={session?.user} />)} />
      <Route path="/memberships" element={protectedPage(<Memberships user={session?.user} />)} />
      <Route path="/notifications" element={protectedPage(<Notifications user={session?.user} />)} />
      <Route path="/profile" element={protectedPage(<Profile profile={profile} user={session?.user} onSave={onSaveProfile} onSignOut={handleWebsiteLogout} />)} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState(() => window.localStorage.getItem("campusloop-theme") || "light");

  useEffect(() => {
    window.localStorage.setItem("campusloop-theme", theme);
  }, [theme]);

  
useEffect(() => {
  let active = true;

  async function loadSession() {
    const { data, error } = await supabase.auth.getSession();

    if (!active) return;

    if (error) {
      console.error("Session error:", error.message);
    }

    setSession(data.session);
    setAuthLoading(false);
  }

  loadSession();

  const { data: listener } = supabase.auth.onAuthStateChange(
    (_event, newSession) => {
      if (active) {
        setSession(newSession);
        setAuthLoading(false);
      }
    }
  );

  return () => {
    active = false;
    listener.subscription.unsubscribe();
  };
}, []);


  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!session?.user) {
        setProfile(null);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, created_at")
        .eq("id", session.user.id)
        .maybeSingle();

      if (!active) return;
      if (error) console.error("Profile loading error:", error.message);
      setProfile(data || {
        id: session.user.id,
        full_name: session.user.user_metadata?.full_name || "",
        email: session.user.email || "",
      });
    }

    loadProfile();
    return () => { active = false; };
  }, [session]);

  async function handleLogin(email, password) {
    return await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
  }

  async function handleSignup(name, email, password) {
    return await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() } },
    });
  }

  async function handleSignOut() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    alert("Unable to log out: " + error.message);
  }

  return { error };
  }

  async function handleSaveProfile(name) {
    if (!session?.user) return { error: { message: "Please log in again." } };

    const { data, error } = await supabase
      .from("profiles")
      .update({ full_name: name.trim() })
      .eq("id", session.user.id)
      .select()
      .single();

    if (!error) {
      setProfile(data);
      await supabase.auth.updateUser({ data: { full_name: name.trim() } });
    }
    return { data, error };
  }

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppRoutes
        session={session}
        profile={profile}
        authLoading={authLoading}
        onLogin={handleLogin}
        onSignup={handleSignup}
        onSignOut={handleSignOut}
        onSaveProfile={handleSaveProfile}
        theme={theme}
        setTheme={setTheme}
      />
    </BrowserRouter>
  );
}
