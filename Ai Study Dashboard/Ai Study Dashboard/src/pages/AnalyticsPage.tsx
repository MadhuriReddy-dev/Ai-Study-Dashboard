import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Cell,
} from "recharts";
import {
  Clock,
  CheckCircle2,
  Zap,
  Target,
  TrendingUp,
  Calendar as CalendarIcon,
  Flame,
  Award,
  Activity,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { collection, query, getDocs, where, addDoc } from "firebase/firestore";
import { db } from "../firebase";
import { StudySession, Task, Goal } from "../types";
import CalendarHeatmap from "react-calendar-heatmap";
import "react-calendar-heatmap/dist/styles.css";
import { Tooltip } from "react-tooltip";
import { motion } from "framer-motion";
import { clsx } from "clsx";

const AnalyticsPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [newGoal, setNewGoal] = useState({
    title: "",
    target: 10,
    unit: "hours",
    category: "Study",
  });

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newGoal.title) return;
    try {
      const goal: Omit<Goal, "id"> = {
        userId: user.uid,
        ...newGoal,
        current: 0,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      const docRef = await addDoc(
        collection(db, `users/${user.uid}/goals`),
        goal,
      );
      setGoals((prev) => [...prev, { id: docRef.id, ...goal }]);
      setIsAddingGoal(false);
      setNewGoal({ title: "", target: 10, unit: "hours", category: "Study" });
    } catch (error) {
      console.error("Error adding goal", error);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      try {
        const sessionsSnap = await getDocs(
          collection(db, `users/${user.uid}/sessions`),
        );
        setSessions(sessionsSnap.docs.map((doc) => doc.data() as StudySession));

        const goalsSnap = await getDocs(
          collection(db, `users/${user.uid}/goals`),
        );
        setGoals(
          goalsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Goal),
        );
      } catch (error) {
        console.error("Error fetching analytics data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const heatmapData = sessions.reduce((acc: any[], session) => {
    const date = new Date(session.startTime).toISOString().split("T")[0];
    const existing = acc.find((d) => d.date === date);
    if (existing) {
      existing.count += 1;
    } else {
      acc.push({ date, count: 1 });
    }
    return acc;
  }, []);

  const chartData = [
    { name: "Mon", hours: 4 },
    { name: "Tue", hours: 6 },
    { name: "Wed", hours: 3 },
    { name: "Thu", hours: 8 },
    { name: "Fri", hours: 5 },
    { name: "Sat", hours: 2 },
    { name: "Sun", hours: 4 },
  ];

  const taskData = [
    { name: "Mathematics", completed: 12, total: 15 },
    { name: "Physics", completed: 8, total: 10 },
    { name: "Comp Sci", completed: 18, total: 20 },
    { name: "English", completed: 5, total: 5 },
    { name: "History", completed: 3, total: 8 },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Productivity Analytics</h1>
        <p className="text-slate-400 mt-1">
          Visualize your study patterns and track your progress.
        </p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          {
            label: "Total Study Time",
            value: `${profile?.totalStudyHours || 0}h`,
            icon: Clock,
            color: "text-indigo-500",
          },
          {
            label: "Tasks Completed",
            value: profile?.tasksCompleted || 0,
            icon: CheckCircle2,
            color: "text-green-500",
          },
          {
            label: "Current Streak",
            value: `${profile?.currentStreak || 0} Days`,
            icon: Flame,
            color: "text-orange-500",
          },
          {
            label: "Productivity Score",
            value: `${profile?.productivityScore || 0}%`,
            icon: Zap,
            color: "text-amber-500",
          },
        ].map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="glass-card p-6"
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 bg-white/5 ${stat.color}`}
            >
              <stat.icon className="w-6 h-6" />
            </div>
            <p className="text-slate-400 text-sm font-medium">{stat.label}</p>
            <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Study Activity Heatmap */}
        <div className="lg:col-span-2 space-y-8">
          <div className="glass-card p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-indigo-500" />
              Study Activity Heatmap
            </h2>
            <div className="heatmap-container">
              <CalendarHeatmap
                startDate={
                  new Date(new Date().setFullYear(new Date().getFullYear() - 1))
                }
                endDate={new Date()}
                values={heatmapData}
                classForValue={(value) => {
                  if (!value) return "color-empty";
                  return `color-scale-${Math.min(value.count, 4)}`;
                }}
                tooltipDataAttrs={(value: any) => {
                  return {
                    "data-tooltip-id": "heatmap-tooltip",
                    "data-tooltip-content": value.date
                      ? `${value.date}: ${value.count} sessions`
                      : "No sessions",
                  };
                }}
              />
              <Tooltip id="heatmap-tooltip" />
            </div>
          </div>

          <div className="glass-card p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-green-500" />
              Weekly Study Hours
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #334155",
                      borderRadius: "12px",
                    }}
                    itemStyle={{ color: "#fff" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="hours"
                    stroke="#4F46E5"
                    fillOpacity={1}
                    fill="url(#colorHours)"
                    strokeWidth={3}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Goal Tracking */}
        <div className="space-y-6">
          <div className="glass-card p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Target className="w-5 h-5 text-amber-500" />
              Goal Progress
            </h2>
            <div className="space-y-6">
              {goals.length > 0 ? (
                goals.map((goal) => (
                  <div key={goal.id} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{goal.title}</span>
                      <span className="text-slate-400">
                        {goal.current}/{goal.target} {goal.unit}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${(goal.current / goal.target) * 100}%`,
                        }}
                        className={clsx(
                          "h-full rounded-full",
                          goal.completed ? "bg-green-500" : "bg-indigo-600",
                        )}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Award className="w-12 h-12 mx-auto mb-2 opacity-20" />
                  <p className="text-sm">
                    No goals set yet. Start by setting your first study goal!
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={() => setIsAddingGoal(true)}
              className="w-full mt-8 py-3 border border-white/10 rounded-xl text-sm font-medium hover:bg-white/5 transition-all"
            >
              Manage Goals
            </button>
          </div>

          <div className="glass-card p-6 bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border-indigo-500/20">
            <h3 className="font-bold mb-2 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              AI Insight
            </h3>
            <p className="text-sm text-slate-300">
              You're 15% more productive in the mornings. Try scheduling your
              deep work sessions before 11 AM.
            </p>
          </div>
        </div>
      </div>

      {/* Add Goal Modal */}
      <AnimatePresence>
        {isAddingGoal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingGoal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md glass-card p-8 bg-slate-800"
            >
              <h2 className="text-2xl font-bold mb-6">Set New Study Goal</h2>
              <form onSubmit={handleAddGoal} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Goal Title
                  </label>
                  <input
                    autoFocus
                    required
                    type="text"
                    value={newGoal.title}
                    onChange={(e) =>
                      setNewGoal({ ...newGoal, title: e.target.value })
                    }
                    className="w-full bg-white/5 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g. Complete Calculus Chapter 1"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Target
                    </label>
                    <input
                      required
                      type="number"
                      value={newGoal.target}
                      onChange={(e) =>
                        setNewGoal({
                          ...newGoal,
                          target: parseInt(e.target.value),
                        })
                      }
                      className="w-full bg-white/5 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Unit
                    </label>
                    <select
                      value={newGoal.unit}
                      onChange={(e) =>
                        setNewGoal({ ...newGoal, unit: e.target.value })
                      }
                      className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="hours">Hours</option>
                      <option value="tasks">Tasks</option>
                      <option value="pages">Pages</option>
                      <option value="sessions">Sessions</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsAddingGoal(false)}
                    className="flex-1 py-3 border border-white/10 rounded-xl font-semibold hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold shadow-lg shadow-indigo-500/20 transition-all"
                  >
                    Set Goal
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .heatmap-container .react-calendar-heatmap .color-empty { fill: #1e293b; }
        .heatmap-container .react-calendar-heatmap .color-scale-1 { fill: #312e81; }
        .heatmap-container .react-calendar-heatmap .color-scale-2 { fill: #4338ca; }
        .heatmap-container .react-calendar-heatmap .color-scale-3 { fill: #4f46e5; }
        .heatmap-container .react-calendar-heatmap .color-scale-4 { fill: #818cf8; }
        .react-calendar-heatmap rect { rx: 2; ry: 2; }
      `}</style>
    </div>
  );
};

export default AnalyticsPage;
