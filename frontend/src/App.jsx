import { useEffect, useMemo, useState } from 'react';
import { api, saveSession, clearSession, getUser } from './api';
import { Snowflake, HeartHandshake, Package, HandHeart, LayoutDashboard, LogOut, Plus, Sparkles, ShieldCheck, MapPin, ArrowRight, Menu, X, CheckCircle2, Clock3, Gift } from 'lucide-react';

const categories = ['Blankets','Warm clothing','Food','Health essentials','Other'];
const emptyRequest = {title:'',category:'Blankets',description:'',city:'',quantity:1};
const emptyDonation = {item_name:'',category:'Blankets',quantity:1,city:'',description:''};

function App(){
  const [user,setUser] = useState(getUser());
  const [tab,setTab] = useState('overview');
  const [stats,setStats] = useState(null);
  const [requests,setRequests] = useState([]);
  const [donations,setDonations] = useState([]);
  const [loading,setLoading] = useState(false);
  const [notice,setNotice] = useState('');
  const [error,setError] = useState('');
  const [authMode,setAuthMode] = useState('login');
  const [auth,setAuth] = useState({name:'',email:'',password:''});
  const [request,setRequest] = useState(emptyRequest);
  const [donation,setDonation] = useState(emptyDonation);
  const [mobileOpen,setMobileOpen] = useState(false);

  const flash = (msg, bad=false) => { setNotice(bad?'':msg); setError(bad?msg:''); setTimeout(()=>{setNotice('');setError('')},4500); };
  async function refresh(){
    if(!user) return;
    setLoading(true);
    try{
      const [s,r,d] = await Promise.all([api('/api/dashboard/stats'),api('/api/requests'),api('/api/donations')]);
      setStats(s); setRequests(r); setDonations(d);
    }catch(e){ flash(e.message,true); }
    finally{setLoading(false);}
  }
  useEffect(()=>{ refresh(); },[user]);
  async function submitAuth(e){
    e.preventDefault(); setLoading(true);
    try{
      const path = authMode==='login'?'/api/auth/login':'/api/auth/register';
      const data = await api(path,{method:'POST',body:JSON.stringify(auth)});
      saveSession(data); setUser(data.user); flash(`Welcome, ${data.user.name}!`);
    }catch(e){flash(e.message,true)}finally{setLoading(false)}
  }
  async function submitRequest(e){
    e.preventDefault(); setLoading(true);
    try{
      await api('/api/requests',{method:'POST',body:JSON.stringify({...request,quantity:Number(request.quantity)})});
      setRequest(emptyRequest); flash('Your assistance request was submitted. AI suggestions are ready for coordinator review.'); await refresh();
    }catch(e){flash(e.message,true)}finally{setLoading(false)}
  }
  async function submitDonation(e){
    e.preventDefault(); setLoading(true);
    try{
      await api('/api/donations',{method:'POST',body:JSON.stringify({...donation,quantity:Number(donation.quantity)})});
      setDonation(emptyDonation); flash('Thank you! Your donation listing is now available.'); await refresh();
    }catch(e){flash(e.message,true)}finally{setLoading(false)}
  }
  async function changeStatus(id,status){
    try{await api(`/api/requests/${id}/status`,{method:'PATCH',body:JSON.stringify({status})});flash('Request status updated.');await refresh()}
    catch(e){flash(e.message,true)}
  }
  function logout(){clearSession();setUser(null);setStats(null);setRequests([]);setDonations([])}
  const nav = [
    ['overview','Overview',LayoutDashboard],['requests','Assistance requests',HandHeart],['donations','Donations',Gift]
  ];
  const pendingCount = stats?.pending_requests ?? 0;

  if(!user) return <div className="auth-shell">
    <div className="auth-art">
      <div className="brand light"><span className="brand-icon"><Snowflake/></span> wintercare</div>
      <div className="art-copy"><span className="eyebrow">COMMUNITY • KINDNESS • WARMTH</span><h1>A little warmth<br/>goes a long way.</h1><p>Bringing people who need winter essentials together with people ready to help.</p></div>
      <div className="art-bottom"><span>❄</span><span>Share warmth. Build hope.</span></div>
    </div>
    <div className="auth-panel">
      <div className="auth-card">
        <div className="mobile-brand brand"><span className="brand-icon"><Snowflake/></span> wintercare</div>
        <span className="eyebrow">WELCOME TO WINTERCARE</span>
        <h2>{authMode==='login'?'Welcome back':'Create your account'}</h2>
        <p className="muted">Sign in to support your community or request winter essentials.</p>
        <form onSubmit={submitAuth} className="stack">
          {authMode==='register'&&<label>Full name<input required minLength="2" value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})} placeholder="Your name"/></label>}
          <label>Email address<input required type="email" value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})} placeholder="you@example.com"/></label>
          <label>Password<input required minLength="8" type="password" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})} placeholder="At least 8 characters"/></label>
          <button className="btn primary full" disabled={loading}>{loading?'Please wait…':authMode==='login'?'Sign in':'Create account'} <ArrowRight size={17}/></button>
        </form>
        <p className="switch-auth">{authMode==='login'?"Don't have an account?":"Already have an account?"} <button onClick={()=>setAuthMode(authMode==='login'?'register':'login')}>{authMode==='login'?'Create one':'Sign in'}</button></p>
        <div className="demo-note"><ShieldCheck size={17}/><span>Demo administrator account is available for local evaluation. Do not use demo credentials in production.</span></div>
      </div>
    </div>
  </div>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen?'open':''}`}>
      <div className="brand"><span className="brand-icon"><Snowflake/></span> wintercare</div>
      <div className="side-label">WORKSPACE</div>
      <nav>{nav.map(([id,label,Icon])=><button key={id} className={`nav-item ${tab===id?'active':''}`} onClick={()=>{setTab(id);setMobileOpen(false)}}><Icon size={18}/>{label}{id==='requests'&&pendingCount>0&&user.role==='admin'&&<span className="nav-count">{pendingCount}</span>}</button>)}</nav>
      {user.role==='admin'&&<div className="admin-tag"><ShieldCheck size={16}/> Administrator access</div>}
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><HeartHandshake/></div><b>Every act of kindness matters.</b><span>Thank you for helping keep our community warm.</span></div><button className="nav-item logout" onClick={logout}><LogOut size={18}/> Sign out</button></div>
    </aside>
    {mobileOpen&&<button className="scrim" onClick={()=>setMobileOpen(false)} aria-label="Close menu"/>}
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={()=>setMobileOpen(!mobileOpen)}>{mobileOpen?<X/>:<Menu/>}</button><div className="crumb">Workspace <span>/</span> {nav.find(n=>n[0]===tab)?.[1]||'Overview'}</div><div className="profile"><div className="avatar">{user.name?.slice(0,1).toUpperCase()}</div><div><b>{user.name}</b><small>{user.role==='admin'?'Administrator':'Community member'}</small></div></div></header>
      <div className="content">
        {(notice||error)&&<div className={`toast ${error?'bad':''}`}>{error||notice}</div>}
        {tab==='overview'&&<><div className="welcome-row"><div><span className="eyebrow">THURSDAY, COMMUNITY CARE</span><h1>Good to see you, {user.name.split(' ')[0]} <span>✦</span></h1><p className="muted">Small acts of kindness can make a big difference this winter.</p></div><button className="btn primary" onClick={()=>setTab('requests')}><Plus size={17}/> New request</button></div>
          <section className="hero-banner"><div><span className="hero-kicker"><Sparkles size={14}/> WARMTH IS A TEAM EFFORT</span><h2>Let's make this winter<br/>warmer for everyone.</h2><p>Request what you need, share what you can, and help kindness travel further.</p><button className="btn white" onClick={()=>setTab('donations')}>Explore donations <ArrowRight size={16}/></button></div><div className="hero-art"><div className="sun-glow"/><div className="snowflake s1">❄</div><div className="snowflake s2">✳</div><div className="mittens">🧤</div><div className="scarf">〰</div></div></section>
          <div className="stat-grid">{[['Total requests',stats?.total_requests??'—',HandHeart],['Pending review',stats?.pending_requests??'—',Clock3],['Fulfilled requests',stats?.fulfilled_requests??'—',CheckCircle2],['Donation listings',stats?.donations_listed??'—',Package]].map(([label,value,Icon])=><div className="stat-card" key={label}><div className="stat-icon"><Icon size={19}/></div><span>{label}</span><strong>{value}</strong></div>)}</div>
          <div className="section-heading"><div><h3>Recent assistance requests</h3><p className="muted">Keep track of community needs.</p></div><button className="text-btn" onClick={()=>setTab('requests')}>View all <ArrowRight size={15}/></button></div>
          <RequestList requests={requests.slice(0,3)} admin={user.role==='admin'} onStatus={changeStatus}/>
        </>}
        {tab==='requests'&&<><div className="page-heading"><div><span className="eyebrow">COMMUNITY SUPPORT</span><h1>Assistance requests</h1><p className="muted">Tell us what winter essentials would help you.</p></div></div>
          <div className="two-col"><form className="panel form-panel" onSubmit={submitRequest}><div className="panel-title"><div className="panel-icon"><HandHeart/></div><div><h3>Request essentials</h3><p className="muted">Your request will be reviewed by a coordinator.</p></div></div><label>What do you need?<input required minLength="4" value={request.title} onChange={e=>setRequest({...request,title:e.target.value})} placeholder="e.g. Blankets for my family"/></label><div className="form-grid"><label>Category<select value={request.category} onChange={e=>setRequest({...request,category:e.target.value})}>{categories.map(c=><option>{c}</option>)}</select></label><label>Quantity<input type="number" min="1" max="1000" value={request.quantity} onChange={e=>setRequest({...request,quantity:e.target.value})}/></label></div><label>City<input required value={request.city} onChange={e=>setRequest({...request,city:e.target.value})} placeholder="Your city"/></label><label>Describe your need<textarea required minLength="10" value={request.description} onChange={e=>setRequest({...request,description:e.target.value})} placeholder="Share only what is needed to understand your request." rows="4"/></label><div className="ai-hint"><Sparkles size={17}/><span><b>AI-assisted review</b> — the app suggests a category and priority. A human coordinator makes the final decision.</span></div><button className="btn primary full" disabled={loading}>Submit request <ArrowRight size={16}/></button></form><div><div className="panel info-panel"><div className="info-illustration">🧣</div><h3>Asking for help is okay.</h3><p className="muted">Your information is used to coordinate assistance. Please don't include sensitive identity or financial details.</p><div className="info-line"><ShieldCheck size={17}/> Requests are visible to authorized coordinators.</div></div><div className="panel mini-panel"><h3>Your request activity</h3><p className="muted">You have submitted <b>{requests.length}</b> request(s).</p><div className="mini-number">{requests.filter(r=>r.status==='Fulfilled').length}<span> fulfilled</span></div></div></div></div>
          <div className="section-heading"><div><h3>{user.role==='admin'?'All community requests':'Your requests'}</h3><p className="muted">Status and AI review suggestions.</p></div></div><RequestList requests={requests} admin={user.role==='admin'} onStatus={changeStatus}/>
        </>}
        {tab==='donations'&&<><div className="page-heading"><div><span className="eyebrow">GIVE A LITTLE WARMTH</span><h1>Community donations</h1><p className="muted">Share winter essentials with someone who needs them.</p></div></div><div className="two-col"><form className="panel form-panel" onSubmit={submitDonation}><div className="panel-title"><div className="panel-icon"><Gift/></div><div><h3>List a donation</h3><p className="muted">Add items you can share with the community.</p></div></div><label>Item name<input required value={donation.item_name} onChange={e=>setDonation({...donation,item_name:e.target.value})} placeholder="e.g. Warm woollen blankets"/></label><div className="form-grid"><label>Category<select value={donation.category} onChange={e=>setDonation({...donation,category:e.target.value})}>{categories.map(c=><option>{c}</option>)}</select></label><label>Quantity<input type="number" min="1" max="1000" value={donation.quantity} onChange={e=>setDonation({...donation,quantity:e.target.value})}/></label></div><label>City<input required value={donation.city} onChange={e=>setDonation({...donation,city:e.target.value})} placeholder="Collection city"/></label><label>Description<textarea value={donation.description} onChange={e=>setDonation({...donation,description:e.target.value})} rows="3" placeholder="Condition, collection details, etc."/></label><button className="btn primary full" disabled={loading}>Publish donation <ArrowRight size={16}/></button></form><div className="donation-side"><div className="panel info-panel"><div className="info-illustration">🎁</div><h3>Give what you can.</h3><p className="muted">A spare blanket, a warm jacket, or a little time can make someone's winter brighter.</p></div><div className="panel"><h3>Available donations</h3><div className="mini-number">{donations.length}<span> listings</span></div></div></div></div><div className="section-heading"><div><h3>Available donations</h3><p className="muted">Items shared by community members.</p></div></div><div className="donation-grid">{donations.map(d=><div className="donation-card" key={d.id}><div className="donation-emoji">{d.category==='Blankets'?'🛏️':d.category==='Warm clothing'?'🧥':d.category==='Food'?'🥫':'🎁'}</div><div className="donation-body"><span className="pill green">{d.category}</span><h3>{d.item_name}</h3><p className="muted">{d.description||'Shared with care.'}</p><div className="donation-meta"><span><Package size={14}/> Qty {d.quantity}</span><span><MapPin size={14}/> {d.city}</span></div></div></div>)}</div></>}
        {loading&&<div className="loading-line">Updating your workspace…</div>}
      </div>
    </main>
  </div>;
}

function RequestList({requests,admin,onStatus}){
  if(!requests.length) return <div className="empty-state"><HandHeart size={28}/><b>No requests yet</b><span>New assistance requests will appear here.</span></div>;
  return <div className="request-list">{requests.map(r=><article className="request-card" key={r.id}><div className="request-symbol">{r.category==='Blankets'?'🛏️':r.category==='Warm clothing'?'🧥':r.category==='Food'?'🥫':'🎁'}</div><div className="request-main"><div className="request-title-row"><h3>{r.title}</h3><span className={`pill ${r.priority==='High'?'orange':'blue'}`}>{r.priority} priority suggestion</span></div><p className="muted">{r.description}</p><div className="request-meta"><span><MapPin size={14}/> {r.city}</span><span><Package size={14}/> Qty {r.quantity}</span><span><Clock3 size={14}/> {new Date(r.created_at).toLocaleDateString()}</span></div><div className="ai-reason"><Sparkles size={14}/><span>AI review: {r.ai_reason}</span></div></div><div className="request-actions"><span className={`pill ${r.status==='Fulfilled'?'green':r.status==='Rejected'?'red':'gray'}`}>{r.status}</span>{admin&&<select aria-label="Update request status" value={r.status} onChange={e=>onStatus(r.id,e.target.value)}>{['Pending','Under Review','Approved','Fulfilled','Rejected'].map(s=><option>{s}</option>)}</select>}</div></article>)}</div>;
}
export default App;
