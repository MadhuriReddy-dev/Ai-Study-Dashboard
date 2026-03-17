import React, { useState, useEffect } from 'react';
import { Calendar, momentLocalizer, Views } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { collection, query, getDocs, addDoc, Timestamp, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { Task, StudySession } from '../types';
import { Calendar as CalendarIcon, Clock, Plus, X, BookOpen, CheckCircle2, Trash2, Check } from 'lucide-react';
import { clsx } from 'clsx';

const localizer = momentLocalizer(moment);

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource?: any;
  type: 'task' | 'session';
  priority?: string;
  completed?: boolean;
}

const CalendarPage: React.FC = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [newSession, setNewSession] = useState({
    title: '',
    date: moment().format('YYYY-MM-DD'),
    startTime: moment().format('HH:mm'),
    duration: 60,
  });

  const fetchCalendarData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      // Fetch Tasks
      const tasksSnap = await getDocs(collection(db, `users/${user.uid}/tasks`));
      const taskEvents: CalendarEvent[] = tasksSnap.docs.map(doc => {
        const data = doc.data() as Task;
        const deadline = data.deadline ? new Date(data.deadline) : new Date();
        return {
          id: doc.id,
          title: `Deadline: ${data.title}`,
          start: deadline,
          end: moment(deadline).add(30, 'minutes').toDate(),
          type: 'task',
          priority: data.priority,
          completed: data.completed,
        };
      });

      // Fetch Sessions
      const sessionsSnap = await getDocs(collection(db, `users/${user.uid}/sessions`));
      const sessionEvents: CalendarEvent[] = sessionsSnap.docs.map(doc => {
        const data = doc.data() as StudySession;
        const start = new Date(data.startTime);
        const end = data.endTime ? new Date(data.endTime) : moment(start).add(data.duration, 'minutes').toDate();
        return {
          id: doc.id,
          title: data.title || (data.type === 'focus' ? 'Focus Session' : 'Break'),
          start,
          end,
          type: 'session',
        };
      });

      setEvents([...taskEvents, ...sessionEvents]);
    } catch (error) {
      console.error("Error fetching calendar data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendarData();
  }, [user]);

  const handleAddSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newSession.title) return;

    try {
      const startDateTime = moment(`${newSession.date} ${newSession.startTime}`, 'YYYY-MM-DD HH:mm');
      const endDateTime = moment(startDateTime).add(newSession.duration, 'minutes');

      const sessionData: Omit<StudySession, 'id'> = {
        title: newSession.title,
        type: 'focus',
        duration: newSession.duration,
        startTime: startDateTime.toISOString(),
        endTime: endDateTime.toISOString(),
        createdAt: new Date().toISOString(),
      };

      await addDoc(collection(db, `users/${user.uid}/sessions`), sessionData);
      setIsModalOpen(false);
      setNewSession({
        title: '',
        date: moment().format('YYYY-MM-DD'),
        startTime: moment().format('HH:mm'),
        duration: 60,
      });
      fetchCalendarData();
    } catch (error) {
      console.error("Error adding session", error);
    }
  };

  const handleToggleComplete = async (event: CalendarEvent) => {
    if (!user || event.type !== 'task') return;
    try {
      const taskRef = doc(db, `users/${user.uid}/tasks`, event.id);
      await updateDoc(taskRef, { completed: !event.completed });
      setSelectedEvent(prev => prev ? { ...prev, completed: !event.completed } : null);
      fetchCalendarData();
    } catch (error) {
      console.error("Error toggling task completion", error);
    }
  };

  const handleDeleteEvent = async (event: CalendarEvent) => {
    if (!user) return;
    try {
      const collectionName = event.type === 'task' ? 'tasks' : 'sessions';
      const docRef = doc(db, `users/${user.uid}/${collectionName}`, event.id);
      await deleteDoc(docRef);
      setSelectedEvent(null);
      fetchCalendarData();
    } catch (error) {
      console.error("Error deleting event", error);
    }
  };

  const eventPropGetter = (event: CalendarEvent) => {
    let backgroundColor = '#4f46e5'; // Default indigo
    let border = 'none';

    if (event.type === 'task') {
      backgroundColor = event.priority === 'high' ? '#e11d48' : event.priority === 'medium' ? '#d97706' : '#059669';
      if (event.completed) {
        backgroundColor = '#475569'; // Muted for completed
        border = '1px solid #1e293b';
      }
    } else {
      backgroundColor = '#6366f1';
    }

    return {
      style: {
        backgroundColor,
        borderRadius: '8px',
        opacity: 0.9,
        color: 'white',
        border,
        display: 'block',
        fontSize: '0.75rem',
        padding: '2px 6px',
      }
    };
  };

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Study Calendar</h1>
          <p className="text-slate-400 mt-1">Schedule your focus blocks and track deadlines.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold transition-all shadow-lg shadow-indigo-600/20"
        >
          <Plus className="w-5 h-5" />
          Schedule Session
        </button>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 glass-card p-4 min-h-[600px] bg-slate-900/50"
      >
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: '100%' }}
          views={[Views.MONTH, Views.WEEK, Views.DAY, Views.AGENDA]}
          defaultView={Views.WEEK}
          eventPropGetter={eventPropGetter}
          onSelectEvent={(event) => setSelectedEvent(event as CalendarEvent)}
          components={{
            event: ({ event }: { event: CalendarEvent }) => (
              <div className="flex items-center gap-1 truncate">
                {event.type === 'task' ? (
                  event.completed ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />
                ) : (
                  <BookOpen className="w-3 h-3" />
                )}
                <span>{event.title}</span>
              </div>
            ),
          }}
        />
      </motion.div>

      {/* Add Session Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md glass-card p-8 bg-slate-800"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">Schedule Study Session</h2>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleAddSession} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Session Title</label>
                  <input
                    autoFocus
                    required
                    type="text"
                    value={newSession.title}
                    onChange={e => setNewSession({...newSession, title: e.target.value})}
                    className="w-full bg-white/5 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g. Math Exam Prep"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Date</label>
                    <input
                      required
                      type="date"
                      value={newSession.date}
                      onChange={e => setNewSession({...newSession, date: e.target.value})}
                      className="w-full bg-white/5 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Start Time</label>
                    <input
                      required
                      type="time"
                      value={newSession.startTime}
                      onChange={e => setNewSession({...newSession, startTime: e.target.value})}
                      className="w-full bg-white/5 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Duration (minutes)</label>
                  <select
                    value={newSession.duration}
                    onChange={e => setNewSession({...newSession, duration: parseInt(e.target.value)})}
                    className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={25}>25 minutes</option>
                    <option value={50}>50 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={90}>1.5 hours</option>
                    <option value={120}>2 hours</option>
                  </select>
                </div>

                <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-3 border border-white/10 rounded-xl font-semibold hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-semibold shadow-lg shadow-indigo-500/20 transition-all"
                  >
                    Schedule
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Event Detail Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEvent(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm glass-card p-6 bg-slate-800 border border-white/10"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className={clsx(
                    "p-2 rounded-lg",
                    selectedEvent.type === 'task' ? "bg-indigo-600/20 text-indigo-400" : "bg-emerald-600/20 text-emerald-400"
                  )}>
                    {selectedEvent.type === 'task' ? <Clock className="w-5 h-5" /> : <BookOpen className="w-5 h-5" />}
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    {selectedEvent.type === 'task' ? 'Task Deadline' : 'Study Session'}
                  </span>
                </div>
                <button onClick={() => setSelectedEvent(null)} className="text-slate-400 hover:text-white transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h3 className="text-xl font-bold mb-4">{selectedEvent.title}</h3>

              <div className="space-y-4 mb-8">
                {selectedEvent.type === 'task' ? (
                  <>
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
                      <span className="text-sm text-slate-400">Priority</span>
                      <span className={clsx(
                        "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider",
                        selectedEvent.priority === 'high' ? 'bg-rose-500/20 text-rose-500' :
                        selectedEvent.priority === 'medium' ? 'bg-amber-500/20 text-amber-500' : 'bg-green-500/20 text-green-500'
                      )}>
                        {selectedEvent.priority}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
                      <span className="text-sm text-slate-400">Deadline</span>
                      <span className="text-sm font-medium">{moment(selectedEvent.start).format('MMM D, YYYY HH:mm')}</span>
                    </div>
                    <button 
                      onClick={() => handleToggleComplete(selectedEvent)}
                      className={clsx(
                        "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all",
                        selectedEvent.completed 
                          ? "bg-emerald-600/20 text-emerald-400 border border-emerald-600/30" 
                          : "bg-white/5 hover:bg-white/10 text-white border border-white/10"
                      )}
                    >
                      {selectedEvent.completed ? <CheckCircle2 className="w-5 h-5" /> : <Check className="w-5 h-5" />}
                      {selectedEvent.completed ? 'Completed' : 'Mark as Complete'}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
                      <span className="text-sm text-slate-400">Start Time</span>
                      <span className="text-sm font-medium">{moment(selectedEvent.start).format('HH:mm')}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
                      <span className="text-sm text-slate-400">End Time</span>
                      <span className="text-sm font-medium">{moment(selectedEvent.end).format('HH:mm')}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
                      <span className="text-sm text-slate-400">Duration</span>
                      <span className="text-sm font-medium">{moment.duration(moment(selectedEvent.end).diff(moment(selectedEvent.start))).asMinutes()} mins</span>
                    </div>
                  </>
                )}
              </div>

              <div className="flex gap-3">
                <button 
                  onClick={() => handleDeleteEvent(selectedEvent)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-xl font-semibold transition-all"
                >
                  <Trash2 className="w-5 h-5" />
                  Delete
                </button>
                <button 
                  onClick={() => setSelectedEvent(null)}
                  className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-semibold transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .rbc-calendar {
          color: #e2e8f0;
        }
        .rbc-header {
          padding: 12px !important;
          font-weight: 700 !important;
          text-transform: uppercase;
          font-size: 0.75rem;
          letter-spacing: 0.05em;
          color: #94a3b8;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
        }
        .rbc-off-range-bg {
          background: rgba(0, 0, 0, 0.1) !important;
        }
        .rbc-today {
          background: rgba(79, 70, 229, 0.05) !important;
        }
        .rbc-toolbar button {
          color: #e2e8f0 !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          background: rgba(255, 255, 255, 0.05) !important;
          border-radius: 8px !important;
          margin: 0 2px !important;
          padding: 6px 12px !important;
          font-size: 0.875rem !important;
        }
        .rbc-toolbar button:hover {
          background: rgba(255, 255, 255, 0.1) !important;
        }
        .rbc-toolbar button.rbc-active {
          background: #4f46e5 !important;
          border-color: #4f46e5 !important;
          color: white !important;
          box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.2);
        }
        .rbc-month-view, .rbc-time-view, .rbc-agenda-view {
          border: 1px solid rgba(255, 255, 255, 0.05) !important;
          border-radius: 12px;
          overflow: hidden;
        }
        .rbc-day-bg + .rbc-day-bg, .rbc-month-row + .rbc-month-row {
          border-left: 1px solid rgba(255, 255, 255, 0.05) !important;
          border-top: 1px solid rgba(255, 255, 255, 0.05) !important;
        }
        .rbc-time-content {
          border-top: 1px solid rgba(255, 255, 255, 0.05) !important;
        }
        .rbc-time-header-content {
          border-left: 1px solid rgba(255, 255, 255, 0.05) !important;
        }
        .rbc-timeslot-group {
          border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
        }
        .rbc-day-slot .rbc-time-slot {
          border-top: 1px solid rgba(255, 255, 255, 0.02) !important;
        }
        .rbc-event {
          border: none !important;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        .rbc-show-more {
          color: #818cf8 !important;
          font-weight: 600 !important;
          background: none !important;
        }
      `}</style>
    </div>
  );
};

export default CalendarPage;
