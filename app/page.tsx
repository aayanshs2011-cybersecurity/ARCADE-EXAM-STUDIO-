"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Bookmark,
  Check, CheckCircle2, ChevronDown, Clock3, Command, FileText, Flame, FolderOpen,
  GraduationCap, Home, Layers3, ListChecks, Maximize2, Menu, Moon, MoreHorizontal,
  Pause, Play, Plus, RotateCcw, Search, Settings2, ShieldCheck, Sparkles,
  Target, Timer, Trophy, UploadCloud, X, Zap
} from "lucide-react";

type Question = { id: number; prompt: string; options: string[]; answer: number; explanation?: string };
type Test = { id: string; title: string; subject: string; chapter: string; duration: number; questions: Question[]; color: string; tag: string };
type Result = { id: string; title: string; date: string; score: number; total: number; duration: string };

const starterTests: Test[] = [
  { id: "chem-01", title: "Chemical Reactions & Equations", subject: "Chemistry", chapter: "Chapter 1 · Science", duration: 35, color: "mint", tag: "NCERT practice", questions: [
    { id: 1, prompt: "Which of the following is a balanced chemical equation?", options: ["Mg + O₂ → MgO", "2Mg + O₂ → 2MgO", "Mg + 2O₂ → MgO", "2Mg + 2O₂ → MgO"], answer: 1, explanation: "There are two magnesium atoms and two oxygen atoms on both sides." },
    { id: 2, prompt: "The reaction 2AgCl → 2Ag + Cl₂ is an example of:", options: ["Combination reaction", "Displacement reaction", "Photochemical decomposition", "Neutralisation"], answer: 2, explanation: "Silver chloride decomposes in the presence of sunlight." },
    { id: 3, prompt: "What is the colour of the precipitate formed when lead nitrate reacts with potassium iodide?", options: ["White", "Blue", "Yellow", "Green"], answer: 2, explanation: "Lead iodide (PbI₂) forms a bright yellow precipitate." },
    { id: 4, prompt: "Which gas is released when zinc reacts with dilute sulphuric acid?", options: ["Oxygen", "Hydrogen", "Carbon dioxide", "Nitrogen"], answer: 1, explanation: "Zn + H₂SO₄ → ZnSO₄ + H₂." },
    { id: 5, prompt: "An exothermic reaction is one in which:", options: ["Heat is absorbed", "Heat is released", "No energy changes", "Only light is absorbed"], answer: 1, explanation: "Exothermic reactions release energy to the surroundings, usually as heat." },
  ]},
  { id: "bio-02", title: "Life Processes · Quick Check", subject: "Biology", chapter: "Chapter 6 · Science", duration: 25, color: "lilac", tag: "Competency", questions: [
    { id: 1, prompt: "Which blood vessel carries oxygenated blood from the lungs to the heart?", options: ["Pulmonary artery", "Vena cava", "Pulmonary vein", "Aorta"], answer: 2 },
    { id: 2, prompt: "The functional unit of the kidney is:", options: ["Neuron", "Nephron", "Alveolus", "Villus"], answer: 1 },
    { id: 3, prompt: "In humans, most digestion and absorption takes place in the:", options: ["Stomach", "Large intestine", "Small intestine", "Oesophagus"], answer: 2 },
  ]},
  { id: "phy-03", title: "Light · Reflection & Refraction", subject: "Physics", chapter: "Chapter 10 · Science", duration: 40, color: "peach", tag: "Board-style", questions: [
    { id: 1, prompt: "The SI unit of power of a lens is:", options: ["Metre", "Dioptre", "Watt", "Candela"], answer: 1 },
    { id: 2, prompt: "A concave lens always forms an image that is:", options: ["Real and inverted", "Virtual and erect", "Real and erect", "Virtual and inverted"], answer: 1 },
    { id: 3, prompt: "The refractive index of a medium is highest when the speed of light in it is:", options: ["Highest", "Lowest", "Unchanged", "Zero"], answer: 1 },
  ]},
];

const fmt = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

export default function HomePage() {
  const [tests, setTests] = useState<Test[]>(starterTests);
  const [results, setResults] = useState<Result[]>([]);
  const [activeTest, setActiveTest] = useState<Test | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [marked, setMarked] = useState<number[]>([]);
  const [current, setCurrent] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [setupTest, setSetupTest] = useState<Test>(starterTests[0]);
  const [customMinutes, setCustomMinutes] = useState(35);
  const [showBuilder, setShowBuilder] = useState(false);
  const [builderTitle, setBuilderTitle] = useState("");
  const [builderSubject, setBuilderSubject] = useState("Science");
  const [builderPrompt, setBuilderPrompt] = useState("");
  const [builderOptions, setBuilderOptions] = useState(["", "", "", ""]);
  const [builderAnswer, setBuilderAnswer] = useState(0);
  const [showPdf, setShowPdf] = useState(false);
  const [pdfName, setPdfName] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [showSubmit, setShowSubmit] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [dark, setDark] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("arcade-tests");
      const savedResults = localStorage.getItem("arcade-results");
      if (saved) setTests([...starterTests, ...JSON.parse(saved)]);
      if (savedResults) setResults(JSON.parse(savedResults));
    } catch {}
  }, []);

  useEffect(() => {
    if (!running || paused) return;
    const id = window.setInterval(() => setSeconds(s => {
      if (s <= 1) { window.clearInterval(id); setRunning(false); setPaused(false); setShowSubmit(true); setToast("Time is up — review and submit your test."); return 0; }
      return s - 1;
    }), 1000);
    return () => window.clearInterval(id);
  }, [running, paused]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const filteredTests = useMemo(() => tests.filter(t => `${t.title} ${t.subject} ${t.chapter}`.toLowerCase().includes(search.toLowerCase())), [tests, search]);
  const answered = Object.keys(answers).length;
  const totalQuestions = activeTest?.questions.length ?? 0;
  const score = activeTest ? activeTest.questions.reduce((n, q) => n + (answers[q.id] === q.answer ? 1 : 0), 0) : 0;

  const startTest = () => {
    const duration = Math.max(1, Math.min(600, Number(customMinutes) || setupTest.duration));
    setActiveTest({ ...setupTest, duration });
    setAnswers({}); setMarked([]); setCurrent(0); setSeconds(duration * 60); setRunning(true); setPaused(false);
    setShowSetup(false); setShowResults(false);
  };

  const finishTest = () => {
    if (!activeTest) return;
    const result: Result = { id: String(Date.now()), title: activeTest.title, date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" }), score, total: activeTest.questions.length, duration: fmt(activeTest.duration * 60 - seconds) };
    const next = [result, ...results].slice(0, 8);
    setResults(next); localStorage.setItem("arcade-results", JSON.stringify(next));
    setRunning(false); setPaused(false); setShowSubmit(false); setShowResults(true);
  };

  const openSetup = (test: Test) => { setSetupTest(test); setCustomMinutes(test.duration); setShowSetup(true); };
  const addCustomTest = () => {
    if (!builderTitle.trim() || !builderPrompt.trim() || builderOptions.some(o => !o.trim())) { setToast("Add a test title, question and all four options."); return; }
    const custom: Test = { id: `custom-${Date.now()}`, title: builderTitle.trim(), subject: builderSubject, chapter: "Your custom test", duration: 30, color: "blue", tag: "Your creation", questions: [{ id: 1, prompt: builderPrompt, options: builderOptions, answer: builderAnswer }] };
    const customTests = [...tests.filter(t => t.id.startsWith("custom-")), custom];
    localStorage.setItem("arcade-tests", JSON.stringify(customTests));
    setTests([...starterTests, ...customTests]); setBuilderTitle(""); setBuilderPrompt(""); setBuilderOptions(["", "", "", ""]); setBuilderAnswer(0); setShowBuilder(false); setToast("Your test is ready to go.");
  };

  const onPdf = (file?: File) => {
    if (!file) return;
    if (file.type !== "application/pdf") { setToast("Please choose a PDF file."); return; }
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfName(file.name); setPdfUrl(URL.createObjectURL(file)); setShowPdf(true);
  };

  const navItems = [{ icon: Home, label: "Overview", active: true }, { icon: Layers3, label: "My tests" }, { icon: FileText, label: "PDF library" }, { icon: Trophy, label: "Performance" }];
  const currentQuestion = activeTest?.questions[current];

  return (
    <main className={dark ? "app-shell dark" : "app-shell"}>
      <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><span></span><span></span><span></span></div><span>arcade<span className="brand-dot">.</span></span><button className="mobile-close icon-button" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-switch"><div className="workspace-avatar">A</div><div><b>My study space</b><small>Personal workspace</small></div><ChevronDown size={15}/></div>
        <div className="nav-label">STUDIO</div>
        <nav>{navItems.map(({icon: Icon,label,active}) => <button key={label} className={`nav-item ${active ? "selected" : ""}`} onClick={() => { setMobileNav(false); if(label==="PDF library") fileRef.current?.click(); else if(label==="Performance") document.getElementById("recent-activity")?.scrollIntoView({behavior:"smooth"}); else if(label==="My tests") document.getElementById("test-library")?.scrollIntoView({behavior:"smooth"}); else window.scrollTo({top:0,behavior:"smooth"}); }}><Icon size={18}/><span>{label}</span>{label==="My tests" && <em>{tests.length}</em>}</button>)}</nav>
        <div className="nav-label tools-label">YOUR TOOLS</div>
        <button className="nav-item" onClick={() => fileRef.current?.click()}><FolderOpen size={18}/><span>Open a PDF</span></button>
        <button className="nav-item" onClick={() => setShowBuilder(true)}><Plus size={18}/><span>Build a test</span></button>
        <div className="sidebar-bottom">
          <div className="streak-card"><div className="streak-top"><span><Flame size={15}/> YOUR STREAK</span><b>03 days</b></div><div className="streak-bars"><i/><i/><i/><i className="muted"/><i className="muted"/><i className="muted"/><i className="muted"/></div><small>Keep showing up. It adds up.</small></div>
          <button className="profile-row" onClick={() => setDark(!dark)}><div className="profile-avatar">AS</div><div><b>Study mode</b><small>{dark ? "Dark appearance" : "Light appearance"}</small></div><Moon size={16}/></button>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="crumb"><button className="mobile-menu icon-button" onClick={() => setMobileNav(true)}><Menu size={20}/></button><span>Workspace</span><span className="crumb-slash">/</span><b>Overview</b></div>
          <div className="top-actions"><div className="local-badge"><span></span> All progress saved locally</div><button className="icon-button" title="Toggle theme" onClick={() => setDark(!dark)}><Moon size={18}/></button><div className="top-avatar">AS</div></div>
        </header>

        {activeTest && !showResults ? (
          <div className="exam-view">
            <div className="exam-head"><button className="back-link" onClick={() => setShowSubmit(true)}><ArrowLeft size={16}/> Exit test</button><div className="exam-title"><span className="eyebrow">EXAM IN PROGRESS</span><h1>{activeTest.title}</h1><p>{activeTest.subject} <span>·</span> {activeTest.chapter}</p></div><div className={`timer-pill ${seconds < 300 ? "urgent" : ""}`}><Clock3 size={17}/><div><small>TIME LEFT</small><b>{fmt(seconds)}</b></div><button onClick={() => setPaused(!paused)} title={paused ? "Resume timer" : "Pause timer"}>{paused ? <Play size={14}/> : <Pause size={14}/>}</button></div></div>
            {paused && <div className="pause-banner"><Pause size={16}/> Timer paused. Resume when you're ready.</div>}
            <div className="exam-layout"><section className="question-panel"><div className="question-meta"><span>QUESTION {String(current+1).padStart(2,"0")} <i>/ {String(totalQuestions).padStart(2,"0")}</i></span><button className={`mark-button ${marked.includes(currentQuestion?.id ?? -1) ? "is-marked" : ""}`} onClick={() => setMarked(m => m.includes(currentQuestion!.id) ? m.filter(x=>x!==currentQuestion!.id) : [...m,currentQuestion!.id])}><Bookmark size={15} fill={marked.includes(currentQuestion?.id ?? -1) ? "currentColor" : "none"}/> {marked.includes(currentQuestion?.id ?? -1) ? "Marked for review" : "Mark for review"}</button></div><div className="question-progress"><span style={{width:`${((current+1)/totalQuestions)*100}%`}}/></div><h2>{currentQuestion?.prompt}</h2><div className="answer-list">{currentQuestion?.options.map((option,i)=><button key={i} className={`answer-option ${answers[currentQuestion.id]===i?"chosen":""}`} onClick={()=>setAnswers(a=>({...a,[currentQuestion.id]:i}))}><span className="option-letter">{String.fromCharCode(65+i)}</span><span>{option}</span>{answers[currentQuestion.id]===i && <Check size={17}/>}</button>)}</div><div className="question-footer"><button className="secondary-button" disabled={current===0} onClick={()=>setCurrent(c=>c-1)}><ArrowLeft size={16}/> Previous</button><button className="primary-button" onClick={()=> current===totalQuestions-1 ? setShowSubmit(true) : setCurrent(c=>c+1)}>{current===totalQuestions-1?"Review & submit":"Save & next"} <ArrowRight size={16}/></button></div></section><aside className="question-side"><div className="side-card"><div className="side-card-head"><b>Question palette</b><span>{answered}/{totalQuestions} answered</span></div><div className="palette">{activeTest.questions.map((q,i)=><button key={q.id} className={`${i===current?"current":""} ${answers[q.id]!==undefined?"answered":""} ${marked.includes(q.id)?"marked":""}`} onClick={()=>setCurrent(i)}>{i+1}</button>)}</div><div className="legend"><span><i className="leg-answered"/> Answered</span><span><i className="leg-current"/> Current</span><span><i className="leg-marked"/> Review</span></div><div className="completion"><div><span>Completion</span><b>{Math.round(answered/totalQuestions*100)}%</b></div><div className="completion-track"><i style={{width:`${answered/totalQuestions*100}%`}}/></div></div></div><div className="submit-card"><ShieldCheck size={20}/><b>Ready to wrap up?</b><p>You can review your answers before submitting.</p><button className="submit-outline" onClick={()=>setShowSubmit(true)}>Review & submit <ArrowUpRight size={15}/></button></div></aside></div>
          </div>
        ) : showResults ? (
          <div className="results-view"><div className="results-back"><button className="back-link" onClick={()=>{setShowResults(false);setActiveTest(null);}}><ArrowLeft size={16}/> Back to overview</button></div><div className="result-hero"><div className="result-icon"><Trophy size={30}/></div><span className="eyebrow">TEST COMPLETED</span><h1>{results[0]?.title ?? activeTest?.title ?? "Your results"}</h1><p>Every attempt is a step forward. Here's how you did.</p><div className="score-ring"><div><b>{score}</b><span>of {totalQuestions}</span></div></div><h2>{totalQuestions ? Math.round(score/totalQuestions*100) : 0}% <span>accuracy</span></h2><div className="result-actions"><button className="primary-button" onClick={()=>{setShowResults(false);setActiveTest(null);}}>Back to studio <ArrowRight size={16}/></button><button className="secondary-button" onClick={()=>openSetup(activeTest ?? starterTests[0])}><RotateCcw size={16}/> Retake test</button></div></div><div className="review-list"><div className="section-heading"><div><span className="eyebrow">YOUR REVIEW</span><h2>Answer breakdown</h2></div></div>{activeTest?.questions.map((q,i)=><div className="review-row" key={q.id}><span className={`review-status ${answers[q.id]===q.answer?"correct":"incorrect"}`}>{answers[q.id]===q.answer?<Check size={15}/>:<X size={15}/>}</span><div><b>Q{i+1}. {q.prompt}</b><small>Your answer: {answers[q.id]===undefined?"Not answered":q.options[answers[q.id]]} · Correct: {q.options[q.answer]}</small>{q.explanation && <p>{q.explanation}</p>}</div></div>)}</div></div>
        ) : (
          <div className="dashboard">
            <section className="welcome-row"><div><div className="date-line"><span className="live-dot"/> YOUR PERSONAL EXAM STUDIO <span className="date-sep">/</span> {new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}</div><h1>Make every minute<br/><em>count.</em></h1><p>A calmer space to prepare, practise, and prove what you know.</p><div className="welcome-actions"><button className="primary-button" onClick={()=>openSetup(tests[0])}><Play size={16} fill="currentColor"/> Start a test <ArrowUpRight size={16}/></button><button className="secondary-button" onClick={()=>setShowBuilder(true)}><Plus size={17}/> Create your own</button></div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-core"><div className="core-glow"/><GraduationCap size={54} strokeWidth={1.3}/><span>FOCUS<br/>MODE</span></div><div className="float-chip chip-top"><Zap size={14}/> Stay in flow</div><div className="float-chip chip-bottom"><Target size={14}/> One question at a time</div><div className="spark spark-a">✳</div><div className="spark spark-b">✦</div></div></section>

            <section className="stats-grid"><div className="stat-card"><div className="stat-icon icon-violet"><ListChecks size={18}/></div><span>TESTS AVAILABLE</span><b>{String(tests.length).padStart(2,"0")}</b><small>Ready when you are</small></div><div className="stat-card"><div className="stat-icon icon-green"><CheckCircle2 size={18}/></div><span>TESTS COMPLETED</span><b>{String(results.length).padStart(2,"0")}</b><small>Your practice history</small></div><div className="stat-card"><div className="stat-icon icon-orange"><Target size={18}/></div><span>AVERAGE ACCURACY</span><b>{results.length ? `${Math.round(results.reduce((a,r)=>a+r.score/r.total*100,0)/results.length)}%` : "—"}</b><small>{results.length ? "Across completed tests" : "Your first score awaits"}</small></div><div className="stat-card"><div className="stat-icon icon-blue"><Timer size={18}/></div><span>FOCUS TIME</span><b>{results.length ? `${Math.round(results.reduce((a,r)=>a+Number(r.duration.split(":")[0])*60+Number(r.duration.split(":")[1]),0)/60)}m` : "00m"}</b><small>Time spent testing</small></div></section>

            <section className="content-grid"><div className="library-section" id="test-library"><div className="section-heading"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2>Your test library</h2></div><button className="text-link" onClick={()=>setShowBuilder(true)}>Build a test <Plus size={15}/></button></div><div className="library-toolbar"><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search your tests..."/></div><button className="filter-button"><Settings2 size={15}/> All subjects <ChevronDown size={14}/></button></div><div className="test-list">{filteredTests.map((test,index)=><article className="test-card" key={test.id}><div className={`test-symbol ${test.color}`}><BookOpen size={20}/></div><div className="test-info"><div className="test-tags"><span>{test.subject}</span><i>·</i><span>{test.tag}</span></div><h3>{test.title}</h3><p>{test.chapter} <span>·</span> {test.questions.length} questions <span>·</span> {test.duration} min suggested</p></div><button className="test-start" onClick={()=>openSetup(test)}><span>Start test</span><ArrowUpRight size={16}/></button></article>)}{filteredTests.length===0 && <div className="empty-state">No tests match that search. Try another title.</div>}</div></div>
              <aside className="right-column"><div className="pdf-card"><div className="pdf-card-top"><div className="pdf-icon"><FileText size={19}/></div><span className="eyebrow">STUDY MATERIAL</span><MoreHorizontal size={18}/></div><h3>Your PDFs,<br/>one click away.</h3><p>Bring your notes and question papers into your study space.</p><div className="pdf-drop" onClick={()=>fileRef.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();onPdf(e.dataTransfer.files?.[0]);}}><UploadCloud size={21}/><b>Drop a PDF here</b><span>or <u>browse files</u></span></div><input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={e=>onPdf(e.target.files?.[0])}/><div className="pdf-foot"><span><ShieldCheck size={13}/> Private to this browser</span><span>PDF only · Any size*</span></div></div>
              <div className="recent-card" id="recent-activity"><div className="section-heading compact"><div><span className="eyebrow">KEEP THE MOMENTUM</span><h3>Recent activity</h3></div><button className="icon-button small" onClick={()=>setShowResults(true)}><ArrowUpRight size={16}/></button></div>{results.length ? results.slice(0,3).map(r=><div className="activity-row" key={r.id}><div className="activity-check"><Check size={14}/></div><div><b>{r.title}</b><small>{r.date} · {r.duration} elapsed</small></div><strong>{Math.round(r.score/r.total*100)}%</strong></div>) : <div className="activity-empty"><div className="empty-orbit"><Sparkles size={19}/></div><b>Your story starts here.</b><span>Complete a test and your progress will appear here.</span></div>}</div></aside></section>
            <footer className="footer"><span>arcade<span className="brand-dot">.</span> <i>Built for the long game.</i></span><span>YOUR SPACE. YOUR PACE.</span></footer>
          </div>
        )}
      </section>

      {showSetup && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowSetup(false)}}><div className="modal setup-modal"><button className="modal-close" onClick={()=>setShowSetup(false)}><X size={18}/></button><div className="modal-kicker"><Timer size={15}/> SESSION SETUP</div><h2>Set your own pace.</h2><p className="modal-sub">{setupTest.title} · {setupTest.questions.length} questions</p><div className="duration-label"><span>TEST DURATION</span><span className="duration-hint">You can customise this every time</span></div><div className="duration-input"><input type="number" min="1" max="600" value={customMinutes} onChange={e=>setCustomMinutes(Number(e.target.value))}/><span>minutes</span></div><div className="preset-row">{[15,30,45,60,90].map(m=><button key={m} className={customMinutes===m?"active":""} onClick={()=>setCustomMinutes(m)}>{m} min</button>)}</div><div className="session-note"><ShieldCheck size={17}/><span>Your timer starts when you begin. Answers are saved in this session.</span></div><button className="primary-button full-button" onClick={startTest}>Start examination <ArrowRight size={17}/></button></div></div>}

      {showBuilder && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowBuilder(false)}}><div className="modal builder-modal"><button className="modal-close" onClick={()=>setShowBuilder(false)}><X size={18}/></button><div className="modal-kicker"><Sparkles size={15}/> TEST BUILDER</div><h2>Make it yours.</h2><p className="modal-sub">Create a quick multiple-choice test. You can set its timer when you launch it.</p><label className="field-label">TEST NAME<input value={builderTitle} onChange={e=>setBuilderTitle(e.target.value)} placeholder="e.g. Electricity — revision"/></label><label className="field-label">SUBJECT<select value={builderSubject} onChange={e=>setBuilderSubject(e.target.value)}><option>Science</option><option>Mathematics</option><option>Social Science</option><option>English</option><option>Hindi</option><option>Other</option></select></label><label className="field-label">YOUR QUESTION<textarea value={builderPrompt} onChange={e=>setBuilderPrompt(e.target.value)} placeholder="Write your question here..." rows={3}/></label><div className="field-label">ANSWER OPTIONS <span className="duration-hint">Select the correct answer</span></div><div className="builder-options">{builderOptions.map((o,i)=><div className={`builder-option ${builderAnswer===i?"correct-option":""}`} key={i}><button onClick={()=>setBuilderAnswer(i)} title="Set as correct answer">{String.fromCharCode(65+i)}{builderAnswer===i&&<Check size={13}/>}</button><input value={o} onChange={e=>setBuilderOptions(old=>old.map((v,j)=>j===i?e.target.value:v))} placeholder={`Option ${String.fromCharCode(65+i)}`}/></div>)}</div><button className="primary-button full-button" onClick={addCustomTest}>Save test to my library <ArrowRight size={17}/></button></div></div>}

      {showPdf && <div className="pdf-overlay"><div className="pdf-toolbar"><div className="pdf-file-name"><div className="pdf-icon"><FileText size={18}/></div><div><b>{pdfName}</b><small>Local PDF preview · Not uploaded to a server</small></div></div><div className="pdf-toolbar-actions"><a href={pdfUrl} download={pdfName} className="pdf-action"><ArrowDownRight size={16}/> Download</a><button className="pdf-action" onClick={()=>{setShowPdf(false);if(pdfUrl)URL.revokeObjectURL(pdfUrl);setPdfUrl("");setPdfName("");}}><X size={17}/> Close</button></div></div><iframe src={pdfUrl} title={pdfName} className="pdf-frame"/></div>}

      {showSubmit && <div className="modal-backdrop"><div className="modal submit-modal"><button className="modal-close" onClick={()=>setShowSubmit(false)}><X size={18}/></button><div className="modal-kicker"><ShieldCheck size={15}/> FINAL CHECK</div><h2>Ready to submit?</h2><p className="modal-sub">Take a breath. Here's your session at a glance.</p><div className="submit-summary"><div><span>Answered</span><b>{answered} / {totalQuestions}</b></div><div><span>For review</span><b>{marked.length}</b></div><div><span>Unanswered</span><b>{totalQuestions-answered}</b></div></div>{totalQuestions>answered && <p className="warning-note">You still have {totalQuestions-answered} unanswered question(s). You can submit anyway.</p>}<button className="primary-button full-button" onClick={finishTest}>Submit my test <ArrowRight size={17}/></button><button className="cancel-submit" onClick={()=>setShowSubmit(false)}>Keep working</button></div></div>}

      {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
    </main>
  );
}
