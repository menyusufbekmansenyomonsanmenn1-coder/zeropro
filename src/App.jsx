import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const sb = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
const emailOf = (u) => u.trim().toLowerCase() + '@students.local'

const Show = ({ v }) => {
  if (v == null || v === '') return null
  if (typeof v === 'string') return <p className="whitespace-pre-line">{v}</p>
  if (Array.isArray(v))
    return (
      <ul className="list-disc pl-5 space-y-1">
        {v.map((x, i) => (
          <li key={i}><Show v={x} /></li>
        ))}
      </ul>
    )
  if (typeof v === 'object')
    return (
      <div className="space-y-1">
        {Object.entries(v).map(([k, x]) => (
          <div key={k}><b>{k}:</b> <Show v={x} /></div>
        ))}
      </div>
    )
  return <span>{String(v)}</span>
}

const Card = ({ children, className = '' }) => (
  <div className={'bg-white rounded-2xl shadow p-4 ' + className}>{children}</div>
)

function Btn({ color, children, className = '', ...p }) {
  return (
    <button
      {...p}
      style={{ background: color }}
      className={'text-white font-semibold rounded-xl px-4 py-3 disabled:opacity-50 ' + className}
    >
      {children}
    </button>
  )
}

function Auth({ color, name }) {
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ username: '', password: '', first_name: '', last_name: '' })
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const go = async () => {
    setMsg('')
    if (!f.username || f.password.length < 6) return setMsg('Username va parol (kamida 6 belgi) kiriting')
    setBusy(true)
    const email = emailOf(f.username)
    let r
    if (mode === 'login') r = await sb.auth.signInWithPassword({ email, password: f.password })
    else
      r = await sb.auth.signUp({
        email,
        password: f.password,
        options: {
          data: {
            username: f.username.trim().toLowerCase(),
            first_name: f.first_name,
            last_name: f.last_name,
          },
        },
      })
    setBusy(false)
    if (r.error) setMsg(r.error.message)
  }

  const inp = 'w-full border rounded-xl px-3 py-3 mb-3'
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-center mb-4" style={{ color }}>{name}</h1>
        {mode === 'register' && (
          <>
            <input className={inp} placeholder="Ism" value={f.first_name} onChange={set('first_name')} />
            <input className={inp} placeholder="Familiya" value={f.last_name} onChange={set('last_name')} />
          </>
        )}
        <input className={inp} placeholder="Username" autoCapitalize="none" value={f.username} onChange={set('username')} />
        <input className={inp} type="password" placeholder="Parol" value={f.password} onChange={set('password')} />
        {msg && <p className="text-red-600 text-sm mb-3">{msg}</p>}
        <Btn color={color} className="w-full" onClick={go} disabled={busy}>
          {mode === 'login' ? 'Kirish' : "Ro'yxatdan o'tish"}
        </Btn>
        <button className="w-full mt-3 text-sm text-gray-600" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? "Akkaunt yo'qmi? Ro'yxatdan o'ting" : 'Akkaunt bormi? Kirish'}
        </button>
      </Card>
    </div>
  )
}

function Question({ q, color }) {
  const [given, setGiven] = useState('')
  const [picked, setPicked] = useState([])
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)
  const opts = Array.isArray(q.options) ? q.options : []
  const isArrange = q.kind === 'arrange' && opts.length > 0

  const submit = async (val) => {
    setBusy(true)
    const { data, error } = await sb.rpc('submit_answer', { qid: q.id, given: val })
    setBusy(false)
    setRes(error ? { error: error.message } : data)
  }

  const ok = res && typeof res.correct === 'boolean' ? res.correct : null
  const expl = res && (res.explanation_uz || res.explanation)
  const pts = res && (res.points ?? res.awarded)

  return (
    <Card className="mb-3">
      <p className="font-semibold mb-3">{q.prompt}</p>
      {q.kind === 'mcq' && opts.length > 0 ? (
        <div className="grid gap-2">
          {opts.map((o) => (
            <button key={o} disabled={busy || !!res} onClick={() => { setGiven(o); submit(o) }}
              className={'border rounded-xl py-3 ' + (given === o ? 'bg-gray-200' : '')}>
              {o}
            </button>
          ))}
        </div>
      ) : isArrange ? (
        <>
          <div className="min-h-[3rem] border rounded-xl p-2 mb-2">{picked.join(' ')}</div>
          <div className="flex flex-wrap gap-2 mb-2">
            {opts.map((o, i) => (
              <button key={i} disabled={picked.includes(i) || !!res}
                className="border rounded-lg px-3 py-2 disabled:opacity-30"
                onClick={() => setPicked([...picked, i])}>
                {o}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="border rounded-xl px-3 py-2" onClick={() => setPicked([])}>Tozalash</button>
            <Btn color={color} disabled={busy || !!res || !picked.length}
              onClick={() => submit(picked.map((i) => opts[i]).join(' '))}>
              Tekshirish
            </Btn>
          </div>
        </>
      ) : (
        <div className="flex gap-2">
          <input className="flex-1 border rounded-xl px-3 py-3" value={given} disabled={!!res}
            onChange={(e) => setGiven(e.target.value)} placeholder="Javobingiz" />
          <Btn color={color} disabled={busy || !!res || !given} onClick={() => submit(given)}>OK</Btn>
        </div>
      )}
      {res && (
        <div className="mt-3 text-sm">
          {res.error ? <p className="text-red-600">{res.error}</p> : (
            <>
              {ok !== null && (
                <p className={'font-bold ' + (ok ? 'text-green-600' : 'text-red-600')}>
                  {ok ? "✅ To'g'ri!" : "❌ Noto'g'ri"}
                </p>
              )}
              {pts ? <p>+{pts} ball</p> : null}
              {expl && <p className="mt-1">{expl}</p>}
              {ok === null && !expl && <Show v={res} />}
            </>
          )}
        </div>
      )}
    </Card>
  )
}

function Lesson({ lesson, back, color }) {
  const [qs, setQs] = useState([])
  useEffect(() => {
    sb.from('questions').select('*').eq('lesson_id', lesson.id).order('id')
      .then(({ data }) => setQs(data || []))
  }, [lesson.id])
  const sec = (t, v) => v ? (<Card className="mb-3"><h3 className="font-bold mb-2" style={{ color }}>{t}</h3><Show v={v} /></Card>) : null
  return (
    <div>
      <button className="mb-3 text-sm" onClick={back}>← Orqaga</button>
      <h2 className="text-xl font-bold mb-3">{lesson.title}</h2>
      {sec('Tushuntirish', lesson.explanation_uz)}
      {sec('Qoidalar', lesson.rules)}
      {sec('Shakllar', lesson.forms)}
      {sec('Misollar', lesson.examples)}
      {sec("Lug'at", lesson.vocabulary)}
      {sec('Uyga vazifa', lesson.homework)}
      <h3 className="font-bold my-3">Mashqlar</h3>
      {qs.map((q) => <Question key={q.id} q={q} color={color} />)}
    </div>
  )
}

function Lessons({ color }) {
  const [list, setList] = useState([])
  const [open, setOpen] = useState(null)
  useEffect(() => {
    ;(async () => {
      const { data } = await sb.from('lessons').select('*').order('position')
      const rows = data || []
      const acc = await Promise.all(
        rows.map(async (l) => {
          const r = await sb.rpc('can_access_lesson', { lid: l.id })
          return { ...l, open: r.data === true }
        })
      )
      setList(acc)
    })()
  }, [])
  if (open) return <Lesson lesson={open} color={color} back={() => setOpen(null)} />
  return (
    <div className="grid gap-3">
      {list.map((l) => (
        <button key={l.id} disabled={!l.open} onClick={() => setOpen(l)}
          className="bg-white rounded-2xl shadow p-4 text-left disabled:opacity-50">
          <div className="text-xs text-gray-500">{l.level} · {l.position}-dars</div>
          <div className="font-bold">{l.open ? '' : '🔒 '}{l.title}</div>
        </button>
      ))}
      {!list.length && <p className="text-gray-500">Darslar yuklanmoqda...</p>}
    </div>
  )
}

function Board() {
  const [rows, setRows] = useState([])
  useEffect(() => { sb.rpc('get_leaderboard').then(({ data }) => setRows(data || [])) }, [])
  return (
    <Card>
      <h2 className="font-bold mb-3">🏆 Reyting</h2>
      {rows.map((r, i) => {
        const nm = [r.first_name, r.last_name].filter(Boolean).join(' ') || r.username || '—'
        const sc = r.points ?? r.total_points ?? r.score ?? r.total ?? ''
        return (
          <div key={i} className="flex justify-between border-b py-2">
            <span>{r.rank ?? i + 1}. {nm}</span><b>{sc}</b>
          </div>
        )
      })}
    </Card>
  )
}

function Profile({ profile }) {
  const [st, setSt] = useState(null)
  useEffect(() => { sb.rpc('my_stats').then(({ data }) => setSt(data)) }, [])
  return (
    <Card>
      <h2 className="font-bold text-lg">{profile.first_name} {profile.last_name}</h2>
      <p className="text-gray-500 mb-3">@{profile.username}</p>
      <Show v={st} />
      <button className="mt-4 border rounded-xl px-4 py-2" onClick={() => sb.auth.signOut()}>Chiqish</button>
    </Card>
  )
}

function Admin({ settings, reload, color }) {
  const [users, setUsers] = useState([])
  const [s, setS] = useState({
    site_name: settings.site_name || '',
    logo_url: settings.logo_url || '',
    color: settings.color || '',
  })
  const load = () =>
    sb.from('profiles').select('id,username,first_name,last_name,role,banned').order('created_at')
      .then(({ data }) => setUsers(data || []))
  useEffect(() => { load() }, [])

  const ban = async (u) => { await sb.from('profiles').update({ banned: !u.banned }).eq('id', u.id); load() }
  const del = async (u) => {
    if (!confirm(u.username + " o'chirilsinmi?")) return
    await sb.from('profiles').delete().eq('id', u.id); load()
  }
  const save = async () => {
    await sb.from('site_settings').upsert(Object.entries(s).map(([key, value]) => ({ key, value })), { onConflict: 'key' })
    reload(); alert('Saqlandi')
  }
  return (
    <div className="grid gap-3">
      <Card>
        <h3 className="font-bold mb-2">Sayt sozlamalari</h3>
        <input className="w-full border rounded-xl px-3 py-2 mb-2" placeholder="Sayt nomi" value={s.site_name} onChange={(e) => setS({ ...s, site_name: e.target.value })} />
        <input className="w-full border rounded-xl px-3 py-2 mb-2" placeholder="Logo URL" value={s.logo_url} onChange={(e) => setS({ ...s, logo_url: e.target.value })} />
        <input className="w-full border rounded-xl px-3 py-2 mb-2" placeholder="Rang (#16a34a)" value={s.color} onChange={(e) => setS({ ...s, color: e.target.value })} />
        <Btn color={color} onClick={save}>Saqlash</Btn>
      </Card>
      <Card>
        <h3 className="font-bold mb-2">Foydalanuvchilar</h3>
        {users.map((u) => (
          <div key={u.id} className="border-b py-2">
            <div>{u.first_name} {u.last_name} <span className="text-gray-500">@{u.username}</span> {u.role === 'admin' && '👑'} {u.banned && '🚫'}</div>
            <div className="flex gap-2 mt-1">
              <button className="border rounded-lg px-3 py-1 text-sm" onClick={() => ban(u)}>{u.banned ? 'Unban' : 'Ban'}</button>
              <button className="border rounded-lg px-3 py-1 text-sm text-red-600" onClick={() => del(u)}>{"O'chirish"}</button>
            </div>
          </div>
        ))}
      </Card>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [settings, setSettings] = useState({})
  const [tab, setTab] = useState('lessons')

  const loadSettings = () =>
    sb.from('site_settings').select('key,value').then(({ data }) => {
      const o = {}
      ;(data || []).forEach((r) => (o[r.key] = r.value))
      setSettings(o)
    })

  useEffect(() => {
    loadSettings()
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return setProfile(null)
    ;(async () => {
      let r = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
      if (!r.data) {
        await new Promise((x) => setTimeout(x, 800))
        r = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
      }
      setProfile(r.data)
    })()
  }, [session])

  const name = settings.site_name || 'Zeropro'
  const color = settings.color || '#16a34a'

  if (session === undefined) return <p className="p-6">Yuklanmoqda...</p>
  if (!session) return <Auth color={color} name={name} />
  if (!profile) return <p className="p-6">Yuklanmoqda...</p>
  if (profile.banned)
    return (
      <div className="p-6 text-center">
        <p className="mb-4">Akkauntingiz bloklangan.</p>
        <button className="border rounded-xl px-4 py-2" onClick={() => sb.auth.signOut()}>Chiqish</button>
      </div>
    )

  const tabs = [
    ['lessons', '📚', 'Darslar'],
    ['speaking', '🎤', 'Speaking'],
    ['listening', '🎧', 'Listening'],
    ['games', '🎮', 'Games'],
    ['board', '🏆', 'Reyting'],
    ['profile', '👤', 'Profil'],
  ]
  if (profile.role === 'admin') tabs.push(['admin', '⚙️', 'Admin'])

  return (
    <div className="max-w-xl mx-auto pb-24">
      <header className="p-4 flex items-center gap-2 font-bold text-lg text-white" style={{ background: color }}>
        {settings.logo_url && <img src={settings.logo_url} alt="" className="h-8 w-8 rounded" />}
        {name}
      </header>
      <main className="p-4">
        {tab === 'lessons' && <Lessons color={color} />}
        {['speaking', 'listening', 'games'].includes(tab) && <Card>Tez orada qo'shiladi 🚧</Card>}
        {tab === 'board' && <Board />}
        {tab === 'profile' && <Profile profile={profile} />}
        {tab === 'admin' && <Admin settings={settings} reload={loadSettings} color={color} />}
      </main>
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t flex overflow-x-auto">
        {tabs.map(([k, ic, lb]) => (
          <button key={k} onClick={() => setTab(k)}
            className="flex-1 min-w-[64px] py-2 text-xs"
            style={{ color: tab === k ? color : '#6b7280' }}>
            <div className="text-xl">{ic}</div>{lb}
          </button>
        ))}
      </nav>
    </div>
  )
          }
