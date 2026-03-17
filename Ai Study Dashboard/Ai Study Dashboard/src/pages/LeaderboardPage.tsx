import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';
import { Trophy, Medal, Crown, TrendingUp, User as UserIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { clsx } from 'clsx';

const LeaderboardPage: React.FC = () => {
  const [leaders, setLeaders] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaders = async () => {
      try {
        const q = query(
          collection(db, 'users'),
          orderBy('productivityScore', 'desc'),
          limit(10)
        );
        const querySnapshot = await getDocs(q);
        const users = querySnapshot.docs.map(doc => doc.data() as UserProfile);
        setLeaders(users);
      } catch (error) {
        console.error("Error fetching leaderboard", error);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaders();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64">Loading Leaderboard...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Leaderboard</h1>
        <p className="text-slate-400 mt-1">Top performers in the AI Study community.</p>
      </div>

      {/* Top 3 Podium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
        {/* 2nd Place */}
        {leaders[1] && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="order-2 md:order-1"
          >
            <div className="glass-card p-6 text-center relative pt-12 pb-8 border-slate-700/50">
              <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                <div className="w-12 h-12 bg-slate-300 rounded-full flex items-center justify-center border-4 border-slate-800 shadow-lg">
                  <Medal className="w-6 h-6 text-slate-600" />
                </div>
              </div>
              <img 
                src={leaders[1].photoURL || `https://ui-avatars.com/api/?name=${leaders[1].displayName}&background=64748b&color=fff`} 
                alt={leaders[1].displayName || ''} 
                className="w-20 h-20 rounded-full mx-auto mb-4 border-4 border-slate-700"
              />
              <h3 className="font-bold text-lg truncate">{leaders[1].displayName}</h3>
              <p className="text-slate-400 text-sm mb-4">Level {leaders[1].level}</p>
              <div className="bg-slate-700/50 rounded-xl py-2 px-4 inline-block">
                <span className="text-indigo-400 font-bold">{leaders[1].productivityScore}%</span>
                <span className="text-slate-500 text-xs ml-2 uppercase tracking-wider">Score</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* 1st Place */}
        {leaders[0] && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="order-1 md:order-2"
          >
            <div className="glass-card p-8 text-center relative pt-16 pb-10 border-indigo-500/30 bg-gradient-to-b from-indigo-600/10 to-transparent">
              <div className="absolute -top-8 left-1/2 -translate-x-1/2">
                <div className="w-16 h-16 bg-amber-400 rounded-full flex items-center justify-center border-4 border-slate-800 shadow-xl animate-bounce">
                  <Crown className="w-8 h-8 text-amber-700" />
                </div>
              </div>
              <img 
                src={leaders[0].photoURL || `https://ui-avatars.com/api/?name=${leaders[0].displayName}&background=4F46E5&color=fff`} 
                alt={leaders[0].displayName || ''} 
                className="w-28 h-28 rounded-full mx-auto mb-4 border-4 border-indigo-500 shadow-2xl shadow-indigo-600/20"
              />
              <h3 className="font-bold text-2xl truncate">{leaders[0].displayName}</h3>
              <p className="text-indigo-400 font-semibold mb-6">Level {leaders[0].level}</p>
              <div className="bg-indigo-600 rounded-2xl py-3 px-8 inline-block shadow-lg shadow-indigo-600/20">
                <span className="text-white text-xl font-black">{leaders[0].productivityScore}%</span>
                <span className="text-indigo-200 text-xs ml-2 uppercase tracking-widest font-bold">Score</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* 3rd Place */}
        {leaders[2] && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="order-3"
          >
            <div className="glass-card p-6 text-center relative pt-12 pb-8 border-slate-700/50">
              <div className="absolute -top-6 left-1/2 -translate-x-1/2">
                <div className="w-12 h-12 bg-amber-700 rounded-full flex items-center justify-center border-4 border-slate-800 shadow-lg">
                  <Medal className="w-6 h-6 text-amber-900" />
                </div>
              </div>
              <img 
                src={leaders[2].photoURL || `https://ui-avatars.com/api/?name=${leaders[2].displayName}&background=b45309&color=fff`} 
                alt={leaders[2].displayName || ''} 
                className="w-20 h-20 rounded-full mx-auto mb-4 border-4 border-slate-700"
              />
              <h3 className="font-bold text-lg truncate">{leaders[2].displayName}</h3>
              <p className="text-slate-400 text-sm mb-4">Level {leaders[2].level}</p>
              <div className="bg-slate-700/50 rounded-xl py-2 px-4 inline-block">
                <span className="text-indigo-400 font-bold">{leaders[2].productivityScore}%</span>
                <span className="text-slate-500 text-xs ml-2 uppercase tracking-wider">Score</span>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Leaderboard Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-white/5 text-slate-400 text-xs uppercase tracking-widest font-bold">
                <th className="px-6 py-4">Rank</th>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Level</th>
                <th className="px-6 py-4">Streak</th>
                <th className="px-6 py-4">Total Hours</th>
                <th className="px-6 py-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {leaders.slice(3).map((user, idx) => (
                <tr key={user.uid} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4">
                    <span className="font-bold text-slate-500">#{idx + 4}</span>
                  </td>
                  <td className="px-6 py-4">
                    <Link to={`/profile/${user.displayName || user.uid}`} className="flex items-center gap-3 group-hover:text-indigo-400 transition-colors">
                      <img 
                        src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}&background=4F46E5&color=fff`} 
                        alt="" 
                        className="w-8 h-8 rounded-full"
                      />
                      <span className="font-semibold">{user.displayName}</span>
                    </Link>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm">Lvl {user.level}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm flex items-center gap-1">
                      🔥 {user.currentStreak}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm">{user.totalStudyHours}h</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="font-bold text-indigo-400">{user.productivityScore}%</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;
