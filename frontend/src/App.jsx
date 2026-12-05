import { useCallback, useEffect, useMemo, useState } from 'react';

const API_BASE = 'https://campus-connect-1-qn9d.onrender.com';

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(body?.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return body;
}

function Icon({ name, size = 18, ...props }) {
  const paths = {
    bolt: <path d="m13 2-3 8h7l-6 12 1-9H5l8-11Z" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    ticket: <><path d="M3 8a2 2 0 0 0 0 4v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4a2 2 0 0 1 0-4V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2Z" /><path d="M13 5v2m0 4v2m0 4v2" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-5 5" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    arrow: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.3 2.7L23 18l-2.7 1.3L19 22l-1.3-2.7L15 18l2.7-1.3L19 14Z" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>{paths[name] || paths.spark}</svg>;
}

function readStoredId() {
  try { return window.localStorage.getItem('quadpulse-user-id') || ''; } catch { return ''; }
}

function eventStatus(event) {
  const status = String(event?.status || 'open').toLowerCase();
  return status === 'full' ? 'full' : status;
}

function formatDate(value) {
  if (!value) return 'Date not provided';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function Notice({ children, tone = 'info', onClose }) {
  if (!children) return null;
  return <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
    <span>{children}</span>{onClose && <button className="icon-button notice-close" aria-label="Dismiss message" onClick={onClose}><Icon name="close" size={16} /></button>}
  </div>;
}

function App() {
  const [view, setView] = useState('discover');
  const [events, setEvents] = useState([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState('');
  const [userId, setUserId] = useState(readStoredId);
  const [userPickerOpen, setUserPickerOpen] = useState(false);
  const [userOptions, setUserOptions] = useState([]);
  const [userOptionsLoading, setUserOptionsLoading] = useState(false);
  const [userOptionsError, setUserOptionsError] = useState('');
  const [registrations, setRegistrations] = useState([]);
  const [registrationsLoading, setRegistrationsLoading] = useState(false);
  const [registrationsError, setRegistrationsError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All events');
  const [search, setSearch] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [eventDetail, setEventDetail] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [attendeeSearch, setAttendeeSearch] = useState('');
  const [attendeesLoading, setAttendeesLoading] = useState(false);
  const [attendeesError, setAttendeesError] = useState('');
  const [reportData, setReportData] = useState({});
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const [busyEvent, setBusyEvent] = useState('');
  const [notice, setNotice] = useState(null);
  const activeRole = view === 'organizer' ? 'organizer' : view === 'reports' ? 'admin' : 'student';
  const switchRole = (role) => {
    const roleViews = { student: 'discover', organizer: 'organizer', admin: 'reports' };
    setView(roleViews[role] || 'discover');
  };

  const refreshEvents = useCallback(async () => {
    setEventsLoading(true);
    setEventsError('');
    try {
      const data = await api('/api/events');
      setEvents(Array.isArray(data) ? data : []);
    } catch (error) {
      setEventsError(error.message || 'Could not load campus events.');
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const refreshRegistrations = useCallback(async (id = userId) => {
    if (!id.trim()) {
      setRegistrations([]);
      setRegistrationsError('');
      return;
    }
    setRegistrationsLoading(true);
    setRegistrationsError('');
    try {
      const data = await api(`/api/me/registrations?user_id=${encodeURIComponent(id.trim())}`);
      setRegistrations(Array.isArray(data) ? data : []);
    } catch (error) {
      setRegistrationsError(error.message || 'Could not load registrations.');
    } finally {
      setRegistrationsLoading(false);
    }
  }, [userId]);

  useEffect(() => { refreshEvents(); }, [refreshEvents]);
  useEffect(() => { if (userId) refreshRegistrations(userId); }, [userId, refreshRegistrations]);

  useEffect(() => {
    if (!userPickerOpen) return undefined;
    const dismissPicker = (event) => {
      if (!event.target.closest('.user-picker-container')) setUserPickerOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setUserPickerOpen(false);
    };
    document.addEventListener('pointerdown', dismissPicker);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissPicker);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [userPickerOpen]);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return events.filter((event) => {
      const categoryMatch = activeCategory === 'All events'
        || (activeCategory === 'Open' && eventStatus(event) === 'open')
        || (activeCategory === 'Full' && eventStatus(event) === 'full');
      const textMatch = !query || `${event.title || ''} ${event.id || ''} ${event.organizer_id || ''}`.toLowerCase().includes(query);
      return categoryMatch && textMatch;
    });
  }, [events, activeCategory, search]);

  const loadUserOptions = async () => {
    setUserPickerOpen(true);
    setUserOptionsLoading(true);
    setUserOptionsError('');
    try {
      const latestEvents = await api('/api/events');
      const eventList = Array.isArray(latestEvents) ? latestEvents : [];
      setEvents(eventList);
      const results = await Promise.allSettled(eventList.map((event) =>
        api(`/api/events/${encodeURIComponent(event.id)}/registrations`),
      ));
      const usersById = new Map();
      let failedLists = 0;
      results.forEach((result) => {
        if (result.status !== 'fulfilled' || !Array.isArray(result.value)) {
          failedLists += 1;
          return;
        }
        result.value.forEach((registration) => {
          const id = registration.user_id || registration.user?.id;
          if (id) usersById.set(id, { id, email: registration.user?.email || registration.email || '' });
        });
      });
      const options = [...usersById.values()].sort((a, b) => a.id.localeCompare(b.id));
      setUserOptions(options);
      if (failedLists === results.length && results.length > 0) {
        setUserOptionsError('Could not load user IDs from event registrations. Try opening the list again.');
      } else if (failedLists > 0) {
        setUserOptionsError(`Some event rosters could not load. Showing IDs from ${results.length - failedLists} available roster${results.length - failedLists === 1 ? '' : 's'}.`);
      } else if (!options.length) {
        setUserOptionsError('No user IDs are present in event registrations yet.');
      }
    } catch (error) {
      setUserOptions([]);
      setUserOptionsError(error.message || 'Could not load user IDs from the database.');
    } finally {
      setUserOptionsLoading(false);
    }
  };

  const selectUser = (id) => {
    setUserPickerOpen(false);
    setNotice({ tone: 'success', text: 'Loading registrations for the selected user ID.' });
    try { window.localStorage.setItem('quadpulse-user-id', id); } catch { /* Selection still works without browser storage. */ }
    if (id === userId) refreshRegistrations(id);
    else setUserId(id);
  };

  const registerForEvent = async (event) => {
    if (!userId.trim()) {
      setNotice({ tone: 'error', text: 'Enter a users.id above before registering.' });
      return;
    }
    setBusyEvent(event.id);
    setNotice(null);
    try {
      await api('/api/registrations', {
        method: 'POST',
        body: JSON.stringify({ user_id: userId.trim(), event_id: event.id }),
      });
      setNotice({ tone: 'success', text: `Registration created for “${event.title || 'this event'}”.` });
      await Promise.all([refreshEvents(), refreshRegistrations(userId)]);
      if (selectedEvent?.id === event.id) loadEventDetail(event.id, true);
    } catch (error) {
      setNotice({ tone: error.status === 409 ? 'warning' : 'error', text: error.message || 'Could not create registration.' });
    } finally {
      setBusyEvent('');
    }
  };

  const loadEventDetail = async (id, includeAttendees = view !== 'discover') => {
    setSelectedEvent(events.find((event) => event.id === id) || { id });
    setEventDetail(null);
    setAttendees([]);
    setAttendeeSearch('');
    setAttendeesError('');
    setAttendeesLoading(includeAttendees);
    try {
      const detail = await api(`/api/events/${encodeURIComponent(id)}`);
      setEventDetail(detail);
    } catch (error) {
      setEventsError(error.message || 'Could not load event details.');
    }
    if (includeAttendees) {
      try {
        const data = await api(`/api/events/${encodeURIComponent(id)}/registrations`);
        setAttendees(Array.isArray(data) ? data : []);
      } catch (error) {
        setAttendeesError(error.message || 'Could not load the attendee list.');
      } finally {
        setAttendeesLoading(false);
      }
    }
  };

  const loadReports = async () => {
    setReportLoading(true);
    setReportError('');
    try {
      const pairs = await Promise.all(events.map(async (event) => {
        const rows = await api(`/api/events/${encodeURIComponent(event.id)}/registrations`);
        return [event.id, Array.isArray(rows) ? rows : []];
      }));
      setReportData(Object.fromEntries(pairs));
    } catch (error) {
      setReportError(error.message || 'Could not load event registration totals.');
    } finally {
      setReportLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'reports' && events.length && !Object.keys(reportData).length && !reportLoading) loadReports();
    // loadReports intentionally runs when the reports page is first opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, events.length]);

  const reportRows = events.map((event) => ({ ...event, registrations: reportData[event.id] || [] }));
  const totalRegistrations = reportRows.reduce((sum, event) => sum + event.registrations.length, 0);
  const totalSeats = events.reduce((sum, event) => sum + (Number(event.capacity) || 0), 0);
  const registeredUsers = new Set(reportRows.flatMap((event) => event.registrations.map((row) => row.user_id).filter(Boolean))).size;
  const openCount = events.filter((event) => eventStatus(event) === 'open').length;
  const averageFill = totalSeats ? Math.round((totalRegistrations / totalSeats) * 100) : 0;
  const myEventIds = new Set(registrations.map((row) => row.event_id));
  const featuredEvent = filteredEvents.find((event) => eventStatus(event) !== 'full') || filteredEvents[0];
  const visibleAttendees = attendees.filter((row) => String(row.user_id || '').toLowerCase().includes(attendeeSearch.trim().toLowerCase()));

  const exportCsv = () => {
    const rows = [['event_id', 'title', 'organizer_id', 'registrations', 'capacity', 'status']];
    reportRows.forEach((event) => rows.push([
      event.id, event.title, event.organizer_id, event.registrations.length, event.capacity, event.status,
    ]));
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'quadpulse-campus-report.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const closeEvent = () => { setSelectedEvent(null); setEventDetail(null); setAttendees([]); };

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#home" onClick={() => setView('discover')} aria-label="QuadPulse home">
        <span className="brand-mark"><Icon name="bolt" size={23} /></span>
        <span className="brand-copy"><strong>QuadPulse</strong><small>CAMPUS EVENT CONNECT</small></span>
      </a>
      <div className="connection-pill"><span className="live-dot" />Live event feed <span className="pill-divider">·</span> No sign-in</div>
      <label className="role-picker" htmlFor="role-switcher"><span>VIEW AS</span><select id="role-switcher" value={activeRole} onChange={(event) => switchRole(event.target.value)} aria-label="Switch role view"><option value="student">Student</option><option value="organizer">Organizer</option><option value="admin">Admin</option></select></label>
      <div className="user-picker-container">
        <button type="button" className="user-picker user-picker-trigger" onClick={() => userPickerOpen ? setUserPickerOpen(false) : loadUserOptions()} aria-haspopup="listbox" aria-expanded={userPickerOpen}>
          <span className="user-picker-label"><Icon name="users" size={16} /><span>USER ID</span></span>
          <span className={`user-picker-value ${userId ? '' : 'user-picker-placeholder'}`}>{userId || 'Select your user ID'}</span>
          <span className={`picker-chevron ${userPickerOpen ? 'picker-chevron-open' : ''}`} aria-hidden="true">⌄</span>
        </button>
        {userPickerOpen && <div className="user-options-popover">
          <div className="user-options-heading"><strong>Select your user ID</strong><span>{userOptionsLoading ? 'Loading…' : `${userOptions.length} available`}</span></div>
          <p className="user-options-caption">IDs found in campus event registrations</p>
          {userOptionsError && <div className="user-options-message">{userOptionsError}</div>}
          {userOptionsLoading ? <div className="user-options-message">Loading IDs from event rosters…</div> : userOptions.length > 0 && <div className="user-options-list" role="listbox" aria-label="Available user IDs">
            {userOptions.map((user) => <button type="button" className={`user-option ${user.id === userId ? 'user-option-active' : ''}`} role="option" aria-selected={user.id === userId} key={user.id} onClick={() => selectUser(user.id)}><span className="user-option-icon"><Icon name="users" size={15} /></span><span className="user-option-copy"><strong>{user.id}</strong><small>{user.email || 'Email not provided'}</small></span>{user.id === userId && <span className="user-option-current">Selected</span>}</button>)}
          </div>}
          {!userOptionsLoading && <button type="button" className="user-options-refresh" onClick={loadUserOptions}><Icon name="refresh" size={14} /> Refresh available IDs</button>}
        </div>}
      </div>
    </header>

    <div className="workspace">
      <aside className="sidebar">
        <div className="sidebar-label">CAMPUS SPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={view === 'discover' ? 'nav-item active' : 'nav-item'} onClick={() => setView('discover')}><Icon name="search" /><span>Discover</span><Icon name="arrow" size={15} className="nav-arrow" /></button>
          <button className={view === 'organizer' ? 'nav-item active' : 'nav-item'} onClick={() => setView('organizer')}><Icon name="calendar" /><span>Event roster</span></button>
          <button className={view === 'reports' ? 'nav-item active' : 'nav-item'} onClick={() => setView('reports')}><Icon name="chart" /><span>Reports</span></button>
        </nav>
        <div className="sidebar-note"><span className="note-icon"><Icon name="spark" size={18} /></span><strong>Make campus<br />feel a little smaller.</strong><p>Find your next good idea, new friend, or favorite night.</p><span className="note-number">01 <i>/ 03</i></span></div>
        <div className="sidebar-foot"><span>PUBLIC CAMPUS FEED</span><span className="mono">API · CONNECTED</span></div>
      </aside>

      <main className="main-content">
        <div className="content-topline"><div className="breadcrumbs">QUADPULSE <span>/</span> {view === 'discover' ? 'EXPLORE' : view === 'organizer' ? 'EVENT ROSTER' : 'REPORTS'}</div><button className="refresh-button" onClick={() => { refreshEvents(); if (userId) refreshRegistrations(); if (view === 'reports') loadReports(); }} disabled={eventsLoading}><Icon name="refresh" size={15} /> Refresh data</button></div>
        {notice && <Notice tone={notice.tone} onClose={() => setNotice(null)}>{notice.text}</Notice>}

        {view === 'discover' && <>
          <section className="welcome-row">
            <div><div className="eyebrow"><span className="eyebrow-line" /> YOUR CAMPUS, IN MOTION</div><h1>Find your <span>people.</span><br />Find your thing.</h1><p className="intro">A better week starts with a plan. See what's happening around campus.</p></div>
            <div className="week-card"><span className="week-mark"><Icon name="spark" size={20} /></span><div><span className="micro-label">ON THE RADAR</span><strong>{events.length} campus {events.length === 1 ? 'event' : 'events'}</strong><small>Live from the event feed</small></div><span className="week-arrow"><Icon name="arrow" /></span></div>
          </section>

          <section className="discover-section">
            <div className="section-heading"><div><div className="eyebrow">THE CAMPUS CALENDAR</div><h2>Happening around you</h2></div><div className="event-count"><span className="live-dot" />{eventsLoading ? 'Syncing events…' : `${filteredEvents.length} EVENTS`}</div></div>
            <div className="toolbar"><div className="filter-tabs" role="group" aria-label="Filter events">
              {['All events', 'Open', 'Full'].map((category) => <button key={category} className={activeCategory === category ? 'filter-tab selected' : 'filter-tab'} onClick={() => setActiveCategory(category)}>{category}</button>)}
            </div><label className="search-box"><Icon name="search" size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events" aria-label="Search events" /></label></div>
            {eventsError && <Notice tone="error">{eventsError}</Notice>}
            {eventsLoading ? <div className="loading-grid"><div className="skeleton feature-skeleton" /><div className="skeleton" /><div className="skeleton" /></div>
              : filteredEvents.length ? <>
                {featuredEvent && <FeaturedEvent event={featuredEvent} registered={myEventIds.has(featuredEvent.id)} busy={busyEvent === featuredEvent.id} userId={userId} onOpen={() => loadEventDetail(featuredEvent.id, false)} onRegister={() => registerForEvent(featuredEvent)} />}
                <div className="event-grid">{filteredEvents.filter((event) => event.id !== featuredEvent?.id).map((event, index) => <EventCard key={event.id} event={event} registered={myEventIds.has(event.id)} busy={busyEvent === event.id} userId={userId} index={index} onOpen={() => loadEventDetail(event.id, false)} onRegister={() => registerForEvent(event)} />)}</div>
              </> : <EmptyState title="No events found" copy={search ? 'Try another search, or clear your filters.' : 'There are no events in this view yet.'} />}
          </section>

          <section className="my-registrations panel">
            <div className="panel-heading"><div><div className="eyebrow">YOUR PLANS</div><h2>My registrations</h2></div><div className="registration-results"><span className="result-count">{registrationsLoading ? 'Searching…' : `${registrations.length} matches`}</span><span className="api-label">GET /api/me/registrations</span></div></div>
            {!userId ? <div className="inline-empty"><span className="empty-icon"><Icon name="ticket" size={20} /></span><div><strong>Choose a user ID to see your registrations</strong><p>This is a public app. Enter the users.id you want to look up in the header.</p></div></div>
              : registrationsError ? <Notice tone="error">{registrationsError}</Notice>
                : registrationsLoading ? <p className="muted-text">Loading registrations…</p>
                  : <RegistrationList rows={registrations} events={events} onOpen={loadEventDetail} />}
          </section>
        </>}

        {view === 'organizer' && <section className="page-section">
          <div className="eyebrow"><span className="eyebrow-line" /> CAMPUS EVENT CONNECT</div><div className="page-title-row"><div><h1>Event <span>roster.</span></h1><p className="intro">Choose any event to fetch its attendee list from the public API.</p></div><span className="api-label">GET /api/events/:id/registrations</span></div>
          {eventsError && <Notice tone="error">{eventsError}</Notice>}
          <div className="organizer-layout"><div className="event-picker panel"><div className="panel-heading"><div><div className="eyebrow">EVENTS</div><h2>Campus-wide</h2></div><span className="count-chip">{events.length}</span></div>
            {eventsLoading ? <p className="muted-text">Loading events…</p> : events.map((event, index) => <button className={`roster-event ${selectedEvent?.id === event.id ? 'roster-active' : ''}`} key={event.id} onClick={() => loadEventDetail(event.id, true)}><span className={`roster-event-art art-${index % 4}`}><Icon name={index % 2 ? 'spark' : 'calendar'} size={19} /></span><span className="roster-event-copy"><strong>{event.title || 'Untitled event'}</strong><small>{String(event.id).slice(0, 14)}…</small></span><StatusBadge status={eventStatus(event)} /><Icon name="arrow" size={15} /></button>)}
          </div>
          <div className="attendee-panel panel"><div className="panel-heading"><div><div className="eyebrow">ATTENDEE LIST</div><h2>{selectedEvent?.title || 'Select an event'}</h2></div>{selectedEvent && <span className="count-chip">{attendees.length} people</span>}</div>
            {selectedEvent && !attendeesLoading && !attendeesError && attendees.length > 0 && <label className="roster-search"><Icon name="search" size={16} /><input value={attendeeSearch} onChange={(event) => setAttendeeSearch(event.target.value)} placeholder="Search attendee user ID" aria-label="Search attendee user IDs" /><span>{visibleAttendees.length} / {attendees.length}</span></label>}
            {!selectedEvent ? <EmptyState title="Your roster lives here" copy="Select an event to load its registrations and attendee details." compact /> : attendeesLoading ? <div className="table-loading">Fetching attendee list…</div> : attendeesError ? <Notice tone="error">{attendeesError}</Notice> : attendees.length === 0 ? <AttendeeTable rows={[]} /> : visibleAttendees.length === 0 ? <EmptyState title="No matching user IDs" copy="Try a different part of the attendee's ID." compact /> : <AttendeeTable rows={visibleAttendees} />}
            {selectedEvent && <p className="public-endpoint-note">Public endpoint · no sign-in or organizer check</p>}
          </div></div>
        </section>}

        {view === 'reports' && <section className="page-section">
          <div className="eyebrow"><span className="eyebrow-line" /> CAMPUS EVENT CONNECT</div><div className="page-title-row"><div><h1>Campus <span>reports.</span></h1><p className="intro">Live counts built from events and registration lists.</p></div><button className="primary-button" onClick={exportCsv} disabled={!events.length}><Icon name="download" size={16} /> Export CSV</button></div>
          {reportError && <Notice tone="error">{reportError}</Notice>}
          <div className="stats-grid"><StatCard label="TOTAL REGISTRATIONS" value={reportLoading ? '…' : totalRegistrations} detail="Across all campus events" icon="ticket" tone="blue" /><StatCard label="OPEN EVENTS" value={openCount} detail={`${events.length} total listed`} icon="calendar" tone="lime" /><StatCard label="CAPACITY FILLED" value={reportLoading ? '…' : `${averageFill}%`} detail={`${totalRegistrations} registrations · ${totalSeats} seats`} icon="chart" tone="peach" /><StatCard label="REGISTERED PEOPLE" value={reportLoading ? '…' : registeredUsers} detail="Unique user IDs in the rosters" icon="users" tone="lavender" /></div>
          <div className="report-panel panel"><div className="panel-heading"><div><div className="eyebrow">EVENTS & REGISTRATIONS</div><h2>Campus activity</h2></div><button className="text-button" onClick={loadReports} disabled={reportLoading}><Icon name="refresh" size={15} /> {reportLoading ? 'Updating' : 'Update totals'}</button></div>
            {reportLoading && !Object.keys(reportData).length ? <div className="table-loading">Fetching event rosters…</div> : <ReportTable rows={reportRows} onOpen={(id) => loadEventDetail(id, true)} />}
          </div>
          <p className="report-footnote">Counts are calculated in this browser from the endpoints. They are estimates if the event roster responses are incomplete.</p>
        </section>}

        <footer className="page-footer"><span>QUADPULSE <i>©</i> 2026</span><span>Built for the campus in all of us.</span><a href={API_BASE} target="_blank" rel="noreferrer">API STATUS <Icon name="arrow" size={12} /></a></footer>
      </main>
    </div>

    {selectedEvent && <EventDialog event={eventDetail || selectedEvent} loading={!eventDetail} attendees={attendees} onClose={closeEvent} onRegister={() => registerForEvent(eventDetail || selectedEvent)} registered={myEventIds.has(selectedEvent.id)} busy={busyEvent === selectedEvent.id} userId={userId} />}
  </div>;
}

function FeaturedEvent({ event, registered, busy, userId, onOpen, onRegister }) {
  const full = eventStatus(event) === 'full';
  return <article className="featured-card">
    <div className="featured-art"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-sun" /><div className="art-label"><span className="live-dot" /> FEATURED CAMPUS EVENT</div><div className="art-code">QP<span>/</span>01</div><div className="art-lines" /></div>
    <div className="featured-info"><div className="featured-top"><StatusBadge status={eventStatus(event)} /><span className="mono-id">{String(event.id || '').slice(0, 18)}</span></div><button className="title-button" onClick={onOpen}><h2>{event.title || 'Untitled event'}</h2></button><p className="event-description">A campus gathering is taking shape. Open the event for the details available from its live record.</p><div className="event-meta"><span><Icon name="users" size={16} /> Hosted by <strong>{event.organizer_id ? `${String(event.organizer_id).slice(0, 13)}…` : 'Campus community'}</strong></span><span><Icon name="calendar" size={16} /> Event details from API</span></div><div className="capacity-row"><span>Capacity</span><strong>{event.capacity ?? 'Not set'} <small>seats</small></strong></div><div className="progress-track"><span style={{ width: event.capacity && full ? '100%' : '8%' }} /></div><div className="featured-actions"><button className="text-button" onClick={onOpen}>View event details <Icon name="arrow" size={15} /></button><RegisterButton registered={registered} full={full} busy={busy} userId={userId} onClick={onRegister} /></div></div>
  </article>;
}

function EventCard({ event, registered, busy, userId, index, onOpen, onRegister }) {
  const status = eventStatus(event);
  return <article className={`event-card card-${index % 4}`}>
    <button className="event-card-art" onClick={onOpen} aria-label={`View ${event.title || 'event'} details`}><span className="art-stamp">{String(event.id || 'QP').slice(0, 2).toUpperCase()}</span><Icon name={index % 2 ? 'spark' : 'calendar'} size={29} /><span className="art-card-label">CAMPUS / {String(index + 2).padStart(2, '0')}</span></button>
    <div className="event-card-content"><div className="card-kicker"><StatusBadge status={status} /><span className="mono-id">{String(event.id || '').slice(0, 12)}…</span></div><button className="title-button" onClick={onOpen}><h3>{event.title || 'Untitled event'}</h3></button><p className="card-organizer"><Icon name="users" size={15} /> {event.organizer_id ? `Organizer ${String(event.organizer_id).slice(0, 10)}…` : 'Campus community'}</p><div className="card-bottom"><span className="capacity-copy">Capacity <strong>{event.capacity ?? '—'}</strong></span><RegisterButton registered={registered} full={status === 'full'} busy={busy} userId={userId} onClick={onRegister} compact /></div></div>
  </article>;
}

function RegisterButton({ registered, full, busy, userId, onClick, compact = false }) {
  const disabled = busy || (!registered && full);
  return <button className={`register-button ${registered ? 'is-registered' : ''} ${compact ? 'register-compact' : ''}`} disabled={disabled} onClick={onClick} title={!userId && !registered ? 'Enter a users.id to register' : undefined}>
    {busy ? 'Sending…' : registered ? 'Registered' : full ? 'Event full' : <>{compact ? 'RSVP' : 'Register'} <Icon name="arrow" size={15} /></>}
  </button>;
}

function StatusBadge({ status }) {
  const safeStatus = status || 'open';
  return <span className={`status-badge status-${String(safeStatus).toLowerCase()}`}><span />{safeStatus}</span>;
}

function RegistrationList({ rows, events, onOpen }) {
  if (!rows.length) return <div className="inline-empty"><span className="empty-icon"><Icon name="calendar" size={20} /></span><div><strong>No registrations found</strong><p>RSVP to an open event and your registration will appear here.</p></div></div>;
  return <div className="table-scroll"><table><thead><tr><th>EVENT</th><th>REGISTRATION ID</th><th>CREATED</th><th /></tr></thead><tbody>{rows.map((row) => {
    const event = events.find((item) => item.id === row.event_id);
    return <tr key={row.id}><td><strong>{event?.title || 'Event'}</strong><small>{String(row.event_id || '').slice(0, 22)}</small></td><td className="mono-cell">{row.id || '—'}</td><td>{formatDate(row.created_at)}</td><td><button className="row-link" onClick={() => onOpen(row.event_id)}>Details <Icon name="arrow" size={13} /></button></td></tr>;
  })}</tbody></table></div>;
}

function AttendeeTable({ rows }) {
  if (!rows.length) return <EmptyState title="No registrations yet" copy="The attendee list will appear here once the first person registers." compact />;
  return <div className="table-scroll"><table><thead><tr><th>REGISTRATION</th><th>USER ID</th><th>EMAIL</th><th>CREATED</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td className="mono-cell">{row.id || '—'}</td><td className="mono-cell">{row.user_id || '—'}</td><td>{row.user?.email || 'Not provided'}</td><td>{formatDate(row.created_at)}</td></tr>)}</tbody></table></div>;
}

function ReportTable({ rows, onOpen }) {
  if (!rows.length) return <EmptyState title="No events to report" copy="Event report rows will appear when the API returns events." compact />;
  return <div className="table-scroll"><table><thead><tr><th>EVENT</th><th>ORGANIZER ID</th><th>REGISTRATIONS / CAPACITY</th><th>FILL</th><th>STATUS</th><th /></tr></thead><tbody>{rows.map((event) => {
    const count = event.registrations.length;
    const capacity = Number(event.capacity) || 0;
    const fill = capacity ? Math.min(100, Math.round(count / capacity * 100)) : 0;
    return <tr key={event.id}><td><button className="table-event-link" onClick={() => onOpen(event.id)}><strong>{event.title || 'Untitled event'}</strong><small>{event.id}</small></button></td><td className="mono-cell">{event.organizer_id || '—'}</td><td>{count} / {capacity || '—'}</td><td><span className="fill-cell"><span className="mini-track"><i style={{ width: `${fill}%` }} /></span>{fill}%</span></td><td><StatusBadge status={eventStatus(event)} /></td><td><button className="row-link" onClick={() => onOpen(event.id)}>View <Icon name="arrow" size={13} /></button></td></tr>;
  })}</tbody></table></div>;
}

function StatCard({ label, value, detail, icon, tone }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon name={icon} size={19} /></div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><span className="stat-detail">{detail}</span></div>;
}

function EmptyState({ title, copy, compact = false }) {
  return <div className={`empty-state ${compact ? 'empty-compact' : ''}`}><span className="empty-icon"><Icon name="spark" size={20} /></span><strong>{title}</strong><p>{copy}</p></div>;
}

function EventDialog({ event, loading, attendees, onClose, onRegister, registered, busy, userId }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="event-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <div className="dialog-art"><div className="art-orbit orbit-one" /><div className="art-sun" /><span className="art-label"><span className="live-dot" /> EVENT RECORD</span><button className="icon-button dialog-close" onClick={onClose} aria-label="Close event details"><Icon name="close" /></button></div>
      <div className="dialog-content">{loading ? <p className="muted-text">Loading event details…</p> : <><div className="card-kicker"><StatusBadge status={eventStatus(event)} /><span className="mono-id">{event.id}</span></div><h2 id="dialog-title">{event.title || 'Untitled event'}</h2><p className="dialog-intro">The API returns the fields below for this event.</p><div className="detail-list"><Detail label="Event ID" value={event.id} /><Detail label="Organizer ID" value={event.organizer_id || 'Not provided'} /><Detail label="Capacity" value={event.capacity ?? 'Not set'} /><Detail label="Status" value={event.status || 'Not provided'} /></div><div className="dialog-actions"><RegisterButton registered={registered} full={eventStatus(event) === 'full'} busy={busy} userId={userId} onClick={onRegister} /><button className="text-button" onClick={onClose}>Close</button></div>{attendees.length > 0 && <p className="dialog-roster-note">{attendees.length} public registration{attendees.length === 1 ? '' : 's'} found.</p>}</>}</div>
    </section>
  </div>;
}

function Detail({ label, value }) {
  return <div className="detail-row"><span>{label}</span><strong>{value}</strong></div>;
}

export default App;
