import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile, Achievement } from '../types';
import { 
  Flame, 
  Trophy, 
  Zap, 
  Star, 
  Calendar, 
  CheckCircle2, 
  Clock,
  Award,
  Share2,
  TrendingUp
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '../context/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';

const ProfilePage: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser, profile: currentProfile } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');

  const isOwnProfile = currentUser?.uid === profile?.uid;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        if (!username) return;
        
        // Try fetching by displayName first, then by UID
        let q = query(collection(db, 'users'), where('displayName', '==', username), limit(1));
        let querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
          // If not found by displayName, try by UID
          const userDoc = await getDocs(query(collection(db, 'users'), where('uid', '==', username), limit(1)));
          if (!userDoc.empty) {
            querySnapshot = userDoc;
          }
        }

        if (!querySnapshot.empty) {
          const userData = querySnapshot.docs[0].data() as UserProfile;
          setProfile(userData);
          setEditName(userData.displayName || '');

          // Fetch achievements
          const achievementsSnap = await getDocs(collection(db, `users/${userData.uid}/achievements`));
          setAchievements(achievementsSnap.docs.map(doc => doc.data() as Achievement));
        } else if (isOwnProfile && currentProfile) {
          setProfile(currentProfile);
          setEditName(currentProfile.displayName || '');
        }
      } catch (error) {
        console.error("Error fetching profile", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [username, currentProfile, isOwnProfile]);

  const handleUpdateProfile = async () => {
    if (!currentUser || !editName) return;
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        displayName: editName
      });
      setProfile(prev => prev ? { ...prev, displayName: editName } : null);
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile", error);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64">Loading Profile...</div>;
  if (!profile) return <div className="text-center py-20 text-slate-400">User not found.</div>;

  const stats = [
    { label: 'Current Streak', value: `${profile.currentStreak} Days`, icon: Flame, color: 'text-orange-500' },
    { label: 'Longest Streak', value: `${profile.longestStreak} Days`, icon: Trophy, color: 'text-amber-500' },
    { label: 'Tasks Completed', value: profile.tasksCompleted, icon: CheckCircle2, color: 'text-green-500' },
    { label: 'Study Hours', value: `${profile.totalStudyHours}h`, icon: Clock, color: 'text-indigo-500' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Profile Header */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-indigo-600 to-purple-600 opacity-20" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-end gap-6">
          <div className="w-32 h-32 rounded-full border-4 border-slate-800 p-1 bg-slate-800 shadow-2xl -mt-4">
            <img 
              src={profile.photoURL || `https://ui-avatars.com/api/?name=${profile.displayName}&background=4F46E5&color=fff`} 
              alt={profile.displayName || ''} 
              className="w-full h-full rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex-1 text-center md:text-left">
            {isEditing ? (
              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  value={editName} 
                  onChange={e => setEditName(e.target.value)}
                  className="bg-white/5 border border-slate-700 rounded-lg px-3 py-1 text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button 
                  onClick={handleUpdateProfile}
                  className="p-2 bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-all"
                >
                  <CheckCircle2 className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setIsEditing(false)}
                  className="p-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-all"
                >
                  <Share2 className="w-5 h-5 rotate-45" />
                </button>
              </div>
            ) : (
              <h1 className="text-3xl font-bold">{profile.displayName}</h1>
            )}
            <p className="text-slate-400 flex items-center justify-center md:justify-start gap-2 mt-1">
              <Star className="w-4 h-4 text-amber-500" />
              Level {profile.level} Student
            </p>
          </div>
          <div className="flex gap-3">
            {isOwnProfile && !isEditing && (
              <button 
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-sm font-medium transition-all"
              >
                Edit Profile
              </button>
            )}
            <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-medium transition-all">
              <Share2 className="w-4 h-4" />
              Share
            </button>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="glass-card p-6 text-center"
          >
            <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-3 bg-white/5", stat.color)}>
              <stat.icon className="w-6 h-6" />
            </div>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">{stat.label}</p>
            <h3 className="text-xl font-bold mt-1">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Achievements */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-500" />
              Achievements
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {achievements.length > 0 ? achievements.map(achievement => (
                <div key={achievement.id} className="flex items-center gap-4 p-4 bg-white/5 rounded-xl border border-white/5">
                  <div className="w-12 h-12 bg-indigo-600/20 rounded-full flex items-center justify-center text-indigo-400">
                    <Zap className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">{achievement.title}</h4>
                    <p className="text-xs text-slate-400">{achievement.description}</p>
                  </div>
                </div>
              )) : (
                <div className="col-span-full text-center py-12 text-slate-500">
                  No achievements unlocked yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Level Progress */}
        <div className="space-y-6">
          <div className="glass-card p-6">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-green-500" />
              Level Progress
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Level {profile.level}</span>
                <span className="text-indigo-400 font-bold">{profile.xp % 1000} / 1000 XP</span>
              </div>
              <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(profile.xp % 1000) / 10}%` }}
                  className="h-full bg-indigo-600"
                />
              </div>
              <p className="text-xs text-slate-500 text-center">
                {1000 - (profile.xp % 1000)} XP more to reach Level {profile.level + 1}
              </p>
            </div>
          </div>

          <div className="glass-card p-6">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-500" />
              Activity
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Member Since</span>
                <span className="font-medium">{new Date(profile.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Last Active</span>
                <span className="font-medium">
                  {profile.lastActivityDate ? new Date(profile.lastActivityDate).toLocaleDateString() : 'Never'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
