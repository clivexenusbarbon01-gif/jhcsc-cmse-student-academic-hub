// ---------- State & persistence ----------
const storage = {
  get: (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? def; } catch { return def; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
  remove: (k) => localStorage.removeItem(k)
};











// Users & session
let users = storage.get('lc_users', []);
let currentUser = storage.get('lc_currentUser', null);










// Ensure constant admin account exists
if(!users.some(u => u.role === 'admin')){
  users.push({
    name: "Admin",
    program: "Others",
    year: "—",
    email: "admin@jhcsclakewood.edu.ph",
    password: "admin123",   // change in production
    initials: "AD",
    points: 0,
    badges: ["👑 Administrator"],
    role: "admin"
  });
  storage.set('lc_users', users);
}











// Data
let resources = storage.get('lc_resources', []);
let threads = storage.get('lc_threads', [
  {
    id: 't1', board: "General Board", title: "Welcome to the Campus Hub", startedBy: "Admin",
    posts: [
      {author: "Admin", program: "Others", year: "—", text: "Share your study materials and help each other thrive!", badges: []}
    ]
  }
]);
let tutors = storage.get('lc_tutors', [
  { id: 'u1', name: "Maria Santos", initials: "MS", program: "IT", topic: "Algorithms", availability: "Tue/Thu 4–6 PM" },
  { id: 'u2', name: "Juan Dela Cruz", initials: "JD", program: "Education", topic: "Math 101", availability: "Sat 9–11 AM" }
]);
let tutoringHistory = storage.get('lc_tutoringHistory', []);
let forumActivity = storage.get('lc_forumActivity', []);








// ---------- Navigation ----------
const navButtons = document.querySelectorAll('.nav-links button');
const sections = ['home','resources','leaderboard','forum','tutoring','dashboard'].map(id => document.getElementById(id));
function showSection(id){
  sections.forEach(sec => sec.classList.toggle('hidden', sec.id !== id));
  navButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.section === id));
  window.scrollTo({top:0, behavior:'smooth'});
}
navButtons.forEach(btn => btn.addEventListener('click', () => showSection(btn.dataset.section)));
document.getElementById('goResources')?.addEventListener('click', () => { applyFilters(); showSection('resources'); });








// ---------- Auth overlay ----------
const authOverlay = document.getElementById('authOverlay');
const authBtn = document.getElementById('authBtn');
const logoutBtn = document.getElementById('logoutBtn');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authTitle = document.getElementById('authTitle');

const openAuth = (mode='login') => {
  authTitle.textContent = mode === 'login' ? 'Login' : 'Create account';
  loginForm.classList.toggle('hidden', mode !== 'login');
  registerForm.classList.toggle('hidden', mode !== 'register');
  authOverlay.style.display = 'flex';
  authOverlay.setAttribute('aria-hidden','false');
};
const closeAuth = () => {
  authOverlay.style.display = 'none';
  authOverlay.setAttribute('aria-hidden','true');
};

authBtn.addEventListener('click', () => openAuth('login'));
document.getElementById('closeAuthBtn').addEventListener('click', closeAuth);
document.getElementById('showRegister').addEventListener('click', (e) => { e.preventDefault(); openAuth('register'); });
document.getElementById('backToLoginBtn').addEventListener('click', () => openAuth('login'));








// Login
document.getElementById('loginBtn').addEventListener('click', () => {
  const email = document.getElementById('loginEmail').value.trim();
  const pwd = document.getElementById('loginPassword').value.trim();
  if(!email || !pwd){ alert('Enter email and password.'); return; }
  const user = users.find(u => u.email === email && u.password === pwd);
  if(!user){ alert('Invalid credentials or account not found. Please register first.'); return; }
  currentUser = user;
  storage.set('lc_currentUser', currentUser);
  closeAuth();
  updateAuthUI();
  updateProfile();
  uploadHistoryRender();
  forumActivityRender();
  computeLeaderboard();
  renderTopContributors();
  renderThreads();
  renderTutors();
  renderUserSectionVisibility();
  applyFilters();
});









// Register (role: 'student')
document.getElementById('registerBtn').addEventListener('click', () => {
  const name = document.getElementById('regName').value.trim();
  const program = document.getElementById('regProgram').value;
  const year = document.getElementById('regYear').value;
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value.trim();
  if(!name || !email || !password){ alert('Please fill in name, email, and password.'); return; }
  if(!/@jhcsclakewood\.edu\.ph$/i.test(email)){ alert('Use your campus email (@jhcsclakewood.edu.ph).'); return; }
  if(users.some(u => u.email === email)){ alert('An account with this email already exists.'); return; }
  const initials = name.split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase();
  const user = { name, program, year, email, password, initials, points:0, badges:[], role:'student' };
  users.push(user);
  storage.set('lc_users', users);
  alert('Account created. You can now log in.');
  openAuth('login');
});







// Logout
logoutBtn.addEventListener('click', () => {
  storage.remove('lc_currentUser');
  currentUser = null;
  updateAuthUI();
  updateProfile();
  uploadHistoryRender();
  forumActivityRender();
  renderThreads();
  renderTutors();
  renderUserSectionVisibility();
  applyFilters();
});









// ---------- Guest restrictions & UI toggles ----------
function updateAuthUI(){
  const loggedIn = !!currentUser;
  document.getElementById('authBtn').classList.toggle('hidden', loggedIn);
  document.getElementById('logoutBtn').classList.toggle('hidden', !loggedIn);
  document.getElementById('guestBanner').classList.toggle('hidden', loggedIn);

  updateUploadButtons();
  updateForumButtons();
  updateTutoringButtons();
}

function updateUploadButtons(){
  const uploadBtn = document.getElementById('uploadResourceBtn');
  const anonBtn = document.getElementById('uploadAnonBtn');
  if(!uploadBtn || !anonBtn) return;
  if(currentUser){
    uploadBtn.classList.remove('hidden');
    anonBtn.classList.remove('hidden');
  } else {
    uploadBtn.classList.add('hidden');
    anonBtn.classList.add('hidden');
  }
}

function updateForumButtons(){
  const newThreadBtn = document.getElementById('newThreadBtn');
  const reportBtn = document.getElementById('reportContentBtn');
  if(!newThreadBtn || !reportBtn) return;
  if(currentUser){
    newThreadBtn.classList.remove('hidden');
    reportBtn.classList.remove('hidden');
  } else {
    newThreadBtn.classList.add('hidden');
    reportBtn.classList.add('hidden');
  }
}

function updateTutoringButtons(){
  const offerBtn = document.getElementById('offerTutoringBtn');
  const historyBtn = document.getElementById('viewTutoringHistoryBtn');
  if(!offerBtn || !historyBtn) return;
  if(currentUser){
    offerBtn.classList.remove('hidden');
    historyBtn.classList.remove('hidden');
  } else {
    offerBtn.classList.add('hidden');
    historyBtn.classList.add('hidden');
  }
}








// ---------- Modal helpers ----------
const modalOverlay = document.getElementById('modalOverlay');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalActions = document.getElementById('modalActions');
const closeModal = () => { modalOverlay.style.display='none'; modalOverlay.setAttribute('aria-hidden','true'); modalBody.innerHTML=''; modalActions.innerHTML=''; };
document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
const openModal = (title, bodyEl, actions=[]) => {
  modalTitle.textContent = title;
  modalBody.innerHTML = '';
  modalBody.appendChild(bodyEl);
  modalActions.innerHTML = '';
  actions.forEach(a => modalActions.appendChild(a));
  modalOverlay.style.display='flex';
  modalOverlay.setAttribute('aria-hidden','false');
};







// ---------- Resources ----------
const resourceList = document.getElementById('resourceList');
const filterProgram = document.getElementById('filterProgram');
const filterYear = document.getElementById('filterYear');
const filterCategory = document.getElementById('filterCategory');

function renderResources(list){
  resourceList.innerHTML = '';
  if(!currentUser){
    const guestMsg = document.createElement('div');
    guestMsg.className = 'muted';
    guestMsg.textContent = 'Login to unlock resource preview, download, and upload features.';
    resourceList.appendChild(guestMsg);
    return;
  }
  if(list.length === 0){
    const empty = document.createElement('div');
    empty.className = 'muted';
    empty.textContent = 'No resources yet. Be the first to upload!';
    resourceList.appendChild(empty);
    return;
  }
  list.forEach(r => {
    const card = document.createElement('div');
    card.className = 'resource';
    const avatar = document.createElement('div');
    const programClass = ({
      'Education': 'program-education',
      'IT': 'program-it',
      'Criminology': 'program-crim',
      'Agriculture': 'program-agri',
      'Others': 'program-others'
    })[r.program] || 'program-others';
    avatar.className = 'avatar ' + programClass;
    avatar.textContent = r.authorInitials ?? (r.author || 'AN').split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();

    const mid = document.createElement('div');
    const title = document.createElement('div');
    title.innerHTML = `<strong>${r.title}</strong> <span class="muted">by ${r.author || 'Anonymous'}</span>`;
    const tags = document.createElement('div'); tags.className='tags';
    const fileInfo = r.fileName ? `<span class="tag">File: ${r.fileName}</span>` : '';
    tags.innerHTML = `<span class="tag">${r.program}</span><span class="tag">${r.year}</span><span class="tag">${r.category}</span>${fileInfo}<span class="tag">Downloads: ${r.downloads||0}</span>`;
    mid.appendChild(title); mid.appendChild(tags);

    const actions = document.createElement('div');
    actions.className = 'resource-actions';
    const previewBtn = document.createElement('button'); previewBtn.className='btn secondary'; previewBtn.textContent='Preview';
    previewBtn.addEventListener('click', () => previewResource(r));
    const dlBtn = document.createElement('button'); dlBtn.className='btn'; dlBtn.textContent='Download';
    dlBtn.addEventListener('click', () => downloadResource(r));
    actions.appendChild(previewBtn); actions.appendChild(dlBtn);








    // Edit/Delete (owner or admin)
    if(currentUser && (r.author === currentUser.name || currentUser?.role === 'admin')){
      const editBtn = document.createElement('button'); editBtn.className='btn secondary'; editBtn.textContent='Edit';
      editBtn.addEventListener('click', () => openEditResourceForm(r));
      const delBtn = document.createElement('button'); delBtn.className='btn'; delBtn.style.background= 'var(--danger)'; delBtn.textContent='Delete';
      delBtn.addEventListener('click', () => deleteResource(r));
      actions.appendChild(editBtn); actions.appendChild(delBtn);
    }

    card.appendChild(avatar); card.appendChild(mid); card.appendChild(actions);
    resourceList.appendChild(card);
  });
}

function applyFilters(){
  const p = filterProgram.value;
  const y = filterYear.value;
  const c = filterCategory.value;
  const filtered = resources.filter(r =>
    (p? r.program===p : true) &&
    (y? r.year===y : true) &&
    (c? r.category===c : true)
  );
  renderResources(filtered);
}
[filterProgram, filterYear, filterCategory].forEach(el => el.addEventListener('change', applyFilters));

function previewResource(r){
  if(!currentUser){ openAuth('login'); alert('Please log in to preview resources.'); return; }
  const body = document.createElement('div');
  const textContent = document.createElement('div');
  textContent.style.whiteSpace = 'pre-wrap';
  textContent.textContent = r.content || '(No description)';
  const meta = document.createElement('div');
  meta.className = 'muted';
  meta.style.marginBottom = '6px';
  meta.textContent = `${r.program} • ${r.year} • ${r.category}`;
  body.appendChild(meta);
  body.appendChild(textContent);

  if(r.fileName && r.fileData && r.fileType){
    const fileSection = document.createElement('div');
    fileSection.style.marginTop = '12px';
    fileSection.innerHTML = `<strong>Attached file:</strong> ${r.fileName} (${r.fileType})`;
    if(r.fileType.startsWith('image/')){
      const img = document.createElement('img');
      img.src = r.fileData;
      img.alt = r.fileName;
      img.style.maxWidth = '100%';
      img.style.marginTop = '8px';
      fileSection.appendChild(img);
    } else {
      const note = document.createElement('div');
      note.className = 'muted';
      note.style.marginTop = '6px';
      note.textContent = 'Preview not available for this file type. Use Download.';
      fileSection.appendChild(note);
    }
    body.appendChild(fileSection);
  }

  const dl = document.createElement('button'); dl.className='btn'; dl.textContent='Download';
  dl.addEventListener('click', () => { downloadResource(r); closeModal(); });
  openModal(r.title, body, [dl]);
}

function downloadResource(r){
  if(!currentUser){ openAuth('login'); alert('Please log in to download resources.'); return; }
  r.downloads = (r.downloads||0)+1;
  storage.set('lc_resources', resources);
  applyFilters(); // refresh counts
  if(r.fileName && r.fileData){
    const a = document.createElement('a');
    a.href = r.fileData;
    a.download = r.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } else {
    alert('No file attached. Only counted as a view.');
  }
}

function requireLogin(action='perform this action'){
  if(!currentUser){
    openAuth('login');
    alert(`Please log in to ${action}.`);
    return false;
  }
  return true;
}

function fileToDataURL(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function openUploadForm({anonymous=false}={}){
  if(!requireLogin('upload')) return;
  const form = document.createElement('div');
  form.innerHTML = `
    <div class="field"><label>Title</label><input id="upTitle" placeholder="e.g., Calculus Reviewer" /></div>
    <div class="field"><label>Program</label>
      <select id="upProgram"><option>Education</option><option>IT</option><option>Criminology</option><option>Agriculture</option><option>Others</option></select>
    </div>
    <div class="field"><label>Year</label>
      <select id="upYear"><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option></select>
    </div>
    <div class="field"><label>Category</label>
      <select id="upCategory"><option>Reviewer</option><option>Notes</option><option>Assignment</option><option>Thesis</option></select>
    </div>
    <div class="field"><label>Description</label><textarea id="upContent" rows="5" placeholder="Short description, outline, or tips"></textarea></div>
    <div class="field"><label>Attach file</label><input id="upFile" type="file" /></div>
    <div class="muted">${anonymous? 'This upload will appear as Anonymous.' : 'Your name will be shown and may earn points.'}</div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const submit = document.createElement('button'); submit.className='btn'; submit.textContent='Upload';
  submit.addEventListener('click', async () => {
    const t = form.querySelector('#upTitle').value.trim();
    const prog = form.querySelector('#upProgram').value;
    const yr = form.querySelector('#upYear').value;
    const cat = form.querySelector('#upCategory').value;
    const cont = form.querySelector('#upContent').value.trim();
    const fileInput = form.querySelector('#upFile');
    if(!t || !cont){ alert('Please provide a title and description.'); return; }
    let fileName=null, fileType=null, fileData=null;
    if(fileInput.files && fileInput.files[0]){
      const file = fileInput.files[0];
      fileName = file.name; fileType = file.type || 'application/octet-stream';
      fileData = await fileToDataURL(file);
    }
    const newRes = {
      id: 'r'+Date.now(), title: t,
      author: anonymous? 'Anonymous' : (currentUser?.name),
      authorInitials: anonymous? 'AN' : (currentUser?.initials),
      program: prog, year: yr, category: cat, content: cont, downloads: 0,
      fileName, fileType, fileData
    };
    resources.unshift(newRes);
    storage.set('lc_resources', resources);
    applyFilters();
    uploadHistoryRender();
    addPoints(10);
    closeModal();
  });
  openModal(anonymous? 'Upload anonymously' : 'Upload resource', form, [cancel, submit]);
}
document.getElementById('uploadResourceBtn').addEventListener('click', () => openUploadForm({anonymous:false}));
document.getElementById('uploadAnonBtn').addEventListener('click', () => openUploadForm({anonymous:true}));

function openEditResourceForm(resource){
  if(!requireLogin('edit this resource')) return;
  if(resource.author !== currentUser.name && currentUser?.role !== 'admin'){ alert('You can only edit your own uploads.'); return; }
  const form = document.createElement('div');
  form.innerHTML = `
    <div class="field"><label>Title</label><input id="edTitle" value="${resource.title}" /></div>
    <div class="field"><label>Program</label>
      <select id="edProgram">
        <option ${resource.program==='Education'?'selected':''}>Education</option>
        <option ${resource.program==='IT'?'selected':''}>IT</option>
        <option ${resource.program==='Criminology'?'selected':''}>Criminology</option>
        <option ${resource.program==='Agriculture'?'selected':''}>Agriculture</option>
        <option ${resource.program==='Others'?'selected':''}>Others</option>
      </select>
    </div>
    <div class="field"><label>Year</label>
      <select id="edYear">
        <option ${resource.year==='1st Year'?'selected':''}>1st Year</option>
        <option ${resource.year==='2nd Year'?'selected':''}>2nd Year</option>
        <option ${resource.year==='3rd Year'?'selected':''}>3rd Year</option>
        <option ${resource.year==='4th Year'?'selected':''}>4th Year</option>
      </select>
    </div>
    <div class="field"><label>Category</label>
      <select id="edCategory">
        <option ${resource.category==='Reviewer'?'selected':''}>Reviewer</option>
        <option ${resource.category==='Notes'?'selected':''}>Notes</option>
        <option ${resource.category==='Assignment'?'selected':''}>Assignment</option>
        <option ${resource.category==='Thesis'?'selected':''}>Thesis</option>
      </select>
    </div>
    <div class="field"><label>Description</label><textarea id="edContent" rows="5">${resource.content||''}</textarea></div>
    <div class="field"><label>Replace file (optional)</label><input id="edFile" type="file" /></div>
    <div class="muted">Editing will update this item immediately.</div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const save = document.createElement('button'); save.className='btn'; save.textContent='Save changes';
  save.addEventListener('click', async () => {
    const t = form.querySelector('#edTitle').value.trim();
    const prog = form.querySelector('#edProgram').value;
    const yr = form.querySelector('#edYear').value;
    const cat = form.querySelector('#edCategory').value;
    const cont = form.querySelector('#edContent').value.trim();
    const fileInput = form.querySelector('#edFile');
    if(!t || !cont){ alert('Please provide a title and description.'); return; }
    resource.title = t;
    resource.program = prog;
    resource.year = yr;
    resource.category = cat;
    resource.content = cont;
    if(fileInput.files && fileInput.files[0]){
      const file = fileInput.files[0];
      resource.fileName = file.name;
      resource.fileType = file.type || 'application/octet-stream';
      resource.fileData = await fileToDataURL(file);
    }
    storage.set('lc_resources', resources);
    applyFilters();
    uploadHistoryRender();
    closeModal();
  });
  openModal('Edit resource', form, [cancel, save]);
}

function deleteResource(resource){
  if(!requireLogin('delete this resource')) return;
  if(resource.author !== currentUser.name && currentUser?.role !== 'admin'){ alert('You can only delete your own uploads.'); return; }
  const body = document.createElement('div');
  body.innerHTML = `
    <div>Are you sure you want to delete <strong>${resource.title}</strong>?</div>
    <div class="muted" style="margin-top:6px">This action cannot be undone.</div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const confirm = document.createElement('button'); confirm.className='btn'; confirm.style.background='var(--danger)'; confirm.textContent='Delete';
  confirm.addEventListener('click', () => {
    resources = resources.filter(r => r.id !== resource.id);
    storage.set('lc_resources', resources);
    applyFilters();
    uploadHistoryRender();
    closeModal();
  });
  openModal('Delete resource', body, [cancel, confirm]);
}




// ---------- Leaderboard & contributors ----------
const leaderboardList = document.getElementById('leaderboardList');
function computeLeaderboard(){
  const points = {};
  users.forEach(u => points[u.name] = u.points || 0);
  resources.forEach(r => { if(r.author && r.author!=='Anonymous'){ points[r.author] = (points[r.author]||0) + Math.min(20, 5 + Math.floor((r.downloads||0)/10)); } });
  tutoringHistory.forEach(s => { points[s.tutor] = (points[s.tutor]||0) + (s.status.startsWith('Completed')?15:5); });
  threads.forEach(t => t.posts.forEach(p => { points[p.author] = (points[p.author]||0) + 2; }));
  const entries = Object.entries(points).map(([name,pts]) => ({name, pts})).sort((a,b)=>b.pts-a.pts).slice(0,10);
  renderLeaderboard(entries);
  updateProfileRank(entries);
}
function renderLeaderboard(entries){
  leaderboardList.innerHTML = '';
  if(entries.length === 0){
    const empty = document.createElement('div'); empty.className='muted'; empty.textContent='No contributors yet.';
    leaderboardList.appendChild(empty); return;
  }
  entries.forEach(e => {
    const initials = e.name.split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase();
    const item = document.createElement('div'); item.className='lb-item';
    const avatar = document.createElement('div'); avatar.className='avatar program-others'; avatar.textContent=initials;
    const mid = document.createElement('div'); mid.innerHTML = `<div><strong>${e.name}</strong> <span class="muted">Campus</span></div><div class="badge">🏆 Top Contributor</div>`;
    const pts = document.createElement('div'); pts.className='lb-points'; pts.textContent = `${e.pts} pts`;
    item.appendChild(avatar); item.appendChild(mid); item.appendChild(pts);
    leaderboardList.appendChild(item);
  });
}








// ---------- Forum ----------
const threadList = document.getElementById('threadList');
function renderThreads(){
  threadList.innerHTML = '';
  if(!currentUser){
    const msg = document.createElement('div');
    msg.className = 'muted';
    msg.textContent = 'Login to view and participate in forum discussions.';
    threadList.appendChild(msg);
    return;
  }
  if(threads.length === 0){
    const empty = document.createElement('div'); empty.className='muted'; empty.textContent='No threads yet. Start one!';
    threadList.appendChild(empty); return;
  }
  threads.forEach(t => {
    const container = document.createElement('div'); container.className='thread';
    const header = document.createElement('div'); header.className='thread-header';
    const avatar = document.createElement('div'); avatar.className='avatar small program-it'; avatar.textContent = t.startedBy.split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase();
    const hmid = document.createElement('div');
    hmid.innerHTML = `<div><strong>${t.title}</strong></div><div class="muted">${t.board} • Started by ${t.startedBy}</div>`;
    header.appendChild(avatar); header.appendChild(hmid);

    const actions = document.createElement('div');
    actions.style.marginLeft = 'auto';
    actions.style.display = 'flex';
    actions.style.gap = '8px';
    if(currentUser && (currentUser.name === t.startedBy || currentUser?.role === 'admin')){
      const editBtn = document.createElement('button'); editBtn.className='btn secondary'; editBtn.textContent='Edit';
      editBtn.addEventListener('click', () => openEditThreadForm(t));
      const delBtn = document.createElement('button'); delBtn.className='btn'; delBtn.style.background='var(--danger)'; delBtn.textContent='Delete';
      delBtn.addEventListener('click', () => deleteThread(t));
      actions.appendChild(editBtn); actions.appendChild(delBtn);
    }
    header.appendChild(actions);

    const body = document.createElement('div'); body.className='thread-body';
    t.posts.forEach(p => {
      const post = document.createElement('div'); post.className='post';
      const pav = document.createElement('div'); pav.className='avatar small program-education'; pav.textContent = p.author.split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase();
      const pmid = document.createElement('div');
      pmid.innerHTML = `<div><strong>${p.author}</strong> <span class="muted">${p.program} • ${p.year}</span></div><div>${p.text}</div>`;
      if(p.badges && p.badges.length){ const b = document.createElement('div'); b.className='badge'; b.style.marginTop='6px'; b.textContent = p.badges[0]; pmid.appendChild(b); }
      post.appendChild(pav); post.appendChild(pmid);
      body.appendChild(post);
    });
    container.appendChild(header); container.appendChild(body);
    threadList.appendChild(container);
  });
}

function openNewThread(){
  if(!requireLogin('start a new thread')) return;
  const form = document.createElement('div');
  form.innerHTML = `
    <div class="field"><label>Board</label>
      <select id="ntBoard"><option>Education Board</option><option>IT Board</option><option>Criminology Board</option><option>Agriculture Board</option><option>General Board</option></select>
    </div>
    <div class="field"><label>Title</label><input id="ntTitle" placeholder="e.g., Math Reviewer Exchange" /></div>
    <div class="field"><label>First post</label><textarea id="ntPost" rows="5" placeholder="Start the discussion..."></textarea></div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const submit = document.createElement('button'); submit.className='btn'; submit.textContent='Create';
  submit.addEventListener('click', () => {
    const b = form.querySelector('#ntBoard').value;
    const t = form.querySelector('#ntTitle').value.trim();
    const p = form.querySelector('#ntPost').value.trim();
    if(!t || !p){ alert('Please provide a title and a first post.'); return; }
    const starter = currentUser.name;
    const newThread = {
      id: 't'+Date.now(), board: b, title: t, startedBy: starter,
      posts: [
        {author: starter, program: currentUser.program, year: currentUser.year || '—', text: p, badges: []}
      ]
    };
    threads.unshift(newThread);
    storage.set('lc_threads', threads);
    renderThreads();
    forumActivity.unshift({action: `Started “${t}”`});
    storage.set('lc_forumActivity', forumActivity);
    addPoints(5);
    closeModal();
  });
  openModal('New thread', form, [cancel, submit]);
}

function openReportContent(){
  if(!requireLogin('report content')) return;
  const form = document.createElement('div');
  form.innerHTML = `
    <div class="field"><label>Thread title</label><input id="rcTitle" placeholder="Which thread?" /></div>
    <div class="field"><label>Reason</label><textarea id="rcReason" rows="4" placeholder="Describe the issue..."></textarea></div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const submit = document.createElement('button'); submit.className='btn'; submit.textContent='Submit report';
  submit.addEventListener('click', () => {
    const title = form.querySelector('#rcTitle').value.trim();
    const reason = form.querySelector('#rcReason').value.trim();
    if(!title || !reason){ alert('Please include a title and a reason.'); return; }
    alert('Report submitted. Moderators will review.');
    closeModal();
  });
  openModal('Report content', form, [cancel, submit]);
}
document.getElementById('newThreadBtn').addEventListener('click', openNewThread);
document.getElementById('reportContentBtn').addEventListener('click', openReportContent);

function openEditThreadForm(thread){
  if(!requireLogin('edit this thread')) return;
  if(thread.startedBy !== (currentUser?.name) && currentUser?.role !== 'admin'){ alert('You can only edit your own threads.'); return; }
  const form = document.createElement('div');
  form.innerHTML = `
    <div class="field"><label>Title</label><input id="etTitle" value="${thread.title}" /></div>
    <div class="field"><label>Board</label>
      <select id="etBoard">
        <option ${thread.board==='Education Board'?'selected':''}>Education Board</option>
        <option ${thread.board==='IT Board'?'selected':''}>IT Board</option>
        <option ${thread.board==='Criminology Board'?'selected':''}>Criminology Board</option>
        <option ${thread.board==='Agriculture Board'?'selected':''}>Agriculture Board</option>
        <option ${thread.board==='General Board'?'selected':''}>General Board</option>
      </select>
    </div>
    <div class="muted">Posts remain unchanged.</div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const save = document.createElement('button'); save.className='btn'; save.textContent='Save changes';
  save.addEventListener('click', () => {
    const t = form.querySelector('#etTitle').value.trim();
    const b = form.querySelector('#etBoard').value;
    if(!t){ alert('Please provide a title.'); return; }
    thread.title = t;
    thread.board = b;
    storage.set('lc_threads', threads);
    renderThreads();
    closeModal();
  });
  openModal('Edit thread', form, [cancel, save]);
}

function deleteThread(thread){
  if(!requireLogin('delete this thread')) return;
  if(thread.startedBy !== (currentUser?.name) && currentUser?.role !== 'admin'){ alert('You can only delete your own threads.'); return; }
  const body = document.createElement('div');
  body.innerHTML = `
    <div>Delete thread <strong>${thread.title}</strong> and all its posts?</div>
    <div class="muted" style="margin-top:6px">This action cannot be undone.</div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const confirm = document.createElement('button'); confirm.className='btn'; confirm.style.background='var(--danger)'; confirm.textContent='Delete';
  confirm.addEventListener('click', () => {
    threads = threads.filter(t => t.id !== thread.id);
    storage.set('lc_threads', threads);
    renderThreads();
    closeModal();
  });
  openModal('Delete thread', body, [cancel, confirm]);

  








// ---------- Tutoring ----------
  const tutorList = document.getElementById('tutorList');
}
function renderTutors(){
  tutorList.innerHTML = '';
  if(!currentUser){
    const msg = document.createElement('div');
    msg.className = 'muted';
    msg.textContent = 'Login to offer tutoring or view your tutoring history.';
    tutorList.appendChild(msg);
    return;
  }
  if(tutors.length === 0){
    const empty = document.createElement('div'); empty.className='muted'; empty.textContent='No tutors available yet.';
    tutorList.appendChild(empty); return;
  }
  tutors.forEach(t => {
    const row = document.createElement('div'); row.className='tutor';
    const av = document.createElement('div'); av.className='avatar program-it'; av.textContent = t.initials;
    const mid = document.createElement('div');
    mid.innerHTML = `<div><strong>${t.name}</strong> <span class="muted">${t.program}, ${t.topic}</span></div><div class="muted">Available: ${t.availability}</div>`;
    const book = document.createElement('button'); book.className='btn'; book.textContent='Book';
    book.addEventListener('click', () => bookTutor(t));
    row.appendChild(av); row.appendChild(mid); row.appendChild(book);

    if(currentUser && (currentUser.name === t.name || currentUser?.role === 'admin')){
      const editBtn = document.createElement('button'); editBtn.className='btn secondary'; editBtn.textContent='Edit';
      editBtn.addEventListener('click', () => openEditTutorForm(t));
      const delBtn = document.createElement('button'); delBtn.className='btn'; delBtn.style.background='var(--danger)'; delBtn.textContent='Delete';
      delBtn.addEventListener('click', () => deleteTutor(t));
      row.appendChild(editBtn); row.appendChild(delBtn);
    }
    tutorList.appendChild(row);
  });
}

function bookTutor(t){
  if(!requireLogin('book tutoring')) return;
  const body = document.createElement('div');
  body.innerHTML = `
    <div class="muted" style="margin-bottom:6px">Booking with ${t.name} • ${t.topic}</div>
    <div class="field"><label>Date</label><input id="bkDate" type="date" /></div>
    <div class="field"><label>Time</label><input id="bkTime" type="time" /></div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const submit = document.createElement('button'); submit.className='btn'; submit.textContent='Confirm';
  submit.addEventListener('click', () => {
    const date = body.querySelector('#bkDate').value;
    const time = body.querySelector('#bkTime').value;
    if(!date || !time){ alert('Please select date and time.'); return; }
    tutoringHistory.unshift({ tutor: t.name, topic: t.topic, status: `Scheduled ${date} ${time}` });
    storage.set('lc_tutoringHistory', tutoringHistory);
    renderTutoringHistory();
    addPoints(3);
    closeModal();
  });
  openModal('Book tutoring', body, [cancel, submit]);
}

function offerTutoring(){
  if(!requireLogin('offer tutoring')) return;
  const form = document.createElement('div');
  form.innerHTML = `
    <div class="field"><label>Topic</label><input id="otTopic" placeholder="e.g., Data Structures" /></div>
    <div class="field"><label>Availability</label><input id="otAvail" placeholder="e.g., Fri 2–4 PM" /></div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const submit = document.createElement('button'); submit.className='btn'; submit.textContent='Publish';
  submit.addEventListener('click', () => {
    const topic = form.querySelector('#otTopic').value.trim();
    const avail = form.querySelector('#otAvail').value.trim();
    if(!topic || !avail){ alert('Please enter topic and availability.'); return; }
    tutors.unshift({
      id: 'u'+Date.now(),
      name: currentUser.name,
      initials: currentUser.initials,
      program: currentUser.program,
      topic, availability: avail
    });
    storage.set('lc_tutors', tutors);
    renderTutors();
    addPoints(8);
    closeModal();
  });
  openModal('Offer tutoring', form, [cancel, submit]);
}
document.getElementById('offerTutoringBtn').addEventListener('click', offerTutoring);
document.getElementById('viewTutoringHistoryBtn').addEventListener('click', () => {
  if(!requireLogin('view tutoring history')) return;
  openModal('Tutoring history', renderHistoryList(), []);
});
function renderHistoryList(){
  const body = document.createElement('div');
  if(tutoringHistory.length === 0){
    const empty = document.createElement('div'); empty.className='muted'; empty.textContent='No tutoring history yet.'; body.appendChild(empty);
    return body;
  }
  tutoringHistory.forEach(s => {
    const row = document.createElement('div'); row.className='dl-row';
    const av = document.createElement('div'); av.className='avatar small program-it'; av.textContent = s.tutor.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase();
    const txt = document.createElement('div'); txt.textContent = `${s.topic} — ${s.status}`;
    row.appendChild(av); row.appendChild(txt);
    body.appendChild(row);
  });
  return body;
}

function openEditTutorForm(tutor){
  if(!requireLogin('edit this tutoring offer')) return;
  if(tutor.name !== (currentUser?.name) && currentUser?.role !== 'admin'){ alert('You can only edit your own tutoring offers.'); return; }
  const form = document.createElement('div');
  form.innerHTML = `
    <div class="field"><label>Name</label><input id="etName" value="${tutor.name}" /></div>
    <div class="field"><label>Program</label>
      <select id="etProgram">
        <option ${tutor.program==='Education'?'selected':''}>Education</option>
        <option ${tutor.program==='IT'?'selected':''}>IT</option>
        <option ${tutor.program==='Criminology'?'selected':''}>Criminology</option>
        <option ${tutor.program==='Agriculture'?'selected':''}>Agriculture</option>
        <option ${tutor.program==='Others'?'selected':''}>Others</option>
      </select>
    </div>
    <div class="field"><label>Topic</label><input id="etTopic" value="${tutor.topic}" /></div>
    <div class="field"><label>Availability</label><input id="etAvail" value="${tutor.availability}" /></div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const save = document.createElement('button'); save.className='btn'; save.textContent='Save changes';
  save.addEventListener('click', () => {
    const name = form.querySelector('#etName').value.trim();
    const prog = form.querySelector('#etProgram').value;
    const topic = form.querySelector('#etTopic').value.trim();
    const avail = form.querySelector('#etAvail').value.trim();
    if(!name || !topic || !avail){ alert('Please fill out name, topic, and availability.'); return; }
    tutor.name = name;
    tutor.program = prog;
    tutor.topic = topic;
    tutor.availability = avail;
    tutor.initials = name.split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase();
    storage.set('lc_tutors', tutors);
    renderTutors();
    closeModal();
  });
  openModal('Edit tutoring offer', form, [cancel, save]);
}

function deleteTutor(tutor){
  if(!requireLogin('delete this tutoring offer')) return;
  if(tutor.name !== (currentUser?.name) && currentUser?.role !== 'admin'){ alert('You can only delete your own tutoring offers.'); return; }
  const body = document.createElement('div');
  body.innerHTML = `
    <div>Are you sure you want to delete the tutoring offer by <strong>${tutor.name}</strong> — <em>${tutor.topic}</em>?</div>
    <div class="muted" style="margin-top:6px">This action cannot be undone.</div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const confirm = document.createElement('button'); confirm.className='btn'; confirm.style.background='var(--danger)'; confirm.textContent='Delete';
  confirm.addEventListener('click', () => {
    tutors = tutors.filter(t => t.id !== tutor.id);
    storage.set('lc_tutors', tutors);
    renderTutors();
    closeModal();
  });
  openModal('Delete tutoring offer', body, [cancel, confirm]);

  









// ---------- Dashboard ----------
}
const tutoringSessionsEl = document.getElementById('tutoringSessions');
const uploadHistoryEl = document.getElementById('uploadHistory');
const forumActivityEl = document.getElementById('forumActivity');
const profileNameEl = document.getElementById('profileName');
const profileMetaEl = document.getElementById('profileMeta');
const profileAvatarEl = document.getElementById('profileAvatar');
const profileBadgesEl = document.getElementById('profileBadges');
const rankPointsEl = document.getElementById('profileRankPoints');

function renderTutoringHistory(){
  tutoringSessionsEl.innerHTML = '';
  if(tutoringHistory.length === 0){
    const empty = document.createElement('div'); empty.className='muted'; empty.textContent='No sessions yet.';
    tutoringSessionsEl.appendChild(empty); return;
  }
  tutoringHistory.forEach(s => {
    const row = document.createElement('div'); row.className='dl-row';
    const av = document.createElement('div'); av.className='avatar small program-it'; av.textContent = s.tutor.split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase();
    const txt = document.createElement('div'); txt.textContent = `${s.topic} — ${s.status}`;
    row.appendChild(av); row.appendChild(txt);
    tutoringSessionsEl.appendChild(row);
  });
}

function uploadHistoryRender(){
  uploadHistoryEl.innerHTML = '';
  if(!currentUser){
    const msg = document.createElement('div'); msg.className='muted'; msg.textContent='Login to see your uploads.';
    uploadHistoryEl.appendChild(msg); return;
  }
  const mine = resources.filter(r => r.author === currentUser.name);
  if(mine.length === 0){
    const empty = document.createElement('div'); empty.className='muted'; empty.textContent='You have no uploads yet.';
    uploadHistoryEl.appendChild(empty); return;
  }
  mine.forEach(r => {
    const row = document.createElement('div'); row.className='dl-row';
    const av = document.createElement('div'); av.className='avatar small program-education'; av.textContent = r.authorInitials || currentUser.initials;
    const txt = document.createElement('div'); txt.textContent = `${r.title} — ${r.downloads} downloads`;
    row.appendChild(av); row.appendChild(txt);
    uploadHistoryEl.appendChild(row);
  });
}

function forumActivityRender(){
  forumActivityEl.innerHTML = '';
  if(forumActivity.length === 0){
    const empty = document.createElement('div'); empty.className='muted'; empty.textContent = 'No forum activity yet.';
    forumActivityEl.appendChild(empty); return;
  }
  forumActivity.forEach(a => {
    const row = document.createElement('div'); row.className='dl-row';
    const av = document.createElement('div'); av.className='avatar small program-education'; av.textContent = (currentUser?.initials || 'US');
    const txt = document.createElement('div'); txt.textContent = a.action;
    row.appendChild(av); row.appendChild(txt);
    forumActivityEl.appendChild(row);
  });
}

function updateProfile(){
  if(!currentUser){
    profileNameEl.innerHTML = '<strong>Guest</strong>';
    profileMetaEl.textContent = 'Public viewer';
    profileAvatarEl.textContent = 'LC';
    profileAvatarEl.className = 'avatar program-others';
    profileBadgesEl.innerHTML = '';
    rankPointsEl.textContent = 'Leaderboard rank: — • Points: 0';
    return;
  }
  const user = currentUser;
  profileNameEl.innerHTML = `<strong>${user.name}</strong>`;
  profileMetaEl.textContent = `${user.program} • ${user.year}`;
  profileAvatarEl.textContent = user.initials;
  const programClass = ({
    'Education': 'program-education',
    'IT': 'program-it',
    'Criminology': 'program-crim',
    'Agriculture': 'program-agri',
    'Others': 'program-others'
  })[user.program] || 'program-others';
  profileAvatarEl.className = 'avatar ' + programClass;
  profileBadgesEl.innerHTML = '';
  (user.badges||[]).forEach(b => {
    const span = document.createElement('span'); span.className='badge'; span.textContent=b;
    profileBadgesEl.appendChild(span);
  });
  if(user.role === 'admin'){
    const span = document.createElement('span'); span.className='badge'; span.textContent='👑 Admin';
    profileBadgesEl.appendChild(span);
  }
  rankPointsEl.textContent = `Points: ${user.points ?? 0}`;
}

function updateProfileRank(entries){
  const user = currentUser;
  if(!user){ rankPointsEl.textContent = 'Leaderboard rank: — • Points: 0'; return; }
  const rank = entries.findIndex(e => e.name===user.name);
  const pts = entries.find(e => e.name===user.name)?.pts ?? (user.points||0);
  rankPointsEl.textContent = `Leaderboard rank: ${rank>=0? '#'+(rank+1) : '—'} • Points: ${pts}`;
}

function addPoints(n){
  if(!currentUser) return;
  currentUser.points = (currentUser.points||0) + n;
  users = users.map(u => u.email === currentUser.email ? currentUser : u);
  storage.set('lc_users', users);
  storage.set('lc_currentUser', currentUser);
  updateProfile();
  computeLeaderboard();
  renderTopContributors();
}










// ---------- Home contributors ----------
const topContributorsEl = document.getElementById('topContributors');
function renderTopContributors(){
  const points = {};
  users.forEach(u => points[u.name] = u.points || 0);
  resources.forEach(r => { if(r.author && r.author!=='Anonymous'){ points[r.author] = (points[r.author]||0) + Math.min(20, 5 + Math.floor((r.downloads||0)/10)); } });
  threads.forEach(t => t.posts.forEach(p => { points[p.author] = (points[p.author]||0) + 2; }));
  const entries = Object.entries(points).map(([name,pts]) => ({name, pts})).sort((a,b)=>b.pts-a.pts).slice(0,3);

  topContributorsEl.innerHTML = '';
  if(entries.length === 0){
    const empty = document.createElement('div'); empty.className='muted'; empty.textContent='No contributors yet.';
    topContributorsEl.appendChild(empty); return;
  }
  entries.forEach(e => {
    const initials = e.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase();
    const item = document.createElement('div'); item.className='lb-item';
    const av = document.createElement('div'); av.className='avatar program-education'; av.textContent=initials;
    const mid = document.createElement('div');
    mid.innerHTML = `<div><strong>${e.name}</strong> <span class="muted">Campus</span></div><div class="badge">⭐ Helpful Reviewer</div>`;
    const pts = document.createElement('div'); pts.className='lb-points'; pts.textContent = `${e.pts} pts`;
    item.appendChild(av); item.appendChild(mid); item.appendChild(pts);
    topContributorsEl.appendChild(item);
  });
}










// ---------- Admin: Manage Users ----------
function renderUserSectionVisibility(){
  const section = document.getElementById('adminManageUsers');
  if(currentUser?.role === 'admin'){
    section.classList.remove('hidden');
    renderUserList();
  } else {
    section.classList.add('hidden');
  }
}

function renderUserList(){
  const userListEl = document.getElementById('userList');
  userListEl.innerHTML = '';
  if(users.length === 0){
    userListEl.textContent = 'No users found.';
    return;
  }
  users.forEach(u => {
    const row = document.createElement('div');
    row.className = 'dl-row';
    const info = document.createElement('div');
    info.textContent = `${u.name} (${u.email}) — ${u.program}, ${u.year} [${u.role}]`;
    row.appendChild(info);

    if(u.role !== 'admin'){ // prevent editing/deleting the constant admin
      const editBtn = document.createElement('button');
      editBtn.className = 'btn secondary';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => openEditUserForm(u));

      const delBtn = document.createElement('button');
      delBtn.className = 'btn';
      delBtn.style.background = 'var(--danger)';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        if(confirm(`Delete user ${u.name}?`)){
          users = users.filter(x => x.email !== u.email);
          if(currentUser && currentUser.email === u.email){
            storage.remove('lc_currentUser');
            currentUser = null;
            updateAuthUI();
            updateProfile();
            renderUserSectionVisibility();
          }
          storage.set('lc_users', users);
          renderUserList();
          computeLeaderboard();
          renderTopContributors();
        }
      });

      row.appendChild(editBtn);
      row.appendChild(delBtn);
    }
    userListEl.appendChild(row);
  });
}

function openEditUserForm(user){
  const form = document.createElement('div');
  form.innerHTML = `
    <div class="field"><label>Name</label><input id="euName" value="${user.name}" /></div>
    <div class="field"><label>Program</label>
      <select id="euProgram">
        <option ${user.program==='Education'?'selected':''}>Education</option>
        <option ${user.program==='IT'?'selected':''}>IT</option>
        <option ${user.program==='Criminology'?'selected':''}>Criminology</option>
        <option ${user.program==='Agriculture'?'selected':''}>Agriculture</option>
        <option ${user.program==='Others'?'selected':''}>Others</option>
      </select>
    </div>
    <div class="field"><label>Year</label>
      <select id="euYear">
        <option ${user.year==='1st Year'?'selected':''}>1st Year</option>
        <option ${user.year==='2nd Year'?'selected':''}>2nd Year</option>
        <option ${user.year==='3rd Year'?'selected':''}>3rd Year</option>
        <option ${user.year==='4th Year'?'selected':''}>4th Year</option>
      </select>
    </div>
    <div class="field"><label>Password</label><input id="euPassword" type="password" value="${user.password}" /></div>
    <div class="muted">Changing the name updates their initials automatically.</div>
  `;
  const cancel = document.createElement('button'); cancel.className='btn secondary'; cancel.textContent='Cancel'; cancel.addEventListener('click', closeModal);
  const save = document.createElement('button'); save.className='btn'; save.textContent='Save changes';
  save.addEventListener('click', () => {
    const name = form.querySelector('#euName').value.trim();
    const program = form.querySelector('#euProgram').value;
    const year = form.querySelector('#euYear').value;
    const password = form.querySelector('#euPassword').value.trim();
    if(!name || !program || !year){ alert('Please fill out name, program, and year.'); return; }
    user.name = name;
    user.program = program;
    user.year = year;
    if(password) user.password = password;
    user.initials = name.split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase();

    users = users.map(u => u.email === user.email ? user : u);
    storage.set('lc_users', users);
    if(currentUser && currentUser.email === user.email){
      currentUser = user;
      storage.set('lc_currentUser', currentUser);
      updateProfile();
    }
    renderUserList();
    computeLeaderboard();
    renderTopContributors();
    closeModal();
  });
  openModal(`Edit User — ${user.email}`, form, [cancel, save]);
}










// ---------- Init ----------
function initialize(){
  updateAuthUI();
  applyFilters();
  renderThreads();
  renderTutors();
  renderTutoringHistory();
  uploadHistoryRender();
  forumActivityRender();
  updateProfile();
  computeLeaderboard();
  renderTopContributors();
  renderUserSectionVisibility();
  showSection('home');
}
initialize();










// Extra binding
document.getElementById('goResources')?.addEventListener('click', () => { applyFilters(); showSection('resources'); });
