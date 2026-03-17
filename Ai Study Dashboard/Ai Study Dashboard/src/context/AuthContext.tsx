import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth, db } from "../firebase";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { UserProfile } from "../types";

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  addXP: (amount: number) => Promise<void>;
  updateStreak: () => Promise<void>;
  updateGoalProgress: (category: string, amount: number) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  addXP: async () => {},
  updateStreak: async () => {},
  updateGoalProgress: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const addXP = async (amount: number) => {
    if (!user || !profile) return;

    const newXP = profile.xp + amount;
    const newLevel = Math.floor(newXP / 1000) + 1;

    const userDoc = doc(db, "users", user.uid);
    await updateDoc(userDoc, {
      xp: newXP,
      level: newLevel,
    });

    setProfile((prev) =>
      prev ? { ...prev, xp: newXP, level: newLevel } : null,
    );
  };

  const updateStreak = async () => {
    if (!user || !profile) return;

    const now = new Date();
    const lastActivity = profile.lastActivityDate
      ? new Date(profile.lastActivityDate)
      : null;

    if (!lastActivity) {
      const userDoc = doc(db, "users", user.uid);
      await updateDoc(userDoc, {
        currentStreak: 1,
        longestStreak: 1,
        lastActivityDate: now.toISOString(),
      });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              currentStreak: 1,
              longestStreak: 1,
              lastActivityDate: now.toISOString(),
            }
          : null,
      );
      return;
    }

    const diffDays = Math.floor(
      (now.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (diffDays === 1) {
      // Consecutive day
      const newStreak = profile.currentStreak + 1;
      const newLongest = Math.max(newStreak, profile.longestStreak);
      const userDoc = doc(db, "users", user.uid);
      await updateDoc(userDoc, {
        currentStreak: newStreak,
        longestStreak: newLongest,
        lastActivityDate: now.toISOString(),
      });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              currentStreak: newStreak,
              longestStreak: newLongest,
              lastActivityDate: now.toISOString(),
            }
          : null,
      );
    } else if (diffDays > 1) {
      // Streak broken
      const userDoc = doc(db, "users", user.uid);
      await updateDoc(userDoc, {
        currentStreak: 1,
        lastActivityDate: now.toISOString(),
      });
      setProfile((prev) =>
        prev
          ? { ...prev, currentStreak: 1, lastActivityDate: now.toISOString() }
          : null,
      );
    }
  };

  const updateGoalProgress = async (category: string, amount: number) => {
    if (!user) return;
    try {
      const q = query(
        collection(db, `users/${user.uid}/goals`),
        where("category", "==", category),
        where("completed", "==", false),
      );
      const querySnapshot = await getDocs(q);

      const promises = querySnapshot.docs.map(async (goalDoc) => {
        const data = goalDoc.data();
        const newCurrent = (data.current || 0) + amount;
        const completed = newCurrent >= data.target;

        await updateDoc(goalDoc.ref, {
          current: newCurrent,
          completed,
        });

        if (completed) {
          await addXP(100); // Bonus for completing a goal
        }
      });

      await Promise.all(promises);
    } catch (error) {
      console.error("Error updating goal progress", error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        const userDoc = doc(db, "users", firebaseUser.uid);
        const docSnap = await getDoc(userDoc);

        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName,
            email: firebaseUser.email,
            photoURL: firebaseUser.photoURL,
            productivityScore: 0,
            totalStudyHours: 0,
            tasksCompleted: 0,
            currentStreak: 0,
            longestStreak: 0,
            lastActivityDate: null,
            xp: 0,
            level: 1,
            theme: "dark",
            createdAt: new Date().toISOString(),
          };
          await setDoc(userDoc, newProfile);
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        addXP,
        updateStreak,
        updateGoalProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
