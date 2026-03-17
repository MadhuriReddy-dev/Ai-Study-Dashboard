import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Play, Pause, RotateCcw, Coffee, Zap, Bell } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';

const PomodoroPage: React.FC = () => {
  const { user, profile, addXP, updateStreak, updateGoalProgress } = useAuth();
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const totalTime = mode === 'focus' ? 25 * 60 : 5 * 60;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      handleComplete();
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, timeLeft]);

  const handleComplete = async () => {
    setIsActive(false);
    if (timerRef.current) clearInterval(timerRef.current);
    
    // Play sound or notification
    new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3').play().catch(() => {});

    if (mode === 'focus' && user) {
      // Log session to Firebase
      await addDoc(collection(db, `users/${user.uid}/sessions`), {
        type: 'focus',
        duration: 25,
        startTime: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
        endTime: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });

      // Add XP and update streak
      await addXP(50);
      await updateStreak();
      await updateGoalProgress('Study', 0.42); // Increment study goals by 0.42 hours (25 mins)
    }

    // Switch mode
    const nextMode = mode === 'focus' ? 'break' : 'focus';
    setMode(nextMode);
    setTimeLeft(nextMode === 'focus' ? 25 * 60 : 5 * 60);
  };

  const toggleTimer = () => setIsActive(!isActive);

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(mode === 'focus' ? 25 * 60 : 5 * 60);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col items-center justify-center min-h-[80vh] space-y-12">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold">Pomodoro Timer</h1>
        <p className="text-slate-400">Stay focused and take regular breaks to maximize productivity.</p>
      </div>

      <div className="flex items-center gap-4 bg-slate-800/50 p-2 rounded-2xl border border-white/5">
        <button
          onClick={() => {
            setMode('focus');
            setTimeLeft(25 * 60);
            setIsActive(false);
          }}
          className={clsx(
            "flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all",
            mode === 'focus' ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20" : "text-slate-400 hover:text-white"
          )}
        >
          <Zap className="w-5 h-5" />
          Focus Mode
        </button>
        <button
          onClick={() => {
            setMode('break');
            setTimeLeft(5 * 60);
            setIsActive(false);
          }}
          className={clsx(
            "flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all",
            mode === 'break' ? "bg-green-600 text-white shadow-lg shadow-green-500/20" : "text-slate-400 hover:text-white"
          )}
        >
          <Coffee className="w-5 h-5" />
          Short Break
        </button>
      </div>

      {/* Circular Timer */}
      <div className="relative w-80 h-80 flex items-center justify-center">
        <svg className="w-full h-full -rotate-90">
          <circle
            cx="160"
            cy="160"
            r="150"
            className="stroke-slate-800 fill-none"
            strokeWidth="12"
          />
          <motion.circle
            cx="160"
            cy="160"
            r="150"
            className={clsx(
              "fill-none transition-colors duration-500",
              mode === 'focus' ? "stroke-indigo-600" : "stroke-green-500"
            )}
            strokeWidth="12"
            strokeDasharray="942"
            animate={{ strokeDashoffset: 942 - (942 * progress) / 100 }}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-7xl font-bold tracking-tighter tabular-nums">
            {formatTime(timeLeft)}
          </span>
          <span className="text-slate-400 font-medium uppercase tracking-widest mt-2">
            {mode === 'focus' ? 'Focusing' : 'Resting'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <button 
          onClick={resetTimer}
          className="p-4 bg-slate-800 hover:bg-slate-700 rounded-2xl border border-white/5 transition-all active:scale-90"
        >
          <RotateCcw className="w-8 h-8 text-slate-400" />
        </button>
        <button 
          onClick={toggleTimer}
          className={clsx(
            "w-24 h-24 rounded-full flex items-center justify-center shadow-2xl transition-all active:scale-90",
            isActive ? "bg-rose-500 shadow-rose-500/20" : "bg-indigo-600 shadow-indigo-500/20"
          )}
        >
          {isActive ? <Pause className="w-10 h-10 text-white" /> : <Play className="w-10 h-10 text-white ml-1" />}
        </button>
        <button className="p-4 bg-slate-800 hover:bg-slate-700 rounded-2xl border border-white/5 transition-all active:scale-90">
          <Bell className="w-8 h-8 text-slate-400" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-8 w-full max-w-2xl">
        {[
          { label: 'Today', value: '4h 20m' },
          { label: 'Level', value: profile?.level || 1 },
          { label: 'Streak', value: `${profile?.currentStreak || 0} Days` }
        ].map((stat, idx) => (
          <div key={idx} className="glass-card p-6 text-center">
            <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1">{stat.label}</p>
            <p className="text-xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PomodoroPage;
