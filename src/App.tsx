import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  doc, 
  getDocFromServer 
} from 'firebase/firestore';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { auth, db } from './lib/firebase';
import { Workout, WorkoutType } from './types';
import { format, startOfDay, endOfDay, startOfWeek, subDays } from 'date-fns';
import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { 
  Activity, 
  Plus, 
  History as HistoryIcon, 
  LogOut, 
  PlusCircle, 
  Flame, 
  Clock, 
  Check,
  ChevronRight,
  TrendingUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

const WORKOUT_IMAGES: Record<WorkoutType, string> = {
  Run: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&q=80&w=600',
  Walk: 'https://images.unsplash.com/photo-1551854838-212c50b4c184?auto=format&fit=crop&q=80&w=600',
  Gym: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=600',
  Cycle: 'https://images.unsplash.com/photo-1541625602330-2277a1cd47a4?auto=format&fit=crop&q=80&w=600',
  Yoga: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=600',
  Other: 'https://images.unsplash.com/photo-1434681989746-5fca92b392ee?auto=format&fit=crop&q=80&w=600',
};

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      setWorkouts([]);
      return;
    }

    const q = query(
      collection(db, 'workouts'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Workout[];
      setWorkouts(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'workouts');
    });

    return unsubscribe;
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error(error);
    }
  };

  const handleLogout = () => signOut(auth);

  const testConnection = async () => {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if(error instanceof Error && error.message.includes('the client is offline')) {
        console.error("Please check your Firebase configuration.");
      }
    }
  }

  useEffect(() => {
    testConnection();
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-black">
      <div className="w-12 h-12 border-4 border-volt border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  if (!user) return <LoginScreen onLogin={handleLogin} />;

  return (
    <div className="max-w-md mx-auto min-h-screen flex flex-col pb-24">
      <Header user={user} onLogout={handleLogout} />
      
      <main className="flex-1 px-4 space-y-8 py-6">
        <DailyOverview workouts={workouts} />
        <WeeklyChart workouts={workouts} />
        
        <section>
          <div className="flex justify-between items-end mb-4">
            <h2 className="text-xl font-black italic uppercase tracking-tighter">Histórico</h2>
            <button className="text-volt text-xs font-bold uppercase tracking-widest">Ver Todos</button>
          </div>
          <div className="space-y-4">
            {workouts.slice(0, 5).map((w) => (
              <div key={w.id}>
                <WorkoutItem workout={w} />
              </div>
            ))}
          </div>
        </section>
      </main>

      <button 
        onClick={() => setShowForm(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-volt rounded-full flex items-center justify-center shadow-2xl shadow-volt/40 active:scale-90 transition-transform"
      >
        <Plus className="text-black w-8 h-8" />
      </button>

      <AnimatePresence>
        {showForm && (
          <WorkoutForm 
            userId={user.uid} 
            onClose={() => setShowForm(false)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function LoginScreen({ onLogin }: { onLogin: () => void }) {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center px-8 text-center bg-[url('https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&q=80&w=1200')] bg-cover bg-center">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
      <div className="relative z-10 space-y-8">
        <h1 className="text-6xl font-black italic tracking-tighter uppercase leading-[0.8] text-volt">
          Pulse<br />Fitness
        </h1>
        <p className="text-white/60 font-medium tracking-tight">
          Sua jornada, seu ritmo. Acompanhe cada passo, queime cada desafio.
        </p>
        <button onClick={onLogin} className="nike-button w-full">
          Entrar com Google
        </button>
      </div>
    </div>
  );
}

function Header({ user, onLogout }: { user: User; onLogout: () => void }) {
  return (
    <header className="flex justify-between items-center px-4 py-6">
      <div className="flex items-center gap-3">
        <img 
          src={user.photoURL || ''} 
          alt={user.displayName || ''} 
          className="w-10 h-10 rounded-full border border-white/20"
        />
        <div>
          <p className="text-[10px] uppercase font-bold tracking-widest text-white/40">Bem-vindo,</p>
          <p className="font-black italic uppercase tracking-tighter leading-none">{user.displayName?.split(' ')[0]}</p>
        </div>
      </div>
      <button onClick={onLogout} className="p-2 text-white/40 hover:text-white">
        <LogOut className="w-5 h-5" />
      </button>
    </header>
  );
}

function DailyOverview({ workouts }: { workouts: Workout[] }) {
  const today = new Date();
  const todayWorkouts = workouts.filter(w => {
    const date = w.timestamp?.toDate();
    return date && date >= startOfDay(today) && date <= endOfDay(today);
  });

  const calories = todayWorkouts.reduce((acc, curr) => acc + curr.calories, 0);
  const duration = todayWorkouts.reduce((acc, curr) => acc + curr.duration, 0);

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="nike-card flex flex-col justify-between">
        <div className="flex justify-between items-start">
          <p className="nike-label">Calorias Hoje</p>
          <Flame className="w-4 h-4 text-volt" />
        </div>
        <div className="mt-4">
          <span className="nike-value">{calories}</span>
          <span className="text-[10px] ml-1 font-bold text-white/40 italic">KCAL</span>
        </div>
        <div className="h-1 bg-white/10 mt-4 rounded-full overflow-hidden">
          <div 
            className="h-full bg-volt transition-all duration-500" 
            style={{ width: `${Math.min((calories / 2000) * 100, 100)}%` }}
          />
        </div>
      </div>

      <div className="nike-card flex flex-col justify-between">
        <div className="flex justify-between items-start">
          <p className="nike-label">Duração Total</p>
          <Clock className="w-4 h-4 text-volt" />
        </div>
        <div className="mt-4">
          <span className="nike-value">{duration}</span>
          <span className="text-[10px] ml-1 font-bold text-white/40 italic">MIN</span>
        </div>
        <div className="h-1 bg-white/10 mt-4 rounded-full overflow-hidden">
          <div 
            className="h-full bg-volt transition-all duration-500" 
            style={{ width: `${Math.min((duration / 60) * 100, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function WeeklyChart({ workouts }: { workouts: Workout[] }) {
  const data = Array.from({ length: 7 }).map((_, i) => {
    const date = subDays(new Date(), 6 - i);
    const dayName = format(date, 'eee');
    const calories = workouts
      .filter(w => {
        const wDate = w.timestamp?.toDate();
        return wDate && format(wDate, 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd');
      })
      .reduce((acc, curr) => acc + curr.calories, 0);

    return { name: dayName, calories };
  });

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-volt" />
        <h2 className="text-xs font-bold uppercase tracking-widest text-white/60">Resumo Semanal</h2>
      </div>
      <div className="nike-card h-40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <XAxis 
              dataKey="name" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: 700 }}
              dy={10}
            />
            <Tooltip 
              cursor={{ fill: 'rgba(255,255,255,0.05)' }} 
              contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
              itemStyle={{ color: '#DFFF00' }}
            />
            <Bar 
              dataKey="calories" 
              fill="#DFFF00" 
              radius={[2, 2, 0, 0]}
              barSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

const WorkoutItem = ({ workout }: { workout: Workout }) => {
  const date = workout.timestamp?.toDate ? workout.timestamp.toDate() : null;
  return (
    <div className="nike-card flex gap-4 items-center">
      <div className="w-16 h-16 rounded overflow-hidden flex-shrink-0">
        <img src={WORKOUT_IMAGES[workout.type]} alt={workout.type} className="w-full h-full object-cover" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start">
          <p className="nike-label mb-0">{workout.type}</p>
          <span className="text-[10px] text-white/40 font-bold">{date ? format(date, 'HH:mm') : ''}</span>
        </div>
        <h3 className="font-black italic uppercase tracking-tighter text-lg truncate leading-tight">
          {workout.duration} min / {workout.calories} kcal
        </h3>
        {workout.notes && <p className="text-[10px] text-white/40 truncate">{workout.notes}</p>}
      </div>
      <ChevronRight className="w-4 h-4 text-white/20" />
    </div>
  );
}

function WorkoutForm({ userId, onClose }: { userId: string, onClose: () => void }) {
  const [type, setType] = useState<WorkoutType>('Run');
  const [duration, setDuration] = useState('');
  const [calories, setCalories] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!duration || !calories) return;

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'workouts'), {
        userId,
        type,
        duration: Number(duration),
        calories: Number(calories),
        notes,
        timestamp: serverTimestamp()
      });
      onClose();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'workouts');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-4"
    >
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        className="w-full max-w-md bg-nike-gray border border-white/10 rounded-t-3xl sm:rounded-3xl p-8 space-y-8"
      >
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-black italic tracking-tighter uppercase text-volt">Novo Treino</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white">Fechar</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="nike-label">Tipo de Atividade</label>
            <div className="grid grid-cols-3 gap-2">
              {(['Run', 'Walk', 'Gym', 'Cycle', 'Yoga', 'Other'] as WorkoutType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    "py-2 px-3 text-[10px] uppercase font-black italic tracking-tighter border-2 transition-all",
                    type === t ? "border-volt bg-volt text-black" : "border-white/10 text-white/40"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="nike-label">Duração (min)</label>
              <input 
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                autoFocus
                placeholder="0"
                className="w-full bg-white/5 border-2 border-white/10 p-4 text-3xl font-black italic tracking-tighter text-white focus:border-volt outline-none transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="nike-label">Calorias (kcal)</label>
              <input 
                type="number"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="0"
                className="w-full bg-white/5 border-2 border-white/10 p-4 text-3xl font-black italic tracking-tighter text-white focus:border-volt outline-none transition-all"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="nike-label">Notas (Opcional)</label>
            <textarea 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Como foi o treino?"
              className="w-full bg-white/5 border-2 border-white/10 p-4 text-sm font-medium text-white focus:border-volt outline-none transition-all h-24 resize-none"
            />
          </div>

          <button 
            type="submit" 
            disabled={submitting}
            className="nike-button w-full h-16 text-xl flex items-center justify-center gap-2"
          >
            {submitting ? (
              <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Check className="w-6 h-6" />
                Registrar Treino
              </>
            )}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}
