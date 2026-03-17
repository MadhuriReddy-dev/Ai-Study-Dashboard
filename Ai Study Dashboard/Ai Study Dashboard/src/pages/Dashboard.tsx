import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { 
  CheckCircle2, 
  Clock, 
  Zap, 
  Target,
  ArrowUpRight,
  Sparkles,
  Calendar,
  Flame,
  Trophy,
  Star,
  TrendingUp
} from 'lucide-react';
import { getStudySuggestions } from '../services/geminiService';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Task, StudySession } from '../types';

const Dashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const [suggestions, setSuggestions] = useState<string>('Loading AI suggestions...');
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        // Fetch recent tasks
        const tasksQuery = query(
          collection(db, `users/${user.uid}/tasks`),
          where('completed', '==', false),
          limit(3)
        );
        const tasksSnap = await getDocs(tasksQuery);
        const tasksData = tasksSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
        setRecentTasks(tasksData);

        // Fetch AI suggestions
        const sessionsQuery = query(
          collection(db, `users/${user.uid}/sessions`),
          limit(5)
        );
        const sessionsSnap = await getDocs(sessionsQuery);
        const sessionsData = sessionsSnap.docs.map(doc => doc.data());
        
        const aiTips = await getStudySuggestions(tasksData, sessionsData);
        setSuggestions(aiTips || 'No suggestions available at the moment.');
      } catch (error) {
        console.error("Error fetching dashboard data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const stats = [
    { label: 'Study Streak', value: `${profile?.currentStreak || 0} Days`, icon: Flame, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { label: 'Longest Streak', value: `${profile?.longestStreak || 0} Days`, icon: Trophy, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Total XP', value: profile?.xp || 0, icon: Zap, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
    { label: 'Current Level', value: profile?.level || 1, icon: Star, color: 'text-green-500', bg: 'bg-green-500/10' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Good Evening, {user?.displayName?.split(' ')[0] || 'Student'} 👋</h1>
          <p className="text-slate-400 mt-1">Here's what's happening with your studies today.</p>
        </div>
        <div className="flex items-center gap-3 bg-slate-800 p-1 rounded-xl border border-white/5">
          <button className="px-4 py-2 bg-indigo-600 rounded-lg text-sm font-medium">Daily</button>
          <button className="px-4 py-2 hover:bg-white/5 rounded-lg text-sm font-medium text-slate-400">Weekly</button>
          <button className="px-4 py-2 hover:bg-white/5 rounded-lg text-sm font-medium text-slate-400">Monthly</button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="glass-card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 ${stat.bg} rounded-xl`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <span className="text-xs font-medium text-green-500 flex items-center gap-1">
                +12% <ArrowUpRight className="w-3 h-3" />
              </span>
            </div>
            <p className="text-slate-400 text-sm font-medium">{stat.label}</p>
            <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
            {stat.label === 'Total XP' && (
              <div className="mt-4 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(profile?.xp ? (profile.xp % 1000) / 10 : 0)}%` }}
                  className="h-full bg-indigo-600"
                />
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* AI Suggestions */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card p-8 bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border-indigo-500/20 relative overflow-hidden"
          >
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-indigo-400 mb-4">
                <Sparkles className="w-5 h-5" />
                <span className="text-sm font-bold uppercase tracking-wider">AI Study Insights</span>
              </div>
              <h2 className="text-2xl font-bold mb-4">Personalized Suggestions</h2>
              <div className="text-slate-200 leading-relaxed whitespace-pre-line">
                {suggestions}
              </div>
              <button className="mt-6 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-medium transition-all">
                View Full Analysis
              </button>
            </div>
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Sparkles className="w-32 h-32" />
            </div>
          </motion.div>

          {/* Recent Tasks */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Upcoming Tasks</h2>
              <button className="text-sm text-indigo-400 hover:text-indigo-300 font-medium">View All</button>
            </div>
            <div className="space-y-4">
              {recentTasks.length > 0 ? recentTasks.map((task) => (
                <div key={task.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5 hover:border-indigo-500/30 transition-all group">
                  <div className="flex items-center gap-4">
                    <div className={`w-2 h-10 rounded-full ${
                      task.priority === 'high' ? 'bg-rose-500' : 
                      task.priority === 'medium' ? 'bg-amber-500' : 'bg-green-500'
                    }`} />
                    <div>
                      <h4 className="font-semibold group-hover:text-indigo-400 transition-colors">{task.title}</h4>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                        <Calendar className="w-3 h-3" /> {task.deadline ? new Date(task.deadline).toLocaleDateString() : 'No deadline'}
                      </p>
                    </div>
                  </div>
                  <button className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all">
                    <CheckCircle2 className="w-5 h-5" />
                  </button>
                </div>
              )) : (
                <p className="text-slate-400 text-center py-8">No upcoming tasks. Enjoy your free time!</p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Widgets */}
        <div className="space-y-6">
          {/* Study Planner Mini */}
          <div className="glass-card p-6">
            <h3 className="font-bold mb-4">Study Planner</h3>
            <div className="space-y-4">
              {[
                { time: '09:00 AM', task: 'Mathematics Revision', color: 'border-indigo-500' },
                { time: '11:30 AM', task: 'Physics Lab Report', color: 'border-amber-500' },
                { time: '02:00 PM', task: 'English Literature', color: 'border-green-500' },
              ].map((item, idx) => (
                <div key={idx} className={`pl-4 border-l-2 ${item.color}`}>
                  <p className="text-xs text-slate-400">{item.time}</p>
                  <p className="text-sm font-medium">{item.task}</p>
                </div>
              ))}
            </div>
            <button className="w-full mt-6 py-2 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-all">
              Open Planner
            </button>
          </div>

          {/* Productivity Chart Mini */}
          <div className="glass-card p-6">
            <h3 className="font-bold mb-4">Productivity Trend</h3>
            <div className="h-32 flex items-end gap-2">
              {[40, 70, 45, 90, 65, 80, 50].map((val, idx) => (
                <div key={idx} className="flex-1 bg-indigo-600/20 rounded-t-lg relative group">
                  <motion.div 
                    initial={{ height: 0 }}
                    animate={{ height: `${val}%` }}
                    className="absolute bottom-0 left-0 right-0 bg-indigo-600 rounded-t-lg group-hover:bg-indigo-500 transition-all"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2 text-[10px] text-slate-500 uppercase font-bold">
              <span>Mon</span>
              <span>Sun</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
