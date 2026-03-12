import { useState, useEffect, useCallback } from "react";

const PRIORITY_COLORS = {
  high:   { bg: "#FF4B4B22", border: "#FF4B4B", text: "#FF4B4B", label: "긴급" },
  medium: { bg: "#FF9F0A22", border: "#FF9F0A", text: "#FF9F0A", label: "보통" },
  low:    { bg: "#30D15822", border: "#30D158", text: "#30D158", label: "낮음" },
};
const CATEGORY_COLORS = ["#007AFF","#5856D6","#FF2D55","#FF9500","#34C759","#00C7BE","#AF52DE"];
function hashColor(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) & 0xFFFFFF;
  return CATEGORY_COLORS[h % CATEGORY_COLORS.length];
}

const SEED_MEMBERS = [
  { id: "admin", name: "관리자 (나)", role: "admin", email: "admin@company.com", parentId: null },
  { id: "m1", name: "김철수", role: "member", email: "chulsoo@partner.com", parentId: null },
  { id: "m2", name: "이영희", role: "member", email: "younghee@partner.com", parentId: null },
  { id: "m3", name: "박민준 (하위)", role: "sub", email: "minjun@partner.com", parentId: "m1" },
  { id: "m4", name: "최지원 (하위)", role: "sub", email: "jiwon@partner.com", parentId: "m2" },
];

const SEED_TASKS = [
  { id: "t1", title: "Q2 전략 보고서 작성", description: "2분기 전략 방향 문서화", date: "2025-03-15", time: "10:00", priority: "high", assignees: ["admin","m1","m2"], createdBy: "admin", completedBy: [], sharedWith: ["admin","m1","m2"], notify: "email", category: "보고서", },
  { id: "t2", title: "협력사 미팅 준비", description: "협력사 방문 일정 조율 및 자료 준비", date: "2025-03-18", time: "14:00", priority: "medium", assignees: ["admin","m2"], createdBy: "admin", completedBy: ["m2"], sharedWith: ["admin","m2"], notify: "push", category: "미팅", },
  { id: "t3", title: "시스템 테스트 진행", description: "신규 기능 QA 테스트", date: "2025-03-20", time: "09:00", priority: "low", assignees: ["m1","m3"], createdBy: "m1", completedBy: ["m1","m3"], sharedWith: ["m1","m3"], notify: "none", category: "개발", },
];

async function loadStorage(key) {
  try { const r = await window.storage.get(key, true); return r ? JSON.parse(r.value) : null; } catch { return null; }
}
async function saveStorage(key, val) {
  try { await window.storage.set(key, JSON.stringify(val), true); } catch {}
}

function Avatar({ member, size = 28, border = false }) {
  if (!member) return null;
  const col = hashColor(member.id);
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: col + "33", border: border ? `2px solid ${col}` : "2px solid #1c1c1e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.42, fontWeight: 700, color: col, flexShrink: 0, boxSizing: "border-box" }}>
      {member.name.slice(0,1)}
    </div>
  );
}

function Toast({ notifications, onClose }) {
  return (
    <div style={{ position: "fixed", bottom: 24, right: 16, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, maxWidth: 320 }}>
      {notifications.map(n => (
        <div key={n.id} style={{ background: "#1c1c1e", border: "1px solid #2c2c2e", borderLeft: `4px solid ${n.color||"#007AFF"}`, borderRadius: 12, padding: "12px 14px", display: "flex", gap: 10, alignItems: "flex-start", boxShadow: "0 8px 32px #00000088", animation: "slideIn .25s ease" }}>
          <div style={{ fontSize: 18 }}>{n.icon||"🔔"}</div>
          <div style={{ flex: 1 }}>
            <div style={{ color: "#f2f2f7", fontWeight: 700, fontSize: 13 }}>{n.title}</div>
            <div style={{ color: "#8e8e93", fontSize: 12, marginTop: 2 }}>{n.body}</div>
          </div>
          <button onClick={() => onClose(n.id)} style={{ background: "none", border: "none", color: "#636366", cursor: "pointer", fontSize: 18, padding: 0, lineHeight: 1, flexShrink: 0 }}>×</button>
        </div>
      ))}
    </div>
  );
}

function TaskCard({ task, members, currentUser, onComplete, onDelete, onEdit }) {
  const p = PRIORITY_COLORS[task.priority];
  const assigneeMembers = task.assignees.map(id => members.find(m => m.id === id)).filter(Boolean);
  const allCompleted = task.assignees.every(id => task.completedBy.includes(id));
  const myCompleted = task.completedBy.includes(currentUser.id);
  const pct = task.assignees.length ? Math.round(task.completedBy.length / task.assignees.length * 100) : 0;
  const isOverdue = new Date(`${task.date}T${task.time||"00:00"}`) < new Date() && !allCompleted;

  return (
    <div style={{ background: "#1c1c1e", border: `1px solid ${allCompleted ? "#2c2c2e" : p.border+"55"}`, borderRadius: 16, padding: "14px 14px 14px 18px", opacity: allCompleted ? 0.5 : 1, transition: "all .2s", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: p.border, borderRadius: "16px 0 0 16px" }} />
      
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20, background: p.bg, color: p.text }}>{p.label}</span>
            <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: hashColor(task.category)+"22", color: hashColor(task.category) }}>{task.category}</span>
            {isOverdue && <span style={{ fontSize: 11, color: "#FF4B4B", fontWeight: 700 }}>⚠ 기한초과</span>}
            {allCompleted && <span style={{ fontSize: 11, color: "#30D158", fontWeight: 700 }}>✅ 전체완료</span>}
          </div>
          <div style={{ color: allCompleted ? "#636366" : "#f2f2f7", fontWeight: 700, fontSize: 15, marginTop: 6, textDecoration: allCompleted ? "line-through" : "none" }}>{task.title}</div>
          {task.description && <div style={{ color: "#636366", fontSize: 12, marginTop: 4, lineHeight: 1.4 }}>{task.description}</div>}
        </div>
        <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
          {(currentUser.role === "admin" || task.createdBy === currentUser.id) && (
            <>
              <button onClick={() => onEdit(task)} style={{ background: "#2c2c2e", border: "none", borderRadius: 8, padding: "5px 8px", color: "#8e8e93", cursor: "pointer", fontSize: 12 }}>✏️</button>
              <button onClick={() => onDelete(task.id)} style={{ background: "#2c2c2e", border: "none", borderRadius: 8, padding: "5px 8px", color: "#FF4B4B", cursor: "pointer", fontSize: 12 }}>🗑</button>
            </>
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
        <span style={{ color: "#8e8e93", fontSize: 12 }}>📅 {task.date}</span>
        <span style={{ color: "#8e8e93", fontSize: 12 }}>🕐 {task.time}</span>
        <span style={{ color: "#8e8e93", fontSize: 12 }}>{task.notify === "email" ? "📧 이메일" : task.notify === "push" ? "🔔 푸시" : "🔕 없음"}</span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12 }}>
        <div style={{ display: "flex" }}>
          {assigneeMembers.map((m, i) => (
            <div key={m.id} style={{ marginLeft: i ? -8 : 0, position: "relative" }}>
              <Avatar member={m} size={26} border />
              {task.completedBy.includes(m.id) && <div style={{ position: "absolute", bottom: -2, right: -2, background: "#30D158", borderRadius: "50%", width: 10, height: 10, border: "1.5px solid #1c1c1e", display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: 6, color: "#fff" }}>✓</span></div>}
            </div>
          ))}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ height: 4, background: "#2c2c2e", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? "#30D158" : "#007AFF", borderRadius: 2, transition: "width .4s" }} />
          </div>
          <div style={{ color: "#636366", fontSize: 11, marginTop: 2 }}>{pct}% 완료 ({task.completedBy.length}/{task.assignees.length}명)</div>
        </div>
      </div>

      {task.assignees.includes(currentUser.id) && (
        <button onClick={() => onComplete(task.id)} style={{ marginTop: 10, width: "100%", background: myCompleted ? "#30D15822" : "#007AFF22", border: `1px solid ${myCompleted ? "#30D158" : "#007AFF"}55`, borderRadius: 10, padding: "8px 0", color: myCompleted ? "#30D158" : "#007AFF", fontWeight: 700, fontSize: 13, cursor: "pointer", transition: "all .2s" }}>
          {myCompleted ? "✅ 완료됨 (취소하려면 클릭)" : "☐ 완료 처리하기"}
        </button>
      )}
    </div>
  );
}

function Modal({ children, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000aa", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: "#1c1c1e", border: "1px solid #2c2c2e", borderRadius: 20, padding: 22, width: "100%", maxWidth: 480, maxHeight: "88vh", overflowY: "auto" }}>
        {children}
      </div>
    </div>
  );
}

function TaskForm({ members, currentUser, initial, onSave, onClose }) {
  const visibleMembers = currentUser.role === "admin" ? members : members.filter(m => m.id === currentUser.id || m.parentId === currentUser.id);
  const [form, setForm] = useState(initial || { title: "", description: "", date: "", time: "09:00", priority: "medium", category: "업무", assignees: [currentUser.id], notify: "push" });
  const toggleAssignee = id => setForm(f => ({ ...f, assignees: f.assignees.includes(id) ? f.assignees.filter(x => x !== id) : [...f.assignees, id] }));
  const handleSave = () => { if (!form.title || !form.date) { alert("제목과 날짜를 입력하세요."); return; } onSave({ ...form, sharedWith: form.assignees }); onClose(); };
  const inp = { background: "#2c2c2e", border: "1px solid #3a3a3c", borderRadius: 10, padding: "10px 12px", color: "#f2f2f7", fontSize: 14, width: "100%", boxSizing: "border-box" };
  const lbl = { color: "#8e8e93", fontSize: 12, fontWeight: 600, marginBottom: 4, display: "block" };
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <h3 style={{ color: "#f2f2f7", margin: 0, fontSize: 17, fontWeight: 800 }}>{initial ? "일정 수정" : "새 일정 등록"}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "#8e8e93", fontSize: 22, cursor: "pointer" }}>×</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <div><label style={lbl}>제목 *</label><input style={inp} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="일정 제목 입력" /></div>
        <div><label style={lbl}>설명</label><textarea style={{ ...inp, minHeight: 68, resize: "vertical" }} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="상세 내용" /></div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={lbl}>날짜 *</label><input type="date" style={inp} value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} /></div>
          <div style={{ flex: 1 }}><label style={lbl}>시간</label><input type="time" style={inp} value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} /></div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}><label style={lbl}>우선순위</label><select style={inp} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}><option value="high">긴급</option><option value="medium">보통</option><option value="low">낮음</option></select></div>
          <div style={{ flex: 1 }}><label style={lbl}>카테고리</label><input style={inp} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="보고서, 미팅..." /></div>
        </div>
        <div>
          <label style={lbl}>담당자 선택</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            {visibleMembers.map(m => (
              <button key={m.id} onClick={() => toggleAssignee(m.id)} style={{ display: "flex", alignItems: "center", gap: 6, background: form.assignees.includes(m.id) ? "#007AFF22" : "#2c2c2e", border: `1px solid ${form.assignees.includes(m.id) ? "#007AFF" : "#3a3a3c"}`, borderRadius: 20, padding: "5px 10px", cursor: "pointer", color: form.assignees.includes(m.id) ? "#007AFF" : "#8e8e93", fontSize: 12, fontWeight: 600 }}>
                <Avatar member={m} size={18} />{m.name}{m.role === "sub" && <span style={{ fontSize: 9, color: "#636366" }}>하위</span>}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label style={lbl}>알림 방식</label>
          <div style={{ display: "flex", gap: 7 }}>
            {[["push","🔔 푸시 알림"],["email","📧 이메일"],["none","🔕 없음"]].map(([v, l]) => (
              <button key={v} onClick={() => setForm(f => ({ ...f, notify: v }))} style={{ flex: 1, background: form.notify === v ? "#007AFF22" : "#2c2c2e", border: `1px solid ${form.notify === v ? "#007AFF" : "#3a3a3c"}`, borderRadius: 10, padding: "8px 4px", color: form.notify === v ? "#007AFF" : "#8e8e93", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>{l}</button>
            ))}
          </div>
        </div>
        <button onClick={handleSave} style={{ background: "#007AFF", border: "none", borderRadius: 12, padding: "12px 0", color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", marginTop: 2 }}>
          {initial ? "저장하기" : "일정 등록하기"}
        </button>
      </div>
    </>
  );
}

export default function App() {
  const [tasks, setTasks] = useState(SEED_TASKS);
  const [members] = useState(SEED_MEMBERS);
  const [currentUser, setCurrentUser] = useState(SEED_MEMBERS[0]);
  const [toasts, setToasts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [tab, setTab] = useState("list");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const saved = await loadStorage("sm_tasks_v2");
      if (saved) setTasks(saved);
      const savedUid = await loadStorage("sm_user_v2");
      if (savedUid) setCurrentUser(SEED_MEMBERS.find(m => m.id === savedUid) || SEED_MEMBERS[0]);
      setLoading(false);
    })();
  }, []);

  useEffect(() => { if (!loading) saveStorage("sm_tasks_v2", tasks); }, [tasks, loading]);
  useEffect(() => { if (!loading) saveStorage("sm_user_v2", currentUser.id); }, [currentUser, loading]);

  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => setToasts(ts => ts.slice(1)), 4000);
    return () => clearTimeout(t);
  }, [toasts]);

  const addToast = (title, body, icon, color) => setToasts(ts => [...ts, { id: Date.now() + Math.random(), title, body, icon, color }]);

  const visibleTasks = tasks.filter(t => {
    if (currentUser.role === "admin") return true;
    return t.sharedWith.includes(currentUser.id);
  }).filter(t => filterPriority === "all" || t.priority === filterPriority)
    .filter(t => filterCategory === "all" || t.category === filterCategory);

  const categories = [...new Set(tasks.map(t => t.category))];

  const handleComplete = useCallback(taskId => {
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      const already = t.completedBy.includes(currentUser.id);
      const newCB = already ? t.completedBy.filter(x => x !== currentUser.id) : [...t.completedBy, currentUser.id];
      const allDone = t.assignees.every(id => newCB.includes(id));
      if (!already) allDone ? addToast("🎉 전체 완료!", `"${t.title}" 모든 담당자 완료!`, "🎉", "#30D158") : addToast("✅ 완료 처리", `"${t.title}" 완료 표시됨`, "✅", "#007AFF");
      return { ...t, completedBy: newCB };
    }));
  }, [currentUser]);

  const handleDelete = useCallback(taskId => { setTasks(prev => prev.filter(t => t.id !== taskId)); addToast("🗑 삭제됨", "일정이 삭제되었습니다.", "🗑", "#FF4B4B"); }, []);

  const handleSaveTask = useCallback(form => {
    if (editTask) { setTasks(prev => prev.map(t => t.id === editTask.id ? { ...t, ...form } : t)); addToast("✏️ 수정 완료", `"${form.title}"`, "✏️", "#FF9F0A"); }
    else { const nt = { ...form, id: `t${Date.now()}`, createdBy: currentUser.id, completedBy: [] }; setTasks(prev => [...prev, nt]); addToast("📅 등록 완료", `"${form.title}" ${form.notify === "email" ? "📧 이메일 발송" : form.notify === "push" ? "🔔 푸시 발송" : ""}`, "📅", "#007AFF"); }
    setEditTask(null);
  }, [editTask, currentUser]);

  const completedCount = visibleTasks.filter(t => t.assignees.every(id => t.completedBy.includes(id))).length;

  const CalendarView = () => {
    const today = new Date();
    const [vm, setVm] = useState(today.getMonth());
    const [vy, setVy] = useState(today.getFullYear());
    const dim = new Date(vy, vm + 1, 0).getDate();
    const fd = new Date(vy, vm, 1).getDay();
    const tbd = {};
    visibleTasks.forEach(t => { if (!tbd[t.date]) tbd[t.date] = []; tbd[t.date].push(t); });
    const prevM = () => { if (vm === 0) { setVm(11); setVy(y => y-1); } else setVm(m => m-1); };
    const nextM = () => { if (vm === 11) { setVm(0); setVy(y => y+1); } else setVm(m => m+1); };
    return (
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <button onClick={prevM} style={{ background: "#1c1c1e", border: "1px solid #2c2c2e", borderRadius: 8, padding: "6px 14px", color: "#f2f2f7", cursor: "pointer", fontSize: 16 }}>‹</button>
          <span style={{ color: "#f2f2f7", fontWeight: 800, fontSize: 16 }}>{vy}년 {vm+1}월</span>
          <button onClick={nextM} style={{ background: "#1c1c1e", border: "1px solid #2c2c2e", borderRadius: 8, padding: "6px 14px", color: "#f2f2f7", cursor: "pointer", fontSize: 16 }}>›</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2, marginBottom: 6 }}>
          {["일","월","화","수","목","금","토"].map(d => <div key={d} style={{ textAlign: "center", color: d==="일"?"#FF4B4B":d==="토"?"#007AFF":"#636366", fontSize: 11, fontWeight: 700, padding: "4px 0" }}>{d}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
          {Array.from({ length: fd }).map((_,i) => <div key={`e${i}`} />)}
          {Array.from({ length: dim }).map((_,i) => {
            const day = i+1;
            const ds = `${vy}-${String(vm+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
            const dt = tbd[ds]||[];
            const isTd = day === today.getDate() && vm === today.getMonth() && vy === today.getFullYear();
            return (
              <div key={day} style={{ background: isTd ? "#007AFF22" : "#1c1c1e", border: `1px solid ${isTd ? "#007AFF" : "#2c2c2e"}`, borderRadius: 8, padding: "4px 3px", minHeight: 58 }}>
                <div style={{ color: isTd ? "#007AFF" : "#f2f2f7", fontWeight: isTd ? 800 : 400, fontSize: 11, textAlign: "right", marginBottom: 2 }}>{day}</div>
                {dt.slice(0,2).map(t => <div key={t.id} style={{ background: PRIORITY_COLORS[t.priority].border+"33", borderRadius: 3, padding: "1px 3px", fontSize: 8, color: PRIORITY_COLORS[t.priority].text, marginBottom: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</div>)}
                {dt.length > 2 && <div style={{ fontSize: 8, color: "#636366" }}>+{dt.length-2}</div>}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const MembersView = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {members.filter(m => !m.parentId).map(m => {
        const subs = members.filter(s => s.parentId === m.id);
        const mt = tasks.filter(t => t.assignees.includes(m.id));
        const mc = mt.filter(t => t.completedBy.includes(m.id)).length;
        return (
          <div key={m.id} style={{ background: "#1c1c1e", border: "1px solid #2c2c2e", borderRadius: 14, padding: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Avatar member={m} size={40} border />
              <div style={{ flex: 1 }}>
                <div style={{ color: "#f2f2f7", fontWeight: 700, fontSize: 15 }}>{m.name}</div>
                <div style={{ color: "#636366", fontSize: 12 }}>{m.email}</div>
                <div style={{ marginTop: 4, height: 3, background: "#2c2c2e", borderRadius: 2, overflow: "hidden", width: 120 }}>
                  <div style={{ height: "100%", width: mt.length ? `${mc/mt.length*100}%` : "0%", background: "#30D158", borderRadius: 2 }} />
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ color: "#007AFF", fontWeight: 800, fontSize: 18 }}>{mc}<span style={{ color: "#636366", fontSize: 12, fontWeight: 400 }}>/{mt.length}</span></div>
                <div style={{ color: "#636366", fontSize: 10 }}>완료율</div>
              </div>
            </div>
            {subs.length > 0 && (
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid #2c2c2e" }}>
                <div style={{ color: "#636366", fontSize: 10, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>하위 계정</div>
                {subs.map(s => {
                  const st = tasks.filter(t => t.assignees.includes(s.id));
                  const sc = st.filter(t => t.completedBy.includes(s.id)).length;
                  return (
                    <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0 5px 12px", borderLeft: "2px solid #2c2c2e", marginLeft: 6 }}>
                      <Avatar member={s} size={26} />
                      <div style={{ flex: 1, color: "#8e8e93", fontSize: 13 }}>{s.name}</div>
                      <div style={{ color: "#636366", fontSize: 12 }}>{sc}/{st.length}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  if (loading) return <div style={{ background: "#000", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#007AFF", fontSize: 28 }}>⏳</div>;

  return (
    <div style={{ background: "#000", minHeight: "100vh", fontFamily: "'Apple SD Gothic Neo','Noto Sans KR',sans-serif", color: "#f2f2f7" }}>
      <style>{`* { box-sizing: border-box; } ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: #3a3a3c; border-radius: 2px; } input,select,textarea { outline: none; color-scheme: dark; } @keyframes slideIn { from { transform: translateX(40px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>

      {/* Header */}
      <div style={{ background: "#070707", borderBottom: "1px solid #1c1c1e", padding: "14px 16px", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 10, color: "#3a3a3c", letterSpacing: 2.5, textTransform: "uppercase", fontWeight: 700 }}>Team Schedule</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#f2f2f7", letterSpacing: -0.5 }}>일정 관리</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <select value={currentUser.id} onChange={e => setCurrentUser(members.find(m => m.id === e.target.value))} style={{ background: "#1c1c1e", border: "1px solid #2c2c2e", borderRadius: 10, padding: "7px 10px", color: "#f2f2f7", fontSize: 12, cursor: "pointer" }}>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              {currentUser.role !== "sub" && (
                <button onClick={() => { setEditTask(null); setShowForm(true); }} style={{ background: "#007AFF", border: "none", borderRadius: 10, padding: "8px 14px", color: "#fff", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>+</button>
              )}
            </div>
          </div>

          {/* Stats row */}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            {[["전체", visibleTasks.length, "#007AFF"], ["진행중", visibleTasks.length - completedCount, "#FF9F0A"], ["완료", completedCount, "#30D158"]].map(([l, v, c]) => (
              <div key={l} style={{ flex: 1, background: "#1c1c1e", border: `1px solid ${c}22`, borderRadius: 10, padding: "8px 0", textAlign: "center" }}>
                <div style={{ color: c, fontWeight: 900, fontSize: 22, lineHeight: 1 }}>{v}</div>
                <div style={{ color: "#636366", fontSize: 10, marginTop: 2 }}>{l}</div>
              </div>
            ))}
          </div>

          {/* Role badge */}
          <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8 }}>
            <Avatar member={currentUser} size={22} />
            <span style={{ color: "#636366", fontSize: 12 }}>{currentUser.name} · </span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20, background: currentUser.role === "admin" ? "#007AFF22" : currentUser.role === "sub" ? "#FF2D5522" : "#5856D622", color: currentUser.role === "admin" ? "#007AFF" : currentUser.role === "sub" ? "#FF2D55" : "#5856D6" }}>
              {currentUser.role === "admin" ? "관리자" : currentUser.role === "sub" ? "하위 계정" : "구성원"}
            </span>
            <span style={{ color: "#3a3a3c", fontSize: 11 }}>· 실시간 싱크 🟢</span>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 3, marginTop: 12, background: "#1c1c1e", borderRadius: 10, padding: 3 }}>
            {[["list","📋 목록"],["calendar","📅 캘린더"],["members","👥 구성원"]].map(([v, l]) => (
              <button key={v} onClick={() => setTab(v)} style={{ flex: 1, background: tab === v ? "#2c2c2e" : "transparent", border: "none", borderRadius: 8, padding: "7px 4px", color: tab === v ? "#f2f2f7" : "#636366", fontWeight: tab === v ? 700 : 400, fontSize: 12, cursor: "pointer", transition: "all .15s" }}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "14px 14px 80px" }}>
        {tab === "list" && (
          <>
            {/* Filters */}
            <div style={{ display: "flex", gap: 6, marginBottom: 12, overflowX: "auto", paddingBottom: 4 }}>
              {["all","high","medium","low"].map(v => (
                <button key={v} onClick={() => setFilterPriority(v)} style={{ background: filterPriority === v ? "#007AFF22" : "#1c1c1e", border: `1px solid ${filterPriority === v ? "#007AFF" : "#2c2c2e"}`, borderRadius: 20, padding: "5px 12px", whiteSpace: "nowrap", color: filterPriority === v ? "#007AFF" : "#8e8e93", fontSize: 12, fontWeight: 600, cursor: "pointer", flexShrink: 0 }}>
                  {v === "all" ? "전체" : PRIORITY_COLORS[v].label}
                </button>
              ))}
              <div style={{ width: 1, background: "#2c2c2e", margin: "0 2px", flexShrink: 0 }} />
              {["all", ...categories].map(v => (
                <button key={v} onClick={() => setFilterCategory(v)} style={{ background: filterCategory === v ? hashColor(v)+"22" : "#1c1c1e", border: `1px solid ${filterCategory === v ? hashColor(v) : "#2c2c2e"}`, borderRadius: 20, padding: "5px 12px", whiteSpace: "nowrap", color: filterCategory === v ? hashColor(v) : "#8e8e93", fontSize: 12, fontWeight: 600, cursor: "pointer", flexShrink: 0 }}>
                  {v === "all" ? "전체 카테고리" : v}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {visibleTasks.length === 0 && <div style={{ textAlign: "center", color: "#3a3a3c", padding: "60px 0", fontSize: 15 }}>📭 표시할 일정이 없습니다</div>}
              {visibleTasks.map(t => (
                <TaskCard key={t.id} task={t} members={members} currentUser={currentUser} onComplete={handleComplete} onDelete={handleDelete} onEdit={t => { setEditTask(t); setShowForm(true); }} />
              ))}
            </div>
          </>
        )}
        {tab === "calendar" && <CalendarView />}
        {tab === "members" && <MembersView />}
      </div>

      {showForm && (
        <Modal onClose={() => { setShowForm(false); setEditTask(null); }}>
          <TaskForm members={members} currentUser={currentUser} initial={editTask} onSave={handleSaveTask} onClose={() => { setShowForm(false); setEditTask(null); }} />
        </Modal>
      )}

      <Toast notifications={toasts} onClose={id => setToasts(ts => ts.filter(t => t.id !== id))} />

      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent, #000)", padding: "20px 16px 10px", textAlign: "center", pointerEvents: "none" }}>
        <div style={{ color: "#2c2c2e", fontSize: 10 }}>상단 드롭다운으로 다른 계정 뷰 전환 가능 · 데이터는 실시간 저장됨</div>
      </div>
    </div>
  );
}
