import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, addDoc, query, onSnapshot, updateDoc, doc, deleteDoc, orderBy } from 'firebase/firestore';
import { Task } from '../types';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Calendar, 
  Flag, 
  CheckCircle2, 
  Trash2,
  Clock,
  CheckSquare
} from 'lucide-react';
import { clsx } from 'clsx';

const TasksPage: React.FC = () => {
  const { user, addXP, updateStreak, updateGoalProgress } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', priority: 'medium' as const, deadline: '' });
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, `users/${user.uid}/tasks`),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const tasksData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      setTasks(tasksData);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTask.title) return;

    await addDoc(collection(db, `users/${user.uid}/tasks`), {
      ...newTask,
      completed: false,
      createdAt: new Date().toISOString(),
    });

    setNewTask({ title: '', priority: 'medium', deadline: '' });
    setIsAdding(false);
  };

  const toggleTask = async (task: Task) => {
    if (!user) return;
    const newCompleted = !task.completed;
    await updateDoc(doc(db, `users/${user.uid}/tasks`, task.id), {
      completed: newCompleted
    });

    if (newCompleted) {
      await addXP(20);
      await updateStreak();
      await updateGoalProgress('Study', 1); // Increment study goals by 1 task
    }
  };

  const deleteTask = async (id: string) => {
    if (!user) return;
    await deleteDoc(doc(db, `users/${user.uid}/tasks`, id));
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Task Manager</h1>
          <p className="text-slate-400 mt-1">Organize your study schedule and stay on track.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold shadow-lg shadow-indigo-500/20 transition-all active:scale-95"
        >
          <Plus className="w-5 h-5" />
          Add New Task
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center gap-4 bg-slate-800/50 p-4 rounded-2xl border border-white/5">
        <div className="flex-1 min-w-[200px] flex items-center gap-2 bg-white/5 px-4 py-2 rounded-xl border border-white/5">
          <Search className="w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Search tasks..." className="bg-transparent border-none outline-none text-sm w-full" />
        </div>
        <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/5">
          {(['all', 'active', 'completed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={clsx(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize",
                filter === f ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      <div className="grid grid-cols-1 gap-4">
        <AnimatePresence mode="popLayout">
          {filteredTasks.map((task) => (
            <motion.div
              key={task.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={clsx(
                "glass-card p-4 flex items-center justify-between group transition-all",
                task.completed && "opacity-60"
              )}
            >
              <div className="flex items-center gap-4 flex-1">
                <button 
                  onClick={() => toggleTask(task)}
                  className={clsx(
                    "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                    task.completed ? "bg-indigo-600 border-indigo-600" : "border-slate-600 hover:border-indigo-500"
                  )}
                >
                  {task.completed && <CheckCircle2 className="w-4 h-4 text-white" />}
                </button>
                <div className="flex-1">
                  <h3 className={clsx(
                    "font-semibold transition-all",
                    task.completed && "line-through text-slate-500"
                  )}>
                    {task.title}
                  </h3>
                  <div className="flex items-center gap-4 mt-1">
                    <span className={clsx(
                      "text-[10px] uppercase font-bold px-2 py-0.5 rounded flex items-center gap-1",
                      task.priority === 'high' ? "bg-rose-500/10 text-rose-500" :
                      task.priority === 'medium' ? "bg-amber-500/10 text-amber-500" : "bg-green-500/10 text-green-500"
                    )}>
                      <Flag className="w-3 h-3" /> {task.priority}
                    </span>
                    {task.deadline && (
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {new Date(task.deadline).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => deleteTask(task.id)}
                  className="p-2 hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 rounded-lg transition-all"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
                <button className="p-2 hover:bg-white/5 text-slate-400 hover:text-white rounded-lg transition-all">
                  <MoreVertical className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {filteredTasks.length === 0 && (
          <div className="text-center py-20 bg-slate-800/20 rounded-3xl border-2 border-dashed border-white/5">
            <div className="p-4 bg-white/5 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <CheckSquare className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-400">No tasks found</h3>
            <p className="text-slate-500 mt-1">Time to add some study goals!</p>
          </div>
        )}
      </div>

      {/* Add Task Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdding(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md glass-card p-8 bg-slate-800"
            >
              <h2 className="text-2xl font-bold mb-6">Create New Task</h2>
              <form onSubmit={handleAddTask} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Task Title</label>
                  <input
                    autoFocus
                    required
                    type="text"
                    value={newTask.title}
                    onChange={e => setNewTask({...newTask, title: e.target.value})}
                    className="w-full bg-white/5 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g. Study Quantum Physics"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Priority</label>
                    <select
                      value={newTask.priority}
                      onChange={e => setNewTask({...newTask, priority: e.target.value as any})}
                      className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Deadline</label>
                    <input
                      type="date"
                      value={newTask.deadline}
                      onChange={e => setNewTask({...newTask, deadline: e.target.value})}
                      className="w-full bg-white/5 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
                <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsAdding(false)}
                    className="flex-1 py-3 border border-white/10 rounded-xl font-semibold hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold shadow-lg shadow-indigo-500/20 transition-all"
                  >
                    Create Task
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TasksPage;
