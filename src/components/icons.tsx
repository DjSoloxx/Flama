import { Award, CalendarCheck, Crown, Flag, Flame, GraduationCap, Moon, Sunrise, Trophy, Zap } from 'lucide-react'
const M = { Award, CalendarCheck, Crown, Flag, Flame, GraduationCap, Moon, Sunrise, Trophy, Zap }
export const icon = (name: string, size = 22) => {
  const C = M[name as keyof typeof M] ?? Award
  return <C size={size} strokeWidth={1.5} />
}
